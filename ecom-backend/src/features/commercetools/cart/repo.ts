import type { Request, Response } from "express";
import type { Cart, CartItem, CartAction, CartModel } from "./model";

export interface CartRepository {
  updateCart(
    cartId: string,
    version: number,
    actions: CartAction[],
    req?: Request,
    res?: Response
  ): Promise<CartModel | null>;
  createCart(
    items: CartItem[],
    currency: string,
    country?: string,
    existingCartId?: string,
    email?: string,
    req?: Request,
    res?: Response
  ): Promise<CartModel | null>;
  getCart(cartId: string, req?: Request, res?: Response): Promise<Cart>;
  getCartByEmail(email: string, req?: Request, res?: Response): Promise<Cart | null>;
  getCartDetailsByEmail(email: string, req?: Request, res?: Response): Promise<CartModel | null>;
  deleteCart(cartId: string, version: number, req?: Request): Promise<void>;
  getCartModel(cartId: string, req?: Request): Promise<CartModel>;
  getCartWithExpands(cartId: string, req?: Request): Promise<any>;
  createShareToken(
    cartId: string,
    senderEmail: string,
    senderName: string,
    req?: Request
  ): Promise<{ shareToken: string; shareUrl: string }>;
  getSharedCart(shareToken: string, req?: Request): Promise<any>;

  // Rich Repository Methods
  addItem(
    cartId: string | undefined,
    items: Array<{
      productId: string;
      variantId: number;
      quantity: number;
      customFields: Record<string, any>;
      currency: string;
      externalPrice?: any;
    }>,
    email?: string,
    country?: string,
    req?: Request,
    res?: Response
  ): Promise<CartModel | null>;

  updateItem(
    cartId: string,
    associationKey: string,
    targetTotalQty: number,
    req?: Request,
    res?: Response
  ): Promise<CartModel | null>;

  getUnifiedCart(cartId: string, req?: Request, res?: Response, cartModel?: CartModel): Promise<any>;

  recalculateMultiBuyDiscounts(cartId: string, req?: Request, res?: Response): Promise<CartModel | null>;

  // Merge & User Management
  getCustomerIdByEmail(email: string): Promise<string | null>;
  createCustomer(email: string, firstName: string, lastName: string): Promise<any | null>;
  getActiveCartByAnonymousId(anonymousId: string): Promise<CartModel | null>;
  getActiveCartByEmail(email: string): Promise<CartModel | null>;
  assignCartToCustomer(cartId: string, version: number, customerId: string, customerEmail: string): Promise<CartModel | null>;
  mergeCarts(targetCart: CartModel, sourceCart: CartModel): Promise<CartModel | null>;
}
