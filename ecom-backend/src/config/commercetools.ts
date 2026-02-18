import axios from "axios";
import dotenv from "dotenv";
import { createApiBuilderFromCtpClient } from "@commercetools/platform-sdk";
import {
  ClientBuilder,
  type AuthMiddlewareOptions,
  type HttpMiddlewareOptions,
} from "@commercetools/sdk-client-v2";

dotenv.config();

export const commercetoolsConfig = {
  projectKey: process.env.CT_PROJECT_KEY!,
  clientId: process.env.CT_CLIENT_ID!,
  clientSecret: process.env.CT_CLIENT_SECRET!,
  authUrl: process.env.CT_AUTH_URL!,
  oauthTokenUrl: process.env.CT_OAUTH_TOKEN_URL!,
  apiUrl: process.env.CT_API_URL!,
  scopes: process.env.CT_SCOPES!,
  qrProductKey: process.env.CT_QR_PRODUCT_KEY!
};

export function getCommercetoolsConfig() {
  return commercetoolsConfig;
}

/** Fetch CT API token (client credentials). Use this for all CT token needs. */
export async function fetchCommerceToolsToken(scope: string): Promise<string> {
  const config = getCommercetoolsConfig();
  const basicAuth = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64");
  const params = new URLSearchParams();
  params.append("grant_type", "client_credentials");
  params.append("scope", scope);
  const response = await axios.post(config.oauthTokenUrl, params, {
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${basicAuth}`,
    },
  });
  return response.data.access_token;
}

// Create API client for SDK usage
const authMiddlewareOptions: AuthMiddlewareOptions = {
  host: commercetoolsConfig.authUrl,
  projectKey: commercetoolsConfig.projectKey,
  credentials: {
    clientId: commercetoolsConfig.clientId,
    clientSecret: commercetoolsConfig.clientSecret,
  },
  scopes: [`manage_project:${commercetoolsConfig.projectKey}`],
};

const httpMiddlewareOptions: HttpMiddlewareOptions = {
  host: commercetoolsConfig.apiUrl,
};

const ctpClient = new ClientBuilder()
  .withProjectKey(commercetoolsConfig.projectKey)
  .withClientCredentialsFlow(authMiddlewareOptions)
  .withHttpMiddleware(httpMiddlewareOptions)
  .build();

export const apiRoot = createApiBuilderFromCtpClient(ctpClient).withProjectKey({
  projectKey: commercetoolsConfig.projectKey,
});
