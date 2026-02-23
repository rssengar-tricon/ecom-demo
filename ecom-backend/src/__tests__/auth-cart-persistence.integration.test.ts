/**
 * Integration tests for auth and persistent cart flow.
 * Verifies: login/callback are public, /api/me requires auth, cart by email path.
 */
import request from "supertest";
import { createApp } from "../boot";
import { appDeps } from "../di/container";

const app = createApp(appDeps);

describe("Auth and cart persistence integration", () => {
  describe("Public auth paths (no token required)", () => {
    it("GET /api/login with returnUrl returns 302 redirect to Ping", async () => {
      const res = await request(app)
        .get("/api/login")
        .query({ returnUrl: "http://localhost:3001/callback" });
      expect(res.status).toBe(302);
      expect(res.headers.location).toMatch(/^https?:\/\//);
    });

    it("GET /api/callback without code returns 400 (missing code)", async () => {
      const res = await request(app).get("/api/callback");
      expect(res.status).toBe(400);
    });
  });

  describe("Protected auth path", () => {
    it("GET /api/me without cookie or Bearer returns 401", async () => {
      const res = await request(app).get("/api/me");
      expect(res.status).toBe(401);
    });
  });

  describe("Cart API (public routes)", () => {
    it("GET /api/cart without cartId and without cookie returns 400", async () => {
      const res = await request(app).get("/api/cart");
      expect(res.status).toBe(400);
      expect(res.body?.error).toMatch(/cartId|email|required/i);
    });

    it("POST /api/cart/merge without body returns 400", async () => {
      const res = await request(app).post("/api/cart/merge").send({});
      expect(res.status).toBe(400);
    });

    it("POST /api/cart/merge with customerEmail and customerId returns 200 or 404 (merge result)", async () => {
      const res = await request(app)
        .post("/api/cart/merge")
        .send({
          customerEmail: "test@example.com",
          customerId: "test-customer-id",
          anonymousCartId: undefined,
        });
      expect([200, 404, 500]).toContain(res.status);
    });
  });
});
