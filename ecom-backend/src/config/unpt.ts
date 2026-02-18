import dotenv from "dotenv";
dotenv.config();


export const unptConfig = {
  tokenUrl: process.env.UNPT_TOKEN_URL!,
  clientId: process.env.UNPT_CLIENT_ID!,
  clientSecret: process.env.UNPT_CLIENT_SECRET!,
  taxUrl: process.env.UNPT_TAX_URL!,
  customerIdentifier: process.env.UNPT_CUSTOMER_IDENTIFIER!,
};

export function getUnptConfig() {
  return unptConfig;
}