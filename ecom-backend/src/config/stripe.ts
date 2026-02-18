import dotenv from "dotenv";
dotenv.config();

export const stripeConfig = {
    secretKey: process.env.STRIPE_SECRET_KEY!,
    // platformCurrency, platformFeePercentage, and usdToGbpRate are now defined in paymentConstants.ts
};

export function getStripeConfig() {
    return stripeConfig;
}
