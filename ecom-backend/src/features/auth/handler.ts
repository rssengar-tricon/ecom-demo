import { Request, Response } from "express";
import assert from "node:assert";
import { LoginUseCase } from "./service";
import { PAYMENT_METADATA_STORE_STRIPE_MAPPING } from "../../constants/paymentConstants";

const normalize = (value: unknown): string | undefined => {
  if (typeof value === "string") return value;
  if (Array.isArray(value) && value.length > 0) return value[0];
  return undefined;
};

const normalizeBoolean = (value: unknown): boolean => {
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  return false;
};

export class AuthController {
  constructor(private loginUseCase: LoginUseCase) {}

  /** E2E only: set auth cookie and redirect to frontend (no Ping). Requires E2E_AUTH_BYPASS=1 and E2E_TEST_TOKEN set. */
  testLogin = (req: Request, res: Response): void => {
    if (process.env.E2E_AUTH_BYPASS !== '1' || !process.env.E2E_TEST_TOKEN) {
      res.status(404).json({ error: 'Not available' });
      return;
    }
    const returnUrl = normalize(req.query?.returnUrl) || (process.env.FRONTEND_URL ?? 'http://localhost:3001');
    const frontendBase = process.env.FRONTEND_URL ?? 'http://localhost:3001';
    const target = returnUrl.startsWith('http') ? returnUrl : `${frontendBase}${returnUrl.startsWith('/') ? '' : '/'}${returnUrl}`;
    res.cookie('auth_token', process.env.E2E_TEST_TOKEN, {
      httpOnly: true,
      secure: false,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: 'lax',
    });
    res.redirect(target);
  };

  login = (req: Request, res: Response): void => {
    try {
      const returnUrl = normalize(req.query?.returnUrl);

      if (returnUrl) {
        res.cookie("login_return_url", returnUrl, {
          httpOnly: true,
          secure: false,
          maxAge: 5 * 60 * 1000,
          sameSite: "lax",
        });
      }

      const url = this.loginUseCase.getLoginUrl();
      res.redirect(url);
    } catch (error) {
      console.error("[Auth] login error:", error);
      res.status(500).json({ error: "Failed to initiate login" });
    }
  };

  callback = async (req: Request, res: Response): Promise<void> => {
    try {
      const code = normalize(req.query?.code);

      if (!code) {
        res.status(400).json({ error: "Missing authorization code" });
        return;
      }

      const tokenData = await this.loginUseCase.handleCallback(code);
      assert.ok(tokenData.access_token, "Access token must be present");
      assert.ok(typeof tokenData.expires_in === "number", "expires_in must be a number");

      res.cookie("auth_token", tokenData.access_token, {
        httpOnly: true,
        secure: false,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        sameSite: "lax",
      });

      if (tokenData.refresh_token) {
        res.cookie("refresh_token", tokenData.refresh_token, {
          httpOnly: true,
          secure: false,
          maxAge: 30 * 24 * 60 * 60 * 1000,
          sameSite: "lax",
        });
      }

      const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:3001";
      const returnUrl = normalize(req.cookies?.login_return_url);

      if (returnUrl && returnUrl.startsWith(frontendUrl)) {
        res.clearCookie("login_return_url");
        res.redirect(returnUrl);
      } else {
        res.redirect(frontendUrl);
      }
    } catch (error) {
      console.error("[Auth] callback error:", error);
      res.status(500).json({ error: "Login failed" });
    }
  };

  me = async (req: Request, res: Response): Promise<void> => {
    const token = normalize(req.cookies?.auth_token);

    if (!token) {
      res.status(401).json({
        success: false,
        error: { message: "Not authenticated", code: "UNAUTHORIZED" },
      });
      return;
    }

    try {
      const userInfo = await this.loginUseCase.getUserFromToken(token);

      res.json({
        success: true,
        data: {
          authenticated: true,
          user: {
            name: userInfo.name || userInfo.nickname || userInfo.given_name || "User",
            email: userInfo.email,
          },
        },
      });
    } catch (error) {
      console.error("[Auth] me error:", error);
      res.status(401).json({
        success: false,
        error: { message: "Invalid or expired token", code: "INVALID_TOKEN" },
      });
    }
  };

  logout = async (req: Request, res: Response): Promise<void> => {
    const confirm = normalizeBoolean(req.body?.confirm);
    const cartId = normalize(req.cookies?.cartId);
    const hasActiveCart = !!cartId;

    if (hasActiveCart && !confirm) {
      res.status(202).json({
        success: true,
        data: {
          message: "Active cart found",
          hasActiveCart: true,
          confirmed: false,
        },
      });
      return;
    }

    this.clearAllCookies(res);

    res.status(200).json({
      success: true,
      data: {
        message: "Logged out successfully",
        hasActiveCart,
        confirmed: confirm,
      },
    });
  };

  private clearAllCookies(res: Response): void {
    res.clearCookie("auth_token", { path: "/" });
    res.clearCookie("refresh_token", { path: "/" });
    res.clearCookie("productCache", { path: "/" });
    res.clearCookie(PAYMENT_METADATA_STORE_STRIPE_MAPPING, { path: "/" });
    // Do not clear cartId so cart persists across logout and login
  }
}
