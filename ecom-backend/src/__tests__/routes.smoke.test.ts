/**
 * Route-level smoke tests: verify that boot + feature mounts register routes correctly.
 * No API logic changes; these guard against regressions when refactoring route wiring.
 */
import request from "supertest";
import { createApp } from "../boot";
import { appDeps } from "../di/container";

const app = createApp(appDeps);

describe("Routes smoke tests", () => {
  describe("GET /api/health", () => {
    it("returns 200 and healthy payload (public, no auth)", async () => {
      const res = await request(app).get("/api/health");
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        status: "healthy",
        httpStatus: 200,
        ok: true,
        service: "ct-backend-middleware",
      });
      expect(res.body.timestamp).toBeDefined();
    });
  });

  describe("Protected /api routes without auth", () => {
    it("GET /api/orders returns 401 when Authorization header is missing", async () => {
      const res = await request(app).get("/api/orders");
      expect(res.status).toBe(401);
    });

    it("GET /api/cart without auth returns 400 (cart is public; cartId or email required)", async () => {
      const res = await request(app).get("/api/cart");
      expect(res.status).toBe(400);
    });

    it("GET /api/products returns 401 when Authorization header is missing", async () => {
      const res = await request(app).get("/api/products");
      expect(res.status).toBe(401);
    });

    it("GET /api/stores returns 401 when Authorization header is missing", async () => {
      const res = await request(app).get("/api/stores");
      expect(res.status).toBe(401);
    });

    it("GET /api/channels returns 401 when Authorization header is missing", async () => {
      const res = await request(app).get("/api/channels");
      expect(res.status).toBe(401);
    });

    it("GET /api/customer-groups returns 401 when Authorization header is missing", async () => {
      const res = await request(app).get("/api/customer-groups");
      expect(res.status).toBe(401);
    });

    it("GET /api/product-discounts returns 401 when Authorization header is missing", async () => {
      const res = await request(app).get("/api/product-discounts");
      expect(res.status).toBe(401);
    });

    it("GET /api/project returns 401 when Authorization header is missing", async () => {
      const res = await request(app).get("/api/project");
      expect(res.status).toBe(401);
    });

    it("POST /api/tax/calculate returns 401 when Authorization header is missing", async () => {
      const res = await request(app).post("/api/tax/calculate").send({});
      expect(res.status).toBe(401);
    });

    it("GET /api/categories returns 401 when Authorization header is missing", async () => {
      const res = await request(app).get("/api/categories");
      expect(res.status).toBe(401);
    });

    it("GET /api/payment-intent/:id returns 401 when Authorization header is missing", async () => {
      const res = await request(app).get("/api/payment-intent/some-id");
      expect(res.status).toBe(401);
    });

    it("POST /api/payment/create returns 401 when Authorization header is missing", async () => {
      const res = await request(app).post("/api/payment/create").send({});
      expect(res.status).toBe(401);
    });
  });

  describe("404 for unknown routes", () => {
    it("GET /api/unknown returns 401 (auth middleware runs first for /api)", async () => {
      const res = await request(app).get("/api/unknown");
      expect(res.status).toBe(401);
    });

    it("GET /unknown returns 404", async () => {
      const res = await request(app).get("/unknown");
      expect(res.status).toBe(404);
    });
  });

  describe("Public share-basket routes (no auth)", () => {
    it("POST /api/cart/create-share-token is mounted (may 400/401 depending on body)", async () => {
      const res = await request(app)
        .post("/api/cart/create-share-token")
        .send({});
      expect([200, 400, 401]).toContain(res.status);
    });

    it("GET /api/cart/shared/:shareToken is mounted", async () => {
      const res = await request(app).get("/api/cart/shared/some-token");
      expect([200, 400, 404, 500]).toContain(res.status);
    });

    it("POST /api/email/share-basket is mounted", async () => {
      const res = await request(app).post("/api/email/share-basket").send({});
      expect([200, 400, 500]).toContain(res.status);
    });

    it("POST /api/qr/trigger is mounted (public)", async () => {
      const res = await request(app).post("/api/qr/trigger").send({});
      // Should NOT be 401. Likely 200 (ignored) or 500 (logic error) or 400 (validation)
      expect([200, 400, 500]).toContain(res.status);
      expect(res.status).not.toBe(401);
    });
  });
});
