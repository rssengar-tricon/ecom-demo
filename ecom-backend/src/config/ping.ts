import dotenv from "dotenv";
import { getEnv } from "./utils";
dotenv.config();

export const pingConfig = {
  clientId: getEnv("PING_CLIENT_ID"),
  clientSecret: getEnv("PING_CLIENT_SECRET"),
  tokenUrl: getEnv("PING_TOKEN_URL"),
  authorizationEndpoint: getEnv("PING_AUTH_URL"),
  redirectUri: getEnv("PING_REDIRECT_URI"),
  scope: getEnv("PING_SCOPE"),
  responseType: getEnv("PING_RESPONSE_TYPE"),
  introspectUrl: getEnv("PING_INTROSPECT_URL"),
};

export function getPingConfig() {
  return pingConfig;
}
