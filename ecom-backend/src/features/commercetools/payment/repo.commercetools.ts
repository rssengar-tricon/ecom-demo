import {
  PAYMENT_STATUS_SKIPPED,
  PAYMENT_STATUS_ALREADY_TRANSFERRED,
  PAYMENT_METADATA_PAYMENT_INTENT_ID,
  PAYMENT_TRANSFER_SOURCE_ENDPOINT,
  PAYMENT_MESSAGE_ALREADY_TRANSFERRED,
  PAYMENT_MESSAGE_SKIPPED,
  PAYMENT_MESSAGE_FAILED,
  PAYMENT_STATUS_SUCCESS,
  PAYMENT_STATUS_FAILED,
  PAYMENT_MESSAGE_TRANSFERS_PROCESSED,
  PAYMENT_MESSAGE_ERROR_PROCESSING_TRANSFERS,
  PAYMENT_MESSAGE_FAILED_TO_CREATE_INTENT,
  PAYMENT_MESSAGE_FAILED_TO_FETCH_SESSION,
  PAYMENT_MESSAGE_FAILED_TO_FETCH_INTENT,
  PAYMENT_METADATA_SESSION_ID,
  PAYMENT_STATUS_PAID,
  PAYMENT_EXPAND_PAYMENT_INTENT,
  PAYMENT_EXPAND_LINE_ITEMS,
  PAYMENT_METADATA_STORE_STRIPE_MAPPING,
  STRIPE_PLATFORM_CURRENCY,
  STRIPE_PLATFORM_FEE_PERCENTAGE,
  STRIPE_USD_TO_GBP_RATE,
  PAYMENT_DEFAULT_CURRENCY,
  PAYMENT_ERROR_INVALID_CART,
  PAYMENT_ERROR_NO_TRANSFER_DETAILS,
  PAYMENT_ERROR_NOT_PAID,
  PAYMENT_ERROR_ALREADY_PROCESSING,
  PAYMENT_ERROR_ALREADY_PROCESSED,
  PAYMENT_ERROR_SINGLE_STORE,
  PAYMENT_TYPE_SINGLE_STORE,
  PAYMENT_TYPE_MULTI_STORE,
  PAYMENT_TRANSFER_SOURCE,
  PAYMENT_DEFAULT_STORE_KEY,
  PAYMENT_TRANSFER_GROUP,
  PAYMENT_METADATA_ORIGINAL_AMOUNT_USD,
  PAYMENT_METADATA_CONVERTED_AMOUNT_GBP,
  PAYMENT_METADATA_PLATFORM_FEE,
  PAYMENT_METADATA_STORE_KEY,
} from "../../../constants/paymentConstants";
import type { ProcessTransfersResponse, ProcessTransfersResult } from "./ProcessTransfersResponse";
import type { PaymentIntentResponse, PaymentIntentTransfer } from "./PaymentIntentResponse";
import type { CheckoutSessionResponse, Transfer } from "./CheckoutSessionResponse";
import type { StoreListResponse } from "../store/model";
import { CommercetoolsStoreRepository } from "../store/repo.commercetools";
import { CommercetoolsCartRepository } from "../cart/repo.commercetools";
import type { PaymentRepository } from "./repo";
import type { CreatePaymentIntentRequest, CreatePaymentIntentResponse } from "./model";
import type { Cart, CartItem } from "../cart/model";
import { getStripeConfig } from "../../../config/stripe";
import { Stripe } from "stripe";
import type { ProcessTransfersForPaymentIntentResponse, ProcessTransfersForPaymentIntentResult } from "./ProcessTransfersForPaymentIntentResponse";
import type { CreatePaymentRequest, Payment } from "./model";
import axios from "axios";
import { BaseCommercetoolsRepository } from "../BaseCommercetoolsRepository";

let STORE_STRIPE_MAPPING: Record<string, string> = {};
const processingTransfers = new Set<string>();

export class CommercetoolsPaymentRepository extends BaseCommercetoolsRepository implements PaymentRepository {
  async processTransfersForPaymentIntent(
    paymentIntentId: string
  ): Promise<ProcessTransfersForPaymentIntentResponse> {
    const stripe = this.getStripeInstance();
    try {
      const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
      if (pi.status !== "succeeded") {
        return {
          error: PAYMENT_MESSAGE_FAILED,
          message: PAYMENT_MESSAGE_FAILED,
          results: [],
        } as any;
      }
      const existingTransfers = await stripe.transfers.list({
        transfer_group: pi.id,
        limit: 100,
      });
      if (existingTransfers.data.length > 0) {
        return {
          message: PAYMENT_MESSAGE_ALREADY_TRANSFERRED,
          transfers: existingTransfers.data,
          results: [],
        };
      }
      const { type, transferDetails } = pi.metadata || {};
      if (type !== PAYMENT_TYPE_MULTI_STORE || !transferDetails) {
        return { message: PAYMENT_MESSAGE_SKIPPED, results: [] };
      }
      const transfers = JSON.parse(transferDetails);
      const results: ProcessTransfersForPaymentIntentResult[] = [];
      for (const transfer of transfers) {
        if (!transfer.accountId || transfer.netAmount <= 0) {
          results.push({
            storeKey: transfer.storeKey,
            status: PAYMENT_STATUS_SKIPPED,
          });
          continue;
        }
        try {
          const existingForStore = existingTransfers.data.filter(
            (t) =>
              t.metadata?.[PAYMENT_METADATA_STORE_KEY] === transfer.storeKey &&
              t.metadata?.[PAYMENT_METADATA_PAYMENT_INTENT_ID] === pi.id
          );
          if (existingForStore.length > 0) {
            results.push({
              storeKey: transfer.storeKey,
              status: PAYMENT_STATUS_ALREADY_TRANSFERRED,
              transferId: existingForStore[0].id,
            });
            continue;
          }
          const amountInGBP = Math.round(
            transfer.netAmount * STRIPE_USD_TO_GBP_RATE
          );
          const stripeTransfer = await stripe.transfers.create({
            amount: amountInGBP,
            currency: STRIPE_PLATFORM_CURRENCY,
            destination: transfer.accountId,
            transfer_group: pi.id,
            metadata: {
              [PAYMENT_METADATA_PAYMENT_INTENT_ID]: pi.id,
              [PAYMENT_METADATA_STORE_KEY]: transfer.storeKey,
              [PAYMENT_METADATA_ORIGINAL_AMOUNT_USD]: transfer.amount,
              [PAYMENT_METADATA_CONVERTED_AMOUNT_GBP]: amountInGBP,
              [PAYMENT_METADATA_PLATFORM_FEE]:
                transfer.amount - transfer.netAmount,
              source: PAYMENT_TRANSFER_SOURCE_ENDPOINT,
            },
          });
          results.push({
            storeKey: transfer.storeKey,
            status: PAYMENT_STATUS_SUCCESS,
            transferId: stripeTransfer.id,
          });
        } catch (e: any) {
          results.push({
            storeKey: transfer.storeKey,
            status: PAYMENT_STATUS_FAILED,
            error: e.message,
          });
        }
      }
      return {
        message: PAYMENT_MESSAGE_TRANSFERS_PROCESSED,
        results,
      };
    } catch (error: any) {
      return {
        message: PAYMENT_MESSAGE_ERROR_PROCESSING_TRANSFERS,
        results: [],
        error: error.message,
      } as any;
    }
  }

  private static getMappingFromCookies(
    req: any
  ): Record<string, string> | undefined {
    const cookie = req?.cookies?.[PAYMENT_METADATA_STORE_STRIPE_MAPPING];
    if (cookie) {
      try {
        return JSON.parse(cookie);
      } catch {
        return undefined;
      }
    }
    return undefined;
  }

  public static async getStoreStripeMapping(
    req: any
  ): Promise<Record<string, string>> {
    if (Object.keys(STORE_STRIPE_MAPPING).length > 0) {
      return STORE_STRIPE_MAPPING;
    }
    const cookieMapping =
      CommercetoolsPaymentRepository.getMappingFromCookies(req);
    if (cookieMapping && Object.keys(cookieMapping).length > 0) {
      STORE_STRIPE_MAPPING = cookieMapping;
      return STORE_STRIPE_MAPPING;
    }
    const storeRepo = new CommercetoolsStoreRepository();
    let storeListData: StoreListResponse | undefined;
    const mockRes = {
      json: (data: StoreListResponse) => {
        storeListData = data;
        return data;
      },
    } as any;
    await storeRepo.getStoreList(mockRes);
    const mapping: Record<string, string> = {};
    if (storeListData) {
      for (const store of storeListData.results) {
        const stripeId = store.custom?.fields?.stripeAccountId;
        if (stripeId) {
          mapping[store.key] = stripeId;
        }
      }
    }
    STORE_STRIPE_MAPPING = mapping;
    if (req?.res) {
      req.res.cookie(
        PAYMENT_METADATA_STORE_STRIPE_MAPPING,
        JSON.stringify(mapping),
        { httpOnly: true }
      );
    }
    return mapping;
  }

  private getStripeInstance(): Stripe {
    const config = getStripeConfig();
    return new Stripe(config.secretKey);
  }

  async createPaymentIntent(
    request: CreatePaymentIntentRequest,
    req?: any
  ): Promise<CreatePaymentIntentResponse> {
    try {
      const stripe = this.getStripeInstance();
      const { cartId, productStoreMap = {}, taxSummary } = request;
      const storeMapping = await CommercetoolsPaymentRepository.getStoreStripeMapping(
        req
      );

      const cartRepository = new CommercetoolsCartRepository();
      const rawCart = await cartRepository.getCartWithExpands(cartId, req);
      if (!rawCart || !rawCart.lineItems || rawCart.lineItems.length === 0) {
        const error: any = new Error(PAYMENT_ERROR_INVALID_CART);
        error.status = 404;
        throw error;
      }

      const storeBreakdown: Record<string, number> = this.analyzeRawCartByStore(
        rawCart,
        productStoreMap,
        storeMapping
      );
      const storeKeys = Object.keys(storeBreakdown);
      const isSingleStore = storeKeys.length === 1;
      const discountedSubtotalCents = rawCart.totalPrice?.centAmount || 0;
      const taxCents = taxSummary?.taxAmount ? Math.round(taxSummary.taxAmount * 100) : 0;
      const grandTotalCents = discountedSubtotalCents + taxCents;
      const currency =
        (rawCart.totalPrice?.currencyCode || PAYMENT_DEFAULT_CURRENCY).toLowerCase();
      const commonMetadata = {
        cartId: cartId,
        cartVersion: String(rawCart.version),
        storeKeys: storeKeys.join(","),
        isSingleStore: String(isSingleStore),
        taxAmount: (taxSummary?.taxAmount ?? request.taxAmount)?.toString?.() || "",
        taxRate: (taxSummary?.taxRate ?? request.taxRate)?.toString?.() || "",
        grandTotal: (
          taxSummary?.grandTotal ?? request.grandTotal ?? grandTotalCents / 100
        ).toString(),
      };
      let paymentIntent: any;

      if (isSingleStore) {
        const storeKey = storeKeys[0];
        const connectedAccountId = storeMapping[storeKey];
        const applicationFeeAmount = Math.round(
          discountedSubtotalCents * STRIPE_PLATFORM_FEE_PERCENTAGE
        );
        const metadata = {
          ...commonMetadata,
          type: PAYMENT_TYPE_SINGLE_STORE,
          storeKey,
        };
        paymentIntent = await stripe.paymentIntents.create({
          amount: grandTotalCents,
          currency,
          application_fee_amount: connectedAccountId
            ? applicationFeeAmount
            : undefined,
          transfer_data: connectedAccountId
            ? { destination: connectedAccountId }
            : undefined,
          automatic_payment_methods: { enabled: true },
          capture_method: "manual",
          metadata,
        });
        await stripe.paymentIntents.update(paymentIntent.id, {
          transfer_group: paymentIntent.id,
        });
      } else {
        const transferDetails = Object.entries(storeBreakdown).map(
          ([storeKey, amount]) => ({
            storeKey,
            accountId: storeMapping[storeKey],
            amount,
            netAmount: Math.round(
              amount * (1 - STRIPE_PLATFORM_FEE_PERCENTAGE)
            ),
          })
        );
        const metadata = {
          ...commonMetadata,
          type: PAYMENT_TYPE_MULTI_STORE,
          transferDetails: JSON.stringify(transferDetails),
        };
        paymentIntent = await stripe.paymentIntents.create({
          amount: grandTotalCents,
          currency,
          automatic_payment_methods: { enabled: true },
          capture_method: "manual",
          metadata,
        });
        await stripe.paymentIntents.update(paymentIntent.id, {
          transfer_group: paymentIntent.id,
        });
      }

      return {
        clientSecret: paymentIntent.client_secret ?? "",
        paymentIntentId: paymentIntent.id,
        isSingleStore,
        storeBreakdown,
        amount: paymentIntent.amount,
        currency: currency ?? PAYMENT_DEFAULT_CURRENCY,
      };
    } catch (error: any) {
      const err: any = new Error(PAYMENT_MESSAGE_FAILED_TO_CREATE_INTENT);
      err.status = 500;
      err.details = {
        error: PAYMENT_MESSAGE_FAILED_TO_CREATE_INTENT,
        message: error?.message,
      };
      throw err;
    }
  }

  async createCheckoutSession(
    request: import("./CreateCheckoutSessionRequest").CreateCheckoutSessionRequest,
    req?: any
  ): Promise<import("./CreateCheckoutSessionResponse").CreateCheckoutSessionResponse> {
    const stripe = this.getStripeInstance();
    const { cartId, productStoreMap = {}, taxSummary } = request;
    const storeMapping = await CommercetoolsPaymentRepository.getStoreStripeMapping(req);
    const cartRepo = new CommercetoolsCartRepository();
    const rawCart = await cartRepo.getCartWithExpands(cartId, req);
    if (!rawCart || !rawCart.lineItems || rawCart.lineItems.length === 0) {
      const err: any = new Error(PAYMENT_ERROR_INVALID_CART);
      err.status = 404;
      throw err;
    }
    const storeBreakdown = this.analyzeRawCartByStore(rawCart, productStoreMap, storeMapping);
    const storeKeys = Object.keys(storeBreakdown);
    const isSingleStore = storeKeys.length === 1;
    const discountedSubtotalCents = rawCart.totalPrice?.centAmount || 0;
    const taxCents = taxSummary?.taxAmount ? Math.round(taxSummary.taxAmount * 100) : 0;
    const grandTotalCents = discountedSubtotalCents + taxCents;
    const currency = (rawCart.totalPrice?.currencyCode || PAYMENT_DEFAULT_CURRENCY).toLowerCase();
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
      {
        price_data: {
          currency,
          product_data: {
            name: `Order (${rawCart.lineItems.length} item${rawCart.lineItems.length > 1 ? "s" : ""})`,
            description: rawCart.lineItems
              .map(
                (item: any) =>
                  `${item.name?.["en-US"] || Object.values(item.name || {})[0] || "Item"} x${item.quantity}`
              )
              .join(", "),
          },
          unit_amount: discountedSubtotalCents,
        },
        quantity: 1,
      },
    ];
    if (taxCents > 0 && taxSummary) {
      lineItems.push({
        price_data: {
          currency,
          product_data: {
            name: `Tax (${((taxSummary.taxRate || 0) * 100).toFixed(2)}%)`,
            description: "External tax calculation",
          },
          unit_amount: taxCents,
        },
        quantity: 1,
      });
    }
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3001";
    const sessionConfig: Stripe.Checkout.SessionCreateParams = {
      payment_method_types: ["card"],
      line_items: lineItems,
      mode: "payment",
      success_url: `${frontendUrl}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl}/payment-cancel`,
      metadata: {
        cartId: rawCart.id,
        cartVersion: String(rawCart.version),
        storeKeys: storeKeys.join(","),
        isSingleStore: String(isSingleStore),
        type: isSingleStore ? PAYMENT_TYPE_SINGLE_STORE : PAYMENT_TYPE_MULTI_STORE,
        taxAmount: taxSummary?.taxAmount?.toString?.() || "",
        taxRate: taxSummary?.taxRate?.toString?.() || "",
        grandTotal: taxSummary?.grandTotal?.toString?.() || "",
      },
      billing_address_collection: "required",
    };
    if (isSingleStore) {
      const storeKey = storeKeys[0];
      const connectedAccountId = storeMapping[storeKey];
      if (connectedAccountId) {
        const applicationFeeAmount = Math.round(
          (rawCart.totalPrice?.centAmount || 0) * STRIPE_PLATFORM_FEE_PERCENTAGE
        );
        sessionConfig.payment_intent_data = {
          application_fee_amount: applicationFeeAmount,
          transfer_data: { destination: connectedAccountId },
          metadata: {
            cartId: rawCart.id,
            storeKey,
            type: PAYMENT_TYPE_SINGLE_STORE,
          },
        };
      }
    } else {
      const transferDetails = Object.entries(storeBreakdown).map(([storeKey, amount]) => ({
        storeKey,
        accountId: storeMapping[storeKey],
        amount,
        netAmount: Math.round(amount * (1 - STRIPE_PLATFORM_FEE_PERCENTAGE)),
      }));
      (sessionConfig.metadata as Record<string, string>).transferDetails =
        JSON.stringify(transferDetails);
      sessionConfig.payment_intent_data = {
        metadata: {
          cartId: rawCart.id,
          type: PAYMENT_TYPE_MULTI_STORE,
          transferDetails: JSON.stringify(transferDetails),
        },
      };
    }
    const session = await stripe.checkout.sessions.create(sessionConfig);
    return {
      sessionId: session.id!,
      sessionUrl: session.url || null,
      storeBreakdown,
      isSingleStore,
      totalAmount: rawCart.totalPrice?.centAmount || 0,
      currency: rawCart.totalPrice?.currencyCode || PAYMENT_DEFAULT_CURRENCY,
    };
  }

  private analyzeRawCartByStore(
    rawCart: any,
    productStoreMap: Record<string, string> = {},
    storeMapping: Record<string, string> = {}
  ): Record<string, number> {
    const storeAmounts: Record<string, number> = {};
    for (const item of rawCart.lineItems || []) {
      const storeKey = this.getRawLineItemStoreKey(item, rawCart, productStoreMap, storeMapping);
      let itemTotal = 0;
      if (item.discountedPricePerQuantity?.length > 0) {
        for (const dppq of item.discountedPricePerQuantity) {
          const amt = dppq.discountedPrice?.value?.centAmount || 0;
          itemTotal += amt * dppq.quantity;
        }
      } else {
        itemTotal = item.totalPrice?.centAmount || 0;
      }
      storeAmounts[storeKey] = (storeAmounts[storeKey] || 0) + itemTotal;
    }
    return storeAmounts;
  }

  private getRawLineItemStoreKey(
    lineItem: any,
    cart: any,
    productStoreMap: Record<string, string>,
    storeMapping: Record<string, string>
  ): string {
    if (productStoreMap[lineItem.productId]) return productStoreMap[lineItem.productId];
    const ch = lineItem.distributionChannel?.obj?.key;
    if (ch && storeMapping[ch]) return ch;
    if (cart.store?.key) return cart.store.key;
    return Object.keys(storeMapping)[0] || PAYMENT_DEFAULT_STORE_KEY;
  }

  private static analyzeCartByStore(
    cart: Cart,
    productStoreMap: Record<string, string> = {},
    storeMapping: Record<string, string> = {}
  ): Record<string, number> {
    const storeAmounts: Record<string, number> = {};
    (cart.items || []).forEach((item: CartItem) => {
      const storeKey =
        CommercetoolsPaymentRepository.getLineItemStoreKey(
          item,
          cart,
          productStoreMap,
          storeMapping
        );
      let itemTotal = 0;
      if (
        item.discountedPricePerQuantity &&
        item.discountedPricePerQuantity.length > 0
      ) {
        item.discountedPricePerQuantity.forEach((dppq: any) => {
          let discountedAmount = 0;
          if (typeof dppq.discountedPrice?.value === "number") {
            discountedAmount = dppq.discountedPrice.value;
          } else if (dppq.discountedPrice?.value?.centAmount) {
            discountedAmount = dppq.discountedPrice.value.centAmount;
          }
          itemTotal += discountedAmount * dppq.quantity;
        });
      } else if (typeof item.totalPrice === "number") {
        itemTotal = item.totalPrice;
      } else if (
        item.totalPrice &&
        typeof item.totalPrice === "object" &&
        item.totalPrice !== null &&
        typeof (item.totalPrice as any).centAmount === "number"
      ) {
        itemTotal = (item.totalPrice as any).centAmount;
      }
      if (!storeAmounts[storeKey]) storeAmounts[storeKey] = 0;
      storeAmounts[storeKey] += itemTotal;
    });
    return storeAmounts;
  }

  private static getLineItemStoreKey(
    lineItem: CartItem,
    cart: Cart,
    productStoreMap: Record<string, string> = {},
    storeMapping: Record<string, string> = {}
  ): string {
    if (productStoreMap[lineItem.productId]) {
      return productStoreMap[lineItem.productId];
    }
    if ((lineItem as any).distributionChannel?.obj?.key) {
      const channelKey = (lineItem as any).distributionChannel.obj.key;
      if (storeMapping[channelKey]) return channelKey;
    }
    if ((cart as any).store?.key) {
      return (cart as any).store.key;
    }
    const firstStoreKey = Object.keys(storeMapping)[0];
    return firstStoreKey || PAYMENT_DEFAULT_STORE_KEY;
  }

  async getCheckoutSessionById(
    sessionId: string
  ): Promise<CheckoutSessionResponse> {
    try {
      const stripe = this.getStripeInstance();
      const session = await stripe.checkout.sessions.retrieve(sessionId, {
        expand: [PAYMENT_EXPAND_PAYMENT_INTENT, PAYMENT_EXPAND_LINE_ITEMS],
      });
      let transfers: Transfer[] = [];
      try {
        const transferList = await stripe.transfers.list({
          transfer_group: session.id ?? "",
          limit: 100,
        });
        transfers = transferList.data.map((t) => ({
          id: t.id,
          amount: t.amount,
          currency: t.currency ?? "",
          destination:
            typeof t.destination === "string"
              ? t.destination
              : (t.destination &&
                typeof t.destination === "object" &&
                "id" in t.destination
                ? (t.destination as any).id
                : ""),
          storeKey:
            t.metadata &&
              typeof t.metadata === "object" &&
              "storeKey" in t.metadata
              ? (t.metadata as any).storeKey
              : undefined,
          created: t.created,
        }));
      } catch {
        // ignore
      }
      return {
        id: session.id ?? "",
        status: session.status ?? "",
        paymentStatus: session.payment_status ?? "",
        amountTotal: session.amount_total ?? 0,
        currency: session.currency ?? "",
        customerEmail: session.customer_details?.email ?? undefined,
        metadata: session.metadata ?? {},
        transfers,
      };
    } catch (error: any) {
      const err: any = new Error(PAYMENT_MESSAGE_FAILED_TO_FETCH_SESSION);
      err.status = 500;
      err.details = {
        error: PAYMENT_MESSAGE_FAILED_TO_FETCH_SESSION,
        message: error?.message,
      };
      throw err;
    }
  }

  async getPaymentIntentById(
    paymentIntentId: string
  ): Promise<PaymentIntentResponse> {
    try {
      const stripe = this.getStripeInstance();
      const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
      let transfers: PaymentIntentTransfer[] = [];
      try {
        const transferList = await stripe.transfers.list({
          transfer_group: pi.id ?? "",
          limit: 100,
        });
        transfers = transferList.data.map((t) => ({
          id: t.id,
          amount: t.amount,
          currency: t.currency ?? "",
          destination:
            typeof t.destination === "string"
              ? t.destination
              : (t.destination &&
                typeof t.destination === "object" &&
                "id" in t.destination
                ? (t.destination as any).id
                : ""),
          storeKey:
            t.metadata &&
              typeof t.metadata === "object" &&
              "storeKey" in t.metadata
              ? (t.metadata as any).storeKey
              : undefined,
          metadata: t.metadata ?? {},
        }));
      } catch {
        // ignore
      }
      return {
        id: pi.id ?? "",
        status: pi.status ?? "",
        amount: pi.amount ?? 0,
        currency: pi.currency ?? "",
        metadata: pi.metadata ?? {},
        charges:
          pi &&
            (pi as any).charges &&
            Array.isArray((pi as any).charges.data)
            ? (pi as any).charges.data
            : [],
        transfers,
      };
    } catch (error: any) {
      const err: any = new Error(PAYMENT_MESSAGE_FAILED_TO_FETCH_INTENT);
      err.status = 500;
      err.details = {
        error: PAYMENT_MESSAGE_FAILED_TO_FETCH_INTENT,
        message: error?.message,
      };
      throw err;
    }
  }

  async processTransfers(sessionId: string): Promise<ProcessTransfersResponse> {
    const stripe = this.getStripeInstance();
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ["payment_intent"],
      });
      if (session.payment_status !== PAYMENT_STATUS_PAID) {
        return {
          message: PAYMENT_ERROR_NOT_PAID,
          sessionId,
          results: [],
        };
      }
      const existingTransfers = await stripe.transfers.list({
        transfer_group: session.id,
        limit: 100,
      });
      if (existingTransfers.data.length > 0) {
        return {
          message: PAYMENT_MESSAGE_TRANSFERS_PROCESSED,
          sessionId,
          results: existingTransfers.data.map((t) => ({
            storeKey: t.metadata?.storeKey || "",
            transferId: t.id,
            amountUSD: t.metadata?.originalAmountUSD
              ? Number(t.metadata.originalAmountUSD)
              : undefined,
            amountGBP: t.metadata?.convertedAmountGBP
              ? Number(t.metadata.convertedAmountGBP)
              : undefined,
            currency: t.currency,
            accountId:
              typeof t.destination === "string" ? t.destination : "",
            status: PAYMENT_STATUS_SUCCESS,
          })),
        };
      }
      const metadata = session.metadata || {};
      const paymentIntentMetadata =
        session.payment_intent &&
          typeof session.payment_intent === "object" &&
          "metadata" in session.payment_intent
          ? (session.payment_intent as any).metadata
          : {};
      const combinedMetadata = { ...metadata, ...paymentIntentMetadata };
      const { type, transferDetails } = combinedMetadata;

      if (type !== PAYMENT_TYPE_MULTI_STORE) {
        return {
          message: PAYMENT_ERROR_SINGLE_STORE,
          sessionId,
          results: [],
        };
      }
      if (!transferDetails) {
        return {
          message: PAYMENT_ERROR_NO_TRANSFER_DETAILS,
          sessionId,
          results: [],
        };
      }
      if (processingTransfers.has(sessionId)) {
        return {
          message: PAYMENT_ERROR_ALREADY_PROCESSING,
          sessionId,
          results: [],
        };
      }
      processingTransfers.add(sessionId);
      const results: ProcessTransfersResult[] = [];
      try {
        const transfers = JSON.parse(transferDetails);
        for (const transfer of transfers) {
          if (transfer.accountId && transfer.netAmount > 0) {
            try {
              const amountInGBP = convertToGBP(
                transfer.netAmount,
                session.currency || PAYMENT_DEFAULT_CURRENCY
              );
              const stripeTransfer = await stripe.transfers.create({
                amount: amountInGBP,
                currency: STRIPE_PLATFORM_CURRENCY,
                destination: transfer.accountId,
                transfer_group: session.id,
                metadata: {
                  sessionId,
                  [PAYMENT_METADATA_STORE_KEY]: transfer.storeKey,
                  [PAYMENT_METADATA_ORIGINAL_AMOUNT_USD]: transfer.amount,
                  [PAYMENT_METADATA_CONVERTED_AMOUNT_GBP]: amountInGBP,
                  [PAYMENT_METADATA_PLATFORM_FEE]:
                    transfer.amount - transfer.netAmount,
                  source: PAYMENT_TRANSFER_SOURCE,
                },
              });
              results.push({
                storeKey: transfer.storeKey,
                transferId: stripeTransfer.id,
                amountUSD: transfer.netAmount,
                amountGBP: amountInGBP,
                currency: STRIPE_PLATFORM_CURRENCY,
                accountId: transfer.accountId,
                status: PAYMENT_STATUS_SUCCESS,
              });
            } catch (transferError: any) {
              results.push({
                storeKey: transfer.storeKey,
                accountId: transfer.accountId,
                currency: STRIPE_PLATFORM_CURRENCY,
                status: PAYMENT_STATUS_FAILED,
                error: transferError.message,
              });
            }
          }
        }
        return {
          message: PAYMENT_MESSAGE_TRANSFERS_PROCESSED,
          sessionId,
          results,
        };
      } finally {
        processingTransfers.delete(sessionId);
      }
    } catch (error: any) {
      processingTransfers.delete(sessionId);
      return {
        message: "Error processing transfers: " + (error.message || "Unknown error"),
        sessionId,
        results: [],
      };
    }

    function convertToGBP(amountInCents: number, fromCurrency: string): number {
      if (
        fromCurrency &&
        fromCurrency.toLowerCase() ===
        STRIPE_PLATFORM_CURRENCY.toLowerCase()
      ) {
        return amountInCents;
      }
      return Math.round(amountInCents * STRIPE_USD_TO_GBP_RATE);
    }
  }



  async createPayment(paymentData: CreatePaymentRequest, req?: any): Promise<Payment> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    const url = `${config.apiUrl}/${config.projectKey}/payments`;
    try {
      const response = await axios.post(url, paymentData, { headers });
      return response.data as Payment;
    } catch (error: any) {
      console.error('Failed to create payment in CT:', error?.response?.data || error.message);
      throw new Error('Failed to create payment in Commercetools');
    }
  }
}
