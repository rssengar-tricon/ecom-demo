import { Request, Response } from "express";
import {
  CreateShareTokenUseCase,
  GetSharedCartUseCase,
  AddItemUseCase,
  UpdateItemUseCase,
  GetCartUseCase,
  SyncCartPricesUseCase,
  LoginMergeUseCase,
  ExecuteCartActionsUseCase,
} from "./service";
import type { CartItem } from "./model";
import { getUserInfo } from "../../../ping/token";

export class CartController {
  private readonly CART_COOKIE_OPTIONS = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    maxAge: 1 * 24 * 60 * 60 * 1000,
  };

  constructor(
    private createShareTokenUseCase?: CreateShareTokenUseCase,
    private getSharedCartUseCase?: GetSharedCartUseCase,
    private addItemUseCase?: AddItemUseCase,
    private updateItemUseCase?: UpdateItemUseCase,
    private getCartUseCase?: GetCartUseCase,
    private syncCartPricesUseCase?: SyncCartPricesUseCase,
    private loginMergeUseCase?: LoginMergeUseCase,
    private executeCartActionsUseCase?: ExecuteCartActionsUseCase,
  ) { }

  async createShareToken(req: Request, res: Response) {
    try {
      const cartId = this.normalize(req.body.cartId);
      const senderEmail = this.normalize(req.body.senderEmail);
      const senderName = this.normalize(req.body.senderName);
      
      console.log('[ShareBasket] Creating share token:', {
        cartId,
        senderEmail,
        senderName,
        timestamp: new Date().toISOString()
      });
      
      if (!cartId || !senderEmail || !senderName) {
        console.warn('[ShareBasket] Missing required fields for share token creation');
        return res
          .status(400)
          .json({ error: "cartId, senderEmail, and senderName are required" });
      }
      if (!this.createShareTokenUseCase) {
        return res.status(500).json({ error: "Share token feature not configured" });
      }
      const result = await this.createShareTokenUseCase.execute(
        cartId,
        senderEmail,
        senderName,
        req
      );
      
      console.log('[ShareBasket] Share token created successfully:', {
        shareToken: result.shareToken,
        shareUrl: result.shareUrl
      });
      
      res.status(201).json(result);
    } catch (error: any) {
      console.error("[CartController] createShareToken error:", error);
      res.status(500).json({ error: "Failed to create share token" });
    }
  }

  async getSharedCart(req: Request, res: Response) {
    try {
      const shareToken = this.normalize(req.params.shareToken);
      
      console.log('[ShareBasket] Retrieving shared cart:', {
        shareToken,
        timestamp: new Date().toISOString()
      });
      
      if (!shareToken) {
        console.warn('[ShareBasket] Missing shareToken parameter');
        return res.status(400).json({ error: "shareToken is required" });
      }
      if (!this.getSharedCartUseCase) {
        return res.status(500).json({ error: "Share token feature not configured" });
      }
      const shareData = await this.getSharedCartUseCase.execute(shareToken, req);
      
      console.log('[ShareBasket] Share data retrieved:', {
        shareToken,
        senderEmail: shareData.senderEmail,
        senderName: shareData.senderName,
        sharedAt: shareData.sharedAt,
        expiresAt: shareData.expiresAt,
        viewCount: shareData.viewCount,
        hasCartSnapshot: !!shareData.cartSnapshot,
        cartSnapshotItemCount: shareData.cartSnapshot?.lineItems?.length
      });
      
      // Return the nested cartSnapshot from shareData
      res.status(200).json({ cartSnapshot: shareData.cartSnapshot });
    } catch (error: any) {
      console.error("[CartController] getSharedCart error:", error);
      if (error.statusCode === 410) return res.status(410).json({ error: "Share link has expired" });
      if (error.statusCode === 404) return res.status(404).json({ error: "Share link not found" });
      res.status(500).json({ error: "Failed to retrieve shared cart" });
    }
  }

  private normalize(value: unknown): string | undefined {
    if (Array.isArray(value)) return value[0];
    if (typeof value === "string") return value;
    return undefined;
  }

  private setCartCookie(res: Response, cartId: string): void {
    res.cookie("cartId", cartId, this.CART_COOKIE_OPTIONS);
  }



  async addItem(req: Request, res: Response) {
    try {
      if (!this.addItemUseCase || !this.getCartUseCase) {
        return res.status(500).json({ error: "Feature not configured" });
      }
      const { cartId, items, currency = "USD", country } = req.body;

      if (!Array.isArray(items)) {
        return res.status(400).json({ error: "Items array is required" });
      }

      const authToken = this.normalize(req.cookies["auth_token"]);
      const email = authToken ? getUserInfo(authToken)?.email : undefined;

      // Normalize items structure
      const formattedItems = items.map((i: any) => ({
        productId: i.productId,
        variantId: i.variantId,
        quantity: i.quantity,
        customFields: i.custom?.fields || {},
        currency: i.currency || currency,
        externalPrice: i.externalPrice
      }));

      const updatedCart = await this.addItemUseCase.execute(
        cartId,
        formattedItems,
        email,
        country,
        req,
        res
      );

      if (updatedCart) {
        // Return Unified Cart
        const unifiedCart = await this.getCartUseCase.execute(updatedCart.id, false, req, res, updatedCart);
        res.status(200).json(unifiedCart);
      } else {
        res.status(400).json({ error: "Failed to add items" });
      }
    } catch (error: any) {
      console.error("Error adding items batch:", error);
      res.status(500).json({ error: error.message || "Failed to add items" });
    }
  }

  async updateItem(req: Request, res: Response) {
    try {
      if (!this.updateItemUseCase || !this.getCartUseCase) {
        return res.status(500).json({ error: "Feature not configured" });
      }
      const { cartId, associationKey, quantity } = req.body;
      const updatedCart = await this.updateItemUseCase.execute(
        cartId,
        associationKey,
        quantity,
        req,
        res
      );
      if (updatedCart) {
        // Return Unified Cart
        const unifiedCart = await this.getCartUseCase.execute(updatedCart.id, false, req, res);
        res.status(200).json(unifiedCart);
      } else {
        res.status(404).json({ error: "Cart or Item not found" });
      }
    } catch (error: any) {
      console.error("Error updating item:", error);
      res.status(500).json({ error: error.message || "Failed to update item" });
    }
  }

  async syncCartPrices(req: Request, res: Response) {
    try {
      const cartId = this.normalize(req.body?.cartId);
      if (!cartId) {
        return res.status(400).json({ error: "cartId is required" });
      }
      if (!this.syncCartPricesUseCase) {
        return res.status(500).json({ error: "Sync cart prices not configured" });
      }
      const result = await this.syncCartPricesUseCase.execute(cartId, req);
      res.status(200).json(result);
    } catch (error: any) {
      console.error("[CartController] syncCartPrices error:", error);
      res.status(500).json({ error: error.message || "Failed to sync cart prices" });
    }
  }

  async getCart(req: Request, res: Response) {
    try {
      if (!this.getCartUseCase) {
        return res.status(500).json({ error: "Feature not configured" });
      }

      const cartId =
        this.normalize(req.params?.cartId) ??
        this.normalize(req.query?.cartId) ??
        this.normalize(req.cookies?.cartId);

      const authToken = this.normalize(req.cookies["auth_token"]);
      const email = authToken ? getUserInfo(authToken)?.email : undefined;

      if (!cartId && !email) {
        return res.status(400).json({ error: "cartId or email is required" });
      }

      const cart = (!cartId && email)
        ? await this.getCartUseCase.execute(email, true, req, res)
        : await this.getCartUseCase.execute(cartId!, false, req, res);

      if (cart) {
        res.status(200).json(cart);
      } else {
        res.status(404).json({ error: "Cart not found" });
      }
    } catch (error: any) {
      console.error("Error fetching unified cart:", error);
      res.status(500).json({ error: error.message || "Failed to fetch unified cart" });
    }
  }

  async mergeCarts(req: Request, res: Response) {
    try {
      const { customerEmail, customerId, anonymousCartId } = req.body;

      if (!this.loginMergeUseCase || !this.getCartUseCase) {
        return res.status(500).json({ error: "Feature not configured" });
      }

      if (!customerEmail || !customerId) {
        return res.status(400).json({ error: "customerEmail and customerId are required" });
      }

      // Execute Merge
      const mergedCart = await this.loginMergeUseCase.execute(anonymousCartId, customerEmail, { id: customerId }, req, res);

      if (mergedCart) {
        // Return Unified Cart
        const unifiedCart = await this.getCartUseCase.execute(mergedCart.id, false, req, res);
        res.status(200).json(unifiedCart);
      } else {
        // If no cart returned (e.g. both empty?), maybe allow returning 200 with empty? 
        // logic says useCase returns 'finalCart'. 
        res.status(404).json({ error: "Failed to merge or retrieve cart" });
      }

    } catch (error: any) {
      console.error("Error merging carts:", error);
      res.status(500).json({ error: error.message || "Failed to merge carts" });
    }
  }
  async executeActions(req: Request, res: Response) {
    try {
      const { cartId, version, actions } = req.body;

      if (!this.executeCartActionsUseCase || !this.getCartUseCase) {
        return res.status(500).json({ error: "Feature not configured" });
      }

      if (!cartId || version === undefined || !actions) {
        return res.status(400).json({ error: "cartId, version, and actions are required" });
      }
      const updatedCart = await this.executeCartActionsUseCase.execute(cartId, version, actions, req, res);

      if (updatedCart) {
        // Return Unified Cart (pass raw cart to avoid re-fetching)
        const unifiedCart = await this.getCartUseCase.execute(updatedCart.id, false, req, res, updatedCart);
        res.status(200).json(unifiedCart);
      } else {
        res.status(404).json({ error: "Cart not found or update failed" });
      }

    } catch (error: any) {
      console.error("Error executing cart actions:", error);
      res.status(500).json({ error: error.message || "Failed to execute cart actions" });
    }
  }
}
