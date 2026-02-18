/**
 * Stripe Webhook Handler
 * Processes checkout.session.completed and payment_intent.succeeded events.
 * Creates orders in CommerceTools and attaches payment. No Ping auth - relies on Stripe signature.
 */

import Stripe from "stripe";
import { getStripeConfig } from "../../../config/stripe";
import {
  STRIPE_PLATFORM_CURRENCY,
  STRIPE_USD_TO_GBP_RATE,
  PAYMENT_TYPE_SINGLE_STORE,
  PAYMENT_TYPE_MULTI_STORE,
} from "../../../constants/paymentConstants";
import { CommercetoolsOrderRepository } from "../order/repo.commercetools";
import { CommercetoolsCartRepository } from "../cart/repo.commercetools";


const processingTransfers = new Set<string>();

function convertToGBP(amountInCents: number, fromCurrency: string): number {
  if (fromCurrency?.toLowerCase() === STRIPE_PLATFORM_CURRENCY.toLowerCase()) {
    return amountInCents;
  }
  return Math.round(amountInCents * STRIPE_USD_TO_GBP_RATE);
}

export async function handleStripeWebhook(
  rawBody: Buffer,
  signature: string | undefined,
): Promise<{ received: boolean; error?: string }> {
  const config = getStripeConfig();
  const stripe = new Stripe(config.secretKey);
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event: Stripe.Event;
  try {
    if (webhookSecret && signature) {
      event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } else {
      event = JSON.parse(rawBody.toString()) as Stripe.Event;
    }
  } catch (err: any) {
    return { received: false, error: `Webhook Error: ${err?.message || "Unknown"}` };
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutComplete(event.data.object as Stripe.Checkout.Session, stripe);
        break;
      case "payment_intent.succeeded":
        await handlePaymentSucceeded(event.data.object as Stripe.PaymentIntent, stripe);
        break;
      case "payment_intent.payment_failed":
        break;
      default:
        break;
    }
  } catch (handlerError) {
    console.error("Error handling webhook event:", handlerError);
  }

  return { received: true };
}

async function handleCheckoutComplete(session: Stripe.Checkout.Session, stripe: Stripe) {
  const { cartId, cartVersion, type, transferDetails } = (session.metadata || {}) as Record<string, string>;

  if (type === PAYMENT_TYPE_MULTI_STORE && transferDetails) {
    if (processingTransfers.has(session.id!)) return;
    try {
      processingTransfers.add(session.id!);
      const existingTransfers = await stripe.transfers.list({
        transfer_group: session.id!,
        limit: 100,
      });
      if (existingTransfers.data.length > 0) {
        processingTransfers.delete(session.id!);
        return;
      }
      const transfers = JSON.parse(transferDetails) as Array<{ accountId?: string; netAmount: number; storeKey: string }>;
      for (const transfer of transfers) {
        if (transfer.accountId && transfer.netAmount > 0) {
          try {
            const amountInGBP = convertToGBP(transfer.netAmount, session.currency || "usd");
            await stripe.transfers.create({
              amount: amountInGBP,
              currency: STRIPE_PLATFORM_CURRENCY,
              destination: transfer.accountId,
              transfer_group: session.id!,
              metadata: {
                cartId: cartId || "",
                sessionId: session.id!,
                paymentIntentId: (session.payment_intent as string) || "",
                storeKey: transfer.storeKey,
                originalAmountUSD: String(transfer.netAmount),
                convertedAmountGBP: String(amountInGBP),
                platformFee: String(0),
                processedAt: new Date().toISOString(),
              },
            });
          } catch (e: any) {
            console.error(`Transfer failed for ${transfer.storeKey}:`, e.message);
          }
        }
      }
    } finally {
      processingTransfers.delete(session.id!);
    }
  }

  if (cartId && cartVersion) {
    await createOrderAndAttachPayment(
      cartId,
      parseInt(cartVersion, 10),
      (session.payment_intent as string) || "",
    );
  }
}

async function handlePaymentSucceeded(pi: Stripe.PaymentIntent, stripe: Stripe) {
  const { cartId, cartVersion, type, transferDetails } = (pi.metadata || {}) as Record<string, string>;

  if (type === PAYMENT_TYPE_MULTI_STORE && transferDetails) {
    if (processingTransfers.has(pi.id)) return;
    try {
      processingTransfers.add(pi.id);
      const existingTransfers = await stripe.transfers.list({
        transfer_group: pi.id,
        limit: 100,
      });
      if (existingTransfers.data.length > 0) {
        processingTransfers.delete(pi.id);
        return;
      }
      const transfers = JSON.parse(transferDetails) as Array<{ accountId?: string; netAmount: number; storeKey: string }>;
      for (const transfer of transfers) {
        if (transfer.accountId && transfer.netAmount > 0) {
          try {
            const amountInGBP = convertToGBP(transfer.netAmount, pi.currency || "usd");
            await stripe.transfers.create({
              amount: amountInGBP,
              currency: STRIPE_PLATFORM_CURRENCY,
              destination: transfer.accountId,
              transfer_group: pi.id,
              metadata: {
                paymentIntentId: pi.id,
                storeKey: transfer.storeKey,
                originalAmountUSD: String(transfer.netAmount),
                convertedAmountGBP: String(amountInGBP),
                platformFee: String(0),
                processedAt: new Date().toISOString(),
                source: "webhook_payment_intent_succeeded",
              },
            });
          } catch (e: any) {
            console.error(`Transfer failed for ${transfer.storeKey}:`, e.message);
          }
        }
      }
    } finally {
      processingTransfers.delete(pi.id);
    }
  }

  if (cartId && cartVersion) {
    await createOrderAndAttachPayment(cartId, parseInt(cartVersion, 10), pi.id);
  }
}

async function createOrderAndAttachPayment(
  cartId: string,
  cartVersion: number,
  stripePaymentIntentId: string,
) {
  const orderRepo = new CommercetoolsOrderRepository();
  const cartRepo = new CommercetoolsCartRepository();

  try {
    let order = await orderRepo.createOrderFromCart(cartId, cartVersion);
    const cart = await cartRepo.getCartModel(cartId);
    order = await orderRepo.checkAndSetAmberCountry(order, cart);
    const amountCent = order.totalPrice?.centAmount || 0;
    const currencyCode = order.totalPrice?.currencyCode || "USD";
    await orderRepo.addPaymentToOrder(order.id, order.version!, {
      amount: { currencyCode, centAmount: amountCent },
      stripePaymentIntentId,
      paymentMethodInfo: { paymentInterface: "Stripe", method: "card" },
    });

  } catch (e: any) {
    console.error("Failed to create order or attach payment:", e.message);
  }
}
