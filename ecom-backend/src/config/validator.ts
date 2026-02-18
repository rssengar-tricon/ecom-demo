import assert from "node:assert";

export function validateConfig() {
    const requiredEnvVars = [
        "FRONTEND_URL",
        "PING_CLIENT_ID",
        "PING_CLIENT_SECRET",
        "PING_TOKEN_URL",
        "PING_AUTH_URL",
        "PING_REDIRECT_URI",
        "PING_SCOPE",
        "PING_RESPONSE_TYPE"
    ];

    console.log("[Config] Validating environment variables...");

    for (const envVar of requiredEnvVars) {
        assert.ok(process.env[envVar], `CRITICAL: Missing required environment variable: ${envVar}`);
    }

    console.log("[Config] All required environment variables are present.");
}
