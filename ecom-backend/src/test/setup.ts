/**
 * Jest setup: set dummy env vars so config-dependent modules can load when running route tests.
 * Real values are used if already set (e.g. from .env); otherwise fallbacks avoid crashes.
 */
const defaults: Record<string, string> = {
  NODE_ENV: "test",
  FRONTEND_URL: "http://localhost:3001",
  PING_CLIENT_ID: "test-client-id",
  PING_CLIENT_SECRET: "test-client-secret",
  PING_TOKEN_URL: "https://example.com/token",
  PING_INTROSPECT_URL: "https://example.com/introspect",
  PING_AUTH_URL: "https://example.com/auth",
  PING_REDIRECT_URI: "http://localhost:3000/callback",
  PING_SCOPE: "openid",
  PING_RESPONSE_TYPE: "code",
  CT_PROJECT_KEY: "test",
  CT_CLIENT_ID: "test",
  CT_CLIENT_SECRET: "test",
  CT_AUTH_URL: "https://example.com",
  CT_OAUTH_TOKEN_URL: "https://example.com/token",
  CT_API_URL: "https://api.example.com",
  CT_SCOPES: "manage_project:test",
  STRIPE_SECRET_KEY: "sk_test_dummy",
  AWS_SES_REGION: "ap-south-1",
  AWS_SES_ACCESS_KEY_ID: "test",
  AWS_SES_SECRET_ACCESS_KEY: "test",
  AWS_SES_SENDER_EMAIL: "test@example.com",
  UNPT_TOKEN_URL: "https://example.com",
  UNPT_CLIENT_ID: "test",
  UNPT_CLIENT_SECRET: "test",
  UNPT_TAX_URL: "https://example.com",
  UNPT_CUSTOMER_IDENTIFIER: "test",
};

for (const [key, value] of Object.entries(defaults)) {
  if (process.env[key] === undefined || process.env[key] === "") {
    process.env[key] = value;
  }
}
