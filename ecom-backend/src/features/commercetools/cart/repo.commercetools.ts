import axios from "axios";
import { Request, Response } from "express";
import type { Cart, CartItem, CartAction, CartModel } from "./model";
import type { CartRepository } from "./repo";
import { BaseCommercetoolsRepository } from "../BaseCommercetoolsRepository";
import {
  QUERY_SORT_BY,
  QUERY_LIMIT,
  QUERY_CART_STATE,
  ACTION_ADD_LINE_ITEM,
  ACTION_CHANGE_LINE_ITEM_QUANTITY,
  TAX_MODE_EXTERNAL,
  SHARE_TOKEN_MAX_ATTEMPTS,
  SHARE_TOKEN_LENGTH,
  SHARE_EXPIRY_DAYS,
  SHARE_BASKET_CONTAINER,
} from "./constants";
import { MultiBuyDiscountEngine, ProcessingItem } from "./domain/MultiBuyDiscountEngine";
import { CommercetoolsCategoryRepository } from "../category/repo.commercetools";
import CommercetoolsProductRepository from "../product/repo.commercetools";
import { CartMapper } from "./domain/CartMapper";
import { CartView } from "./domain/CartView";

export class CommercetoolsCartRepository extends BaseCommercetoolsRepository implements CartRepository {
  private productRepository: CommercetoolsProductRepository;
  private categoryRepository: CommercetoolsCategoryRepository;

  constructor() {
    super();
    this.productRepository = new CommercetoolsProductRepository();
    this.categoryRepository = new CommercetoolsCategoryRepository();
  }

  // Helper for Pass Check
  private isPassProduct(product: any): boolean {
    const attribs = product.masterVariant?.attributes || [];
    return attribs.some(
      (a: any) => a.name === "pass-benefits" || a.name === "pass-validity-start-date"
    );
  }

  async addItem(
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
  ): Promise<CartModel | null> {
    if (!items || items.length === 0) return null;

    const eventId = process.env.EVENT_CATEGORY_ID;
    const typeId = process.env.LINE_ITEM_TYPE_ID;

    // 1. Get Event Configuration
    let threshold = 999;
    let discountValue = 0;
    if (eventId) {
      try {
        const eventConfig = await this.categoryRepository.getCategoryById(eventId, {}, req);
        threshold = eventConfig?.custom?.fields?.["multi-buy-threshold"] || 999;
        discountValue = eventConfig?.custom?.fields?.["multi-buy-discount-value"]?.centAmount || 0;
      } catch (e) {
        console.warn("Failed to fetch event configuration", e);
      }
    }

    // 2. Resolve Products
    const productIds = [...new Set(items.map(i => i.productId))];
    const productsMap = new Map<string, any>();
    await Promise.all(productIds.map(async (pid) => {
      try {
        const p = await this.productRepository.getProductById(pid, req, res);
        if (p) productsMap.set(pid, p);
      } catch (e: any) {
        if (e.response?.status === 404) {
          // Product not found, ignore
        } else {
          console.warn(`Product ${pid} not found`, e);
        }
      }
    }));

    // 3. Get or Create Cart
    let cart: CartModel | null = null;
    if (cartId) {
      try {
        cart = await this.getCartModel(cartId, req);
      } catch (e) {
        console.warn("Cart not found, creating new one");
      }
    }

    // 4. If No Cart, Create it
    if (!cart) {
      const initialItems = items.map(item => {
        const product = productsMap.get(item.productId);
        if (!product) return null;
        // Default Base Price from Product
        const priceObj = product.masterVariant.prices?.[0];
        const productBasePrice = priceObj?.discounted?.value?.centAmount || priceObj?.value?.centAmount || 0;
        // Use External Price if provided
        const finalBasePrice = item.externalPrice?.centAmount ?? productBasePrice;

        return {
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          externalPrice: { centAmount: finalBasePrice, currencyCode: item.currency },
          custom: {
            type: { id: typeId! },
            fields: {
              ...item.customFields,
              "original-base-price": {
                "currencyCode": item.currency,
                "centAmount": finalBasePrice
              }
            }
          }
        };
      }).filter(i => i !== null) as any[];

      if (initialItems.length === 0) return null;

      const defaultCurrency = items[0].currency;
      // Use internal createCart (low-level)
      cart = await this.createCart(initialItems, defaultCurrency, country, undefined, email, req, res);
      if (!cart) return null;
    }

    // 5. Determine Actions
    return this.executeAddItemLogic(cartId, items, cart!, productsMap, threshold, discountValue, typeId!, req, res);
  }

  private async executeAddItemLogic(
    originalCartId: string | undefined,
    items: any[],
    cart: CartModel,
    productsMap: Map<string, any>,
    threshold: number,
    discountValue: number,
    typeId: string,
    req: any,
    res: any
  ) {
    const actions: CartAction[] = [];

    const isLineItemPass = (li: any) => {
      const attrs = li.variant?.attributes || [];
      return attrs.some((a: any) => a.name === "pass-benefits" || a.name === "pass-validity-start-date");
    };
    const isProductPass = (p: any) => {
      const attribs = p.masterVariant?.attributes || [];
      return attribs.some((a: any) => a.name === "pass-benefits" || a.name === "pass-validity-start-date");
    };

    // 1. Existing Items in Cart
    const allPassItems = (cart.lineItems || []).filter((li: any) => isLineItemPass(li));
    const itemsToProcess: ProcessingItem[] = allPassItems.map((i: any) => ({
      id: i.id, productId: i.productId, variant: i.variant, quantity: i.quantity, addedAt: i.addedAt, custom: i.custom, price: i.price?.value,
      ignoreQuantity: false
    }));

    // 2. New Items (Only if it was an UPDATE request)
    if (originalCartId) {
      for (const item of items) {
        const product = productsMap.get(item.productId);
        if (!product) continue;

        const priceObj = product.masterVariant.prices?.[0];
        const productBasePrice = priceObj?.discounted?.value?.centAmount || priceObj?.value?.centAmount || 0;
        const finalBasePrice = item.externalPrice?.centAmount ?? productBasePrice;

        if (isProductPass(product)) {
          itemsToProcess.push({
            id: `virtual-new-${Date.now()}-${Math.random()}`,
            productId: item.productId,
            variant: product.masterVariant,
            quantity: item.quantity,
            addedAt: new Date().toISOString(), // New items are newest
            custom: {
              fields: {
                ...item.customFields,
                "is-multi-buy-discount": false,
                "original-base-price": { "currencyCode": item.currency, "centAmount": finalBasePrice }
              },
              type: { id: typeId }
            },
            price: { centAmount: finalBasePrice, currencyCode: item.currency }
          });
        } else {
          // Non-Pass items added directly
          actions.push({
            action: "addLineItem",
            productId: item.productId,
            variantId: item.variantId,
            quantity: item.quantity,
            externalPrice: { centAmount: finalBasePrice, currencyCode: item.currency },
            custom: {
              type: { id: typeId },
              fields: {
                ...item.customFields,
                "is-multi-buy-discount": false,
                "original-base-price": { "currencyCode": item.currency, "centAmount": finalBasePrice }
              }
            }
          });
        }
      }
    }

    // 3. Group by ProductId and Run Engine Per Product
    console.log('[MultiBuy] Items to process:', itemsToProcess.length);
    console.log('[MultiBuy] Threshold:', threshold, 'Discount:', discountValue);
    if (itemsToProcess.length > 0) {
      // Group items by productId
      const itemsByProduct = new Map<string, ProcessingItem[]>();
      itemsToProcess.forEach(item => {
        const list = itemsByProduct.get(item.productId) || [];
        list.push(item);
        itemsByProduct.set(item.productId, list);
      });

      console.log('[MultiBuy] Grouped into', itemsByProduct.size, 'product groups');

      // Run engine for each product group
      itemsByProduct.forEach((productItems, productId) => {
        console.log('[MultiBuy] Processing product:', productId, 'with', productItems.length, 'items');
        console.log('[MultiBuy] Items:', productItems.map(i => ({
          id: i.id,
          quantity: i.quantity,
          isVirtual: i.id?.startsWith('virtual-')
        })));

        const splitActions = MultiBuyDiscountEngine.recalculateActions(
          threshold,
          discountValue,
          0,
          items[0]?.currency || "USD",
          cart,
          { typeId: "type", id: typeId },
          productItems
        );

        console.log('[MultiBuy] Product', productId, 'generated', splitActions.length, 'actions');
        actions.push(...splitActions);
      });
    }

    // 4. Consolidate Addons (Self-Healing)
    // Group addons by productId and association-key to prevent duplicates
    const addOnsByGroup = new Map<string, Map<string, any[]>>();
    cart.lineItems.forEach((item: any) => {
      if (!isLineItemPass(item)) {
        const assocKey = item.custom?.fields?.['association-key'];
        const productId = item.productId;
        if (assocKey && productId) {
          if (!addOnsByGroup.has(assocKey)) {
            addOnsByGroup.set(assocKey, new Map());
          }
          const productMap = addOnsByGroup.get(assocKey)!;
          if (!productMap.has(productId)) {
            productMap.set(productId, []);
          }
          productMap.get(productId)!.push(item);
        }
      }
    });

    // Consolidate duplicate addons
    addOnsByGroup.forEach((productMap, assocKey) => {
      productMap.forEach((addons, productId) => {
        if (addons.length > 1) {
          console.log(`[Addon Consolidation] Found ${addons.length} duplicate ${productId} addons for ${assocKey}`);

          // Keep first, merge quantities, remove rest
          const firstAddon = addons[0];
          const totalQty = addons.reduce((sum: number, a: any) => sum + a.quantity, 0);

          if (firstAddon.quantity !== totalQty) {
            actions.push({
              action: "changeLineItemQuantity",
              lineItemId: firstAddon.id,
              quantity: totalQty,
              externalPrice: firstAddon.price.value
            });
          }

          // Remove duplicates
          for (let i = 1; i < addons.length; i++) {
            actions.push({
              action: "removeLineItem",
              lineItemId: addons[i].id
            });
          }
        }
      });
    });

    if (actions.length > 0) {
      return this.updateCart(cart.id, cart.version, actions, req, res);
    }
    return cart;
  }

  async updateItem(
    cartId: string,
    associationKey: string,
    targetTotalQty: number,
    req?: Request,
    res?: Response
  ): Promise<CartModel | null> {
    const eventId = process.env.EVENT_CATEGORY_ID;
    const typeId = process.env.LINE_ITEM_TYPE_ID;

    // 1. Get Cart
    const cart = await this.getCartModel(cartId, req);
    if (!cart) throw new Error("Cart not found");

    // 2. Get Event Config
    let threshold = 999;
    let discountValue = 0;
    if (eventId) {
      try {
        const eventConfig = await this.categoryRepository.getCategoryById(eventId, {}, req);
        threshold = eventConfig?.custom?.fields?.["multi-buy-threshold"] || 999;
        discountValue = eventConfig?.custom?.fields?.["multi-buy-discount-value"]?.centAmount || 0;
      } catch (e) { console.warn("Event config fetch failed", e); }
    }

    // 3. Find Grouped Items (Target Group)
    const groupedItems = cart.lineItems.filter(
      (li: any) => li.custom?.fields?.["association-key"] === associationKey
    );
    
    if (groupedItems.length === 0) throw new Error("Item group not found");

    const itemsInGroup = groupedItems;

    const isLineItemPass = (li: any) => {
      const attrs = li.variant?.attributes || [];
      return attrs.some((a: any) => a.name === "pass-benefits" || a.name === "pass-validity-start-date");
    };

    const mainItems = itemsInGroup.filter((i: any) => isLineItemPass(i));
    const addOns = itemsInGroup.filter((i: any) => !isLineItemPass(i));

    const actions: CartAction[] = [];

    // 4. Prepare for Global Recalculation (if there are main items)
    if (mainItems.length > 0) {
      const mainProductId = mainItems[0].productId;
      const mainVariant = mainItems[0].variant;
      const currency = mainItems[0].price?.value?.currencyCode || "USD";
      // Helper to get base price from custom field or item price
      const getRealBasePrice = (li: any) => {
        return li.custom?.fields?.["original-base-price"]?.centAmount ?? li.price?.value?.centAmount ?? 0;
      };
      const realBasePrice = getRealBasePrice(mainItems[0]);

      // Collect ALL Pass items from the ENTIRE cart
      const allPassItems = cart.lineItems.filter((li: any) => isLineItemPass(li));

      // Separate into "Target Group" and "Other Groups"
      const otherPassItems = allPassItems.filter(
        (li: any) => li.custom?.fields?.["association-key"] !== associationKey
      );

      // Construct itemsToProcess
      const itemsToProcess: ProcessingItem[] = [];

      // Add other groups, filtering out any items with invalid association keys
      // to prevent stale/orphaned items from affecting multi-buy calculations
      const validOtherPassItems = otherPassItems.filter((i: any) => {
        const assocKey = i.custom?.fields?.["association-key"];
        if (!assocKey || assocKey === 'undefined') {
          console.warn(`[Backend updateItem] Filtering out item with invalid association-key: ${i.id}`);
          return false;
        }
        return true;
      });
      
      itemsToProcess.push(...validOtherPassItems.map((i: any) => ({
        id: i.id,
        productId: i.productId,
        variant: i.variant,
        quantity: i.quantity,
        addedAt: i.addedAt,
        custom: {
          ...i.custom,
          fields: {
            ...i.custom?.fields,
            "is-multi-buy-discount": i.custom?.fields?.["is-multi-buy-discount"] ?? false,
            "original-base-price": i.custom?.fields?.["original-base-price"]
          }
        },
        ignoreQuantity: false,
        price: i.price?.value
      })));

      // Handle Target Group Logic (Increase/Decrease)
      // Sort mainItems by date
      mainItems.sort((a: any, b: any) => new Date(a.addedAt).getTime() - new Date(b.addedAt).getTime());

      const currentTotalQty = mainItems.reduce((sum: number, i: any) => sum + i.quantity, 0);

      if (targetTotalQty > currentTotalQty) {
        // INCREASE
        // Add known items
        itemsToProcess.push(...mainItems.map((i: any) => ({
          id: i.id, productId: i.productId, variant: i.variant, quantity: i.quantity, addedAt: i.addedAt, custom: i.custom, price: i.price?.value
        })));

        // Add new virtual items
        const qtyToAdd = targetTotalQty - currentTotalQty;
        itemsToProcess.push({
          id: `virtual-update-new-${Date.now()}`,
          productId: mainProductId,
          variant: mainVariant,
          quantity: qtyToAdd,
          addedAt: new Date().toISOString(),
          custom: {
            fields: {
              ...(mainItems[0].custom?.fields || {}),
              "association-key": associationKey,
              "is-multi-buy-discount": false,
              "original-base-price": {
                "currencyCode": currency,
                "centAmount": realBasePrice
              }
            },
            type: { id: typeId! }
          },
          price: { centAmount: realBasePrice, currencyCode: currency }
        });
      } else if (targetTotalQty < currentTotalQty) {
        // DECREASE
        let qtyToRemove = currentTotalQty - targetTotalQty;
        for (let i = mainItems.length - 1; i >= 0; i--) {
          const item = mainItems[i];
          if (qtyToRemove <= 0) {
            itemsToProcess.push({
              id: item.id, productId: item.productId, variant: item.variant, quantity: item.quantity, addedAt: item.addedAt, custom: item.custom, price: item.price?.value
            });
            continue;
          }
          if (item.quantity > qtyToRemove) {
            itemsToProcess.push({
              id: item.id, productId: item.productId, variant: item.variant,
              quantity: item.quantity - qtyToRemove,
              addedAt: item.addedAt, custom: item.custom, price: item.price?.value
            });
            qtyToRemove = 0;
          } else {
            qtyToRemove -= item.quantity;
            // Must push with quantity 0 so Engine knows to remove it
            itemsToProcess.push({
              id: item.id, productId: item.productId, variant: item.variant,
              quantity: 0,
              addedAt: item.addedAt, custom: item.custom, price: item.price?.value
            });
          }
        }
      } else {
        // NO CHANGE
        itemsToProcess.push(...mainItems.map((i: any) => ({
          id: i.id, productId: i.productId, variant: i.variant, quantity: i.quantity, addedAt: i.addedAt, custom: i.custom, price: i.price?.value
        })));
      }

      // Execute Engine Per Product
      // Group all items by productId
      const itemsByProduct = new Map<string, ProcessingItem[]>();
      itemsToProcess.forEach(item => {
        const list = itemsByProduct.get(item.productId) || [];
        list.push(item);
        itemsByProduct.set(item.productId, list);
      });
      
      // Run engine for each product group
      itemsByProduct.forEach((productItems, productId) => {
        const splitActions = MultiBuyDiscountEngine.recalculateActions(
          threshold,
          discountValue,
          realBasePrice,
          currency,
          cart,
          { typeId: "type", id: typeId! },
          productItems
        );
        actions.push(...splitActions);
      });
    }

    // 5. Update Add-ons (Consolidate by association-key AND productId)
    // Group by association-key FIRST, then by productId within each group
    const addOnsByGroup = new Map<string, Map<string, any[]>>();
    addOns.forEach((addOn: any) => {
      const assocKey = addOn.custom?.fields?.['association-key'] || 'no-key';
      if (!addOnsByGroup.has(assocKey)) {
        addOnsByGroup.set(assocKey, new Map());
      }
      const productMap = addOnsByGroup.get(assocKey)!;
      const list = productMap.get(addOn.productId) || [];
      list.push(addOn);
      productMap.set(addOn.productId, list);
    });

    // Consolidate addons within each group
    addOnsByGroup.forEach((productMap, assocKey) => {
      productMap.forEach((lines, productId) => {
        if (lines.length === 0) return;

        const firstLine = lines[0];

        // Update quantity to match target (all passes in this group)
        if (firstLine.quantity !== targetTotalQty) {
          console.log(`[Addon Update] Setting ${productId} qty to ${targetTotalQty} for group ${assocKey}`);
          actions.push({
            action: "changeLineItemQuantity",
            lineItemId: firstLine.id,
            quantity: targetTotalQty,
            externalPrice: firstLine.price.value
          });
        }

        // Remove duplicates
        for (let i = 1; i < lines.length; i++) {
          console.log(`[Addon Update] Removing duplicate ${productId} line item ${lines[i].id}`);
          actions.push({
            action: "removeLineItem",
            lineItemId: lines[i].id
          });
        }
      });
    });

    // 6. Execute Actions
    if (actions.length > 0) {
      const result = await this.updateCart(cart.id, cart.version, actions, req, res);
      return result;
    }

    return cart;
  }

  /**
   * Recalculate multi-buy discounts for all pass items in the cart
   * This is called after executeActions to ensure discounts are properly applied
   */
  async recalculateMultiBuyDiscounts(
    cartId: string,
    req?: Request,
    res?: Response
  ): Promise<CartModel | null> {
    const eventId = process.env.EVENT_CATEGORY_ID;
    const typeId = process.env.LINE_ITEM_TYPE_ID;

    // 1. Get Cart
    let cart = await this.getCartModel(cartId, req);
    if (!cart) return null;

    // 2. Get Event Config
    let threshold = 999;
    let discountValue = 0;
    if (eventId) {
      try {
        const eventConfig = await this.categoryRepository.getCategoryById(eventId, {}, req);
        threshold = eventConfig?.custom?.fields?.["multi-buy-threshold"] || 999;
        discountValue = eventConfig?.custom?.fields?.["multi-buy-discount-value"]?.centAmount || 0;
      } catch (e) {
        console.warn("Event config fetch failed", e);
      }
    }

    console.log('[Recalculate] Threshold:', threshold, 'Discount:', discountValue);

    // 3. Collect all pass items
    const isLineItemPass = (li: any) => {
      const attrs = li.variant?.attributes || [];
      return attrs.some((a: any) => a.name === "pass-benefits" || a.name === "pass-validity-start-date");
    };

    const allPassItems = (cart.lineItems || []).filter((li: any) => isLineItemPass(li));

    console.log('[Recalculate] Found', allPassItems.length, 'pass items');

    if (allPassItems.length === 0) {
      return cart; // No passes, nothing to do
    }

    // 4. Prepare items for processing
    const itemsToProcess: ProcessingItem[] = allPassItems.map((i: any) => ({
      id: i.id,
      productId: i.productId,
      variant: i.variant,
      quantity: i.quantity,
      addedAt: i.addedAt,
      custom: i.custom,
      price: i.price?.value,
      ignoreQuantity: false
    }));

    // 5. Group by ProductId and Run multi-buy engine per product
    const itemsByProduct = new Map<string, ProcessingItem[]>();
    itemsToProcess.forEach(item => {
      const list = itemsByProduct.get(item.productId) || [];
      list.push(item);
      itemsByProduct.set(item.productId, list);
    });

    console.log('[Recalculate] Grouped into', itemsByProduct.size, 'product groups');

    const actions: CartAction[] = [];

    // Run engine for each product group
    itemsByProduct.forEach((productItems, productId) => {
      console.log('[Recalculate] Processing product:', productId, 'with', productItems.length, 'items');

      const productActions = MultiBuyDiscountEngine.recalculateActions(
        threshold,
        discountValue,
        0,
        cart.totalPrice?.currencyCode || "USD",
        cart,
        { typeId: "type", id: typeId! },
        productItems
      );

      console.log('[Recalculate] Product', productId, 'generated', productActions.length, 'actions');
      actions.push(...productActions);
    });

    console.log('[Recalculate] Total generated', actions.length, 'actions');

    // 6. Apply actions if any
    if (actions.length > 0) {
      const updatedCart = await this.updateCart(cart.id, cart.version, actions, req, res);
      if (!updatedCart) return null;
      cart = updatedCart;
    }

    // 7. Consolidate Addons (Self-Healing)
    // This runs AFTER multi-buy discount split to ensure addons are consolidated
    // even when passes are split into multiple line items
    const consolidationActions: CartAction[] = [];
    const addOnsByGroup = new Map<string, Map<string, any[]>>();

    cart.lineItems.forEach((item: any) => {
      if (!isLineItemPass(item)) {
        const assocKey = item.custom?.fields?.['association-key'];
        const productId = item.productId;
        if (assocKey && productId) {
          if (!addOnsByGroup.has(assocKey)) {
            addOnsByGroup.set(assocKey, new Map());
          }
          const productMap = addOnsByGroup.get(assocKey)!;
          if (!productMap.has(productId)) {
            productMap.set(productId, []);
          }
          productMap.get(productId)!.push(item);
        }
      }
    });

    // Consolidate duplicate addons
    addOnsByGroup.forEach((productMap, assocKey) => {
      productMap.forEach((addons, productId) => {
        if (addons.length > 1) {
          console.log(`[Addon Consolidation] Found ${addons.length} duplicate ${productId} addons for ${assocKey}`);

          const firstAddon = addons[0];
          const totalQty = addons.reduce((sum: number, a: any) => sum + a.quantity, 0);

          if (firstAddon.quantity !== totalQty) {
            consolidationActions.push({
              action: "changeLineItemQuantity",
              lineItemId: firstAddon.id,
              quantity: totalQty,
              externalPrice: firstAddon.price.value
            });
          }

          for (let i = 1; i < addons.length; i++) {
            consolidationActions.push({
              action: "removeLineItem",
              lineItemId: addons[i].id
            });
          }
        }
      });
    });

    if (consolidationActions.length > 0) {
      console.log('[Addon Consolidation] Applying', consolidationActions.length, 'actions');
      return this.updateCart(cart.id, cart.version, consolidationActions, req, res);
    }

    return cart;
  }

  async getUnifiedCart(cartId: string, req?: Request, res?: Response, cartModel?: CartModel): Promise<any> {
    let model: CartModel;
    try {
      if (cartModel) {
        model = cartModel;
      } else {
        model = await this.getCartWithExpands(cartId, req);
      }
    } catch (e) {
      throw e;
    }
    return CartMapper.map(model);
  }

  async createCart(
    items: CartItem[],
    currency: string,
    country?: string,
    existingCartId?: string,
    email?: string,
    req?: Request,
    res?: Response
  ): Promise<CartModel | null> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);

    if (existingCartId) {
      try {
        const existingCart = await this.getCartModel(existingCartId, req);
        const lineItemMap: Record<string, any> = {};
        (existingCart.lineItems || []).forEach((ci: any) => {
          const associationKey = ci.custom?.fields?.["association-key"] || "";
          const delegateRate = ci.custom?.fields?.["delegate-rate"] || "";
          const key = `${ci.productId}__${associationKey}__${delegateRate}`;
          lineItemMap[key] = ci;
        });

        const incomingMap: Record<string, { item: any; quantity: number }> = {};
        items.forEach((item) => {
          const associationKey = item.custom?.fields?.["association-key"] || "";
          const delegateRate = item.custom?.fields?.["delegate-rate"] || "";
          const key = `${item.productId}__${associationKey}__${delegateRate}`;
          if (incomingMap[key]) {
            incomingMap[key].quantity += item.quantity;
          } else {
            incomingMap[key] = { item, quantity: item.quantity };
          }
        });

        const actions: CartAction[] = [];
        Object.entries(incomingMap).forEach(([key, { item, quantity }]) => {
          const existingLineItem = lineItemMap[key];
          if (existingLineItem && existingLineItem.id) {
            const quantityChanged = existingLineItem.quantity !== quantity;
            const priceChanged =
              item.externalPrice &&
              (!existingLineItem.price ||
                existingLineItem.price.value.centAmount !== item.externalPrice.centAmount);
            if (quantityChanged || priceChanged) {
              const changeLineItemAction: any = {
                action: ACTION_CHANGE_LINE_ITEM_QUANTITY,
                lineItemId: existingLineItem.id,
                quantity,
              };
              if (item.externalPrice) changeLineItemAction.externalPrice = item.externalPrice;
              if (item.custom?.type && item.custom?.fields) {
                changeLineItemAction.custom = { type: item.custom.type, fields: item.custom.fields };
              }
              actions.push(changeLineItemAction);
            }
          } else {
            const addLineItemAction: any = {
              action: ACTION_ADD_LINE_ITEM,
              productId: item.productId,
              variantId: item.variantId,
              quantity,
            };
            if (item.externalPrice) addLineItemAction.externalPrice = item.externalPrice;
            if (item.custom?.type && item.custom?.fields) {
              addLineItemAction.custom = { type: item.custom.type, fields: item.custom.fields };
            }
            actions.push(addLineItemAction);
          }
        });
        if (email) actions.unshift({ action: "setCustomerEmail", email });
        const updatedCart = await this.updateCart(existingCartId, existingCart.version, actions, req, res);
        if (!updatedCart) throw new Error("Failed to update cart: updatedCart is null");
        return updatedCart;
      } catch (error: any) {
        console.warn("[CT API] Failed to update existing cart, creating new one:", error?.message);
        throw error;
      }
    }

    const createCartPayload: any = {
      currency,
      taxMode: TAX_MODE_EXTERNAL,
      lineItems: items.map((item) => {
        const lineItem: any = {
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
        };
        if (item.externalPrice) lineItem.externalPrice = item.externalPrice;
        if (item.custom) lineItem.custom = item.custom;
        return lineItem;
      }),
    };
    if (country) createCartPayload.country = country;
    if (req?.body?.customerGroup) createCartPayload.customerGroup = req.body.customerGroup;
    if (req?.body?.anonymousId) createCartPayload.anonymousId = req.body.anonymousId;
    if (email) createCartPayload.customerEmail = email;
    if (req?.body?.priceMode) createCartPayload.priceMode = req.body.priceMode;
    const deleteDays = parseInt(process.env.CART_DELETE_DAYS_AFTER_LAST_MODIFICATION ?? "365", 10);
    if (!Number.isNaN(deleteDays) && deleteDays >= 0) {
      createCartPayload.deleteDaysAfterLastModification = deleteDays;
    }

    const cartResponse = await axios.post(
      `${config.apiUrl}/${config.projectKey}/carts`,
      createCartPayload,
      { headers }
    );
    return cartResponse.data as CartModel | null;
  }

  async updateCart(
    cartId: string,
    version: number,
    actions: CartAction[],
    req?: Request,
    res?: Response
  ): Promise<CartModel | null> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);

    // Add expansions to ensure consistent response format
    const expands = [
      "lineItems[*].discountedPricePerQuantity[*].discountedPrice.includedDiscounts[*].discount",
      "lineItems[*].price.discounted.discount",
      "lineItems[*].distributionChannel",
      "discountCodes[*].discountCode",
      "discountCodes[*].discountCode.cartDiscounts[*]",
      "store",
    ];
    const expandQuery = expands.map((e) => `expand=${encodeURIComponent(e)}`).join("&");

    const updateResponse = await axios.post(
      `${config.apiUrl}/${config.projectKey}/carts/${cartId}?${expandQuery}`,
      { version, actions },
      { headers }
    );
    return updateResponse.data as CartModel;
  }

  async getCart(cartId: string, req?: Request, res?: Response): Promise<Cart> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    const response = await axios.get(`${config.apiUrl}/${config.projectKey}/carts/${cartId}`, {
      headers,
    });
    return this.mapCart(response.data, req, res);
  }

  async getCartByEmail(email: string, req?: Request, res?: Response): Promise<Cart | null> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    const whereClause = encodeURIComponent(
      `customerEmail="${email}" and cartState="${QUERY_CART_STATE}"`
    );
    const queryUrl = `${config.apiUrl}/${config.projectKey}/carts?where=${whereClause}&sort=${QUERY_SORT_BY}&limit=${QUERY_LIMIT}`;
    try {
      const response = await axios.get(queryUrl, { headers });
      if (response.data.results?.length > 0) {
        return this.mapCart(response.data.results[0], req, res);
      }
      return null;
    } catch (error) {
      console.error("Error fetching cart by email from Commercetools", { email, error });
      return null;
    }
  }

  async getCartDetailsByEmail(
    email: string,
    req?: Request,
    res?: Response
  ): Promise<CartModel | null> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    const whereClause = encodeURIComponent(
      `customerEmail="${email}" and cartState="${QUERY_CART_STATE}"`
    );
    const queryUrl = `${config.apiUrl}/${config.projectKey}/carts?where=${whereClause}&sort=${QUERY_SORT_BY}&limit=${QUERY_LIMIT}`;
    try {
      const response = await axios.get(queryUrl, { headers });
      if (response.data.results?.length > 0) {
        return response.data.results[0] as CartModel;
      }
      return null;
    } catch (error) {
      console.error("Error fetching cart by email from Commercetools", { email, error });
      return null;
    }
  }

  async deleteCart(cartId: string, version: number, req?: Request): Promise<void> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    await axios.delete(
      `${config.apiUrl}/${config.projectKey}/carts/${cartId}?version=${version}`,
      { headers }
    );
  }

  private async mapCart(cartData: any, req?: Request, res?: Response): Promise<Cart> {
    const items = (cartData.lineItems || []).map((li: any) => {
      let productName = "";
      if (li.name) {
        productName =
          li.name["en-US"] || li.name["en"] || li.name[Object.keys(li.name)[0]] || "";
      }
      let eventStartDate: string | undefined;
      let eventEndDate: string | undefined;
      const attributes = li.variant?.attributes || [];
      const passValidityStartDateAttr = attributes.find(
        (attr: any) => attr.name === "passValidityStartDate"
      );
      const passValidityEndDateAttr = attributes.find(
        (attr: any) => attr.name === "passValidityEndDate"
      );
      if (passValidityStartDateAttr?.value) {
        eventStartDate = Array.isArray(passValidityStartDateAttr.value)
          ? passValidityStartDateAttr.value[0]
          : passValidityStartDateAttr.value;
      }
      if (passValidityEndDateAttr?.value) {
        eventEndDate = passValidityEndDateAttr.value;
      }
      const associationKey = li.custom?.fields?.["association-key"];
      const selectedOption = li.custom?.fields?.["selected-option"];
      return {
        id: li.id,
        productId: li.productId,
        ...(productName && { productName }),
        productKey: li.productKey,
        variantId: li.variant?.id,
        quantity: li.quantity,
        version: li.version,
        ...(eventStartDate && { eventStartDate }),
        ...(eventEndDate && { eventEndDate }),
        ...(associationKey && { "association-key": associationKey }),
        ...(selectedOption && { "selected-option": selectedOption }),
        totalPrice: li.totalPrice?.centAmount || 0,
        discountedPricePerQuantity: li.discountedPricePerQuantity || [],
        totalTax: li.taxedPrice?.totalTax?.centAmount,
      };
    });
    return {
      id: cartData.id,
      version: cartData.version,
      items,
      totalPrice: cartData.totalPrice?.centAmount || 0,
      totalTax: cartData.taxedPrice?.totalTax?.centAmount,
      currencyCode: cartData.totalPrice?.currencyCode,
      billingAddress: cartData.billingAddress
        ? {
          firstName: cartData.billingAddress.firstName,
          lastName: cartData.billingAddress.lastName,
          streetName: cartData.billingAddress.streetName,
          streetNumber: cartData.billingAddress.streetNumber,
          postalCode: cartData.billingAddress.postalCode,
          city: cartData.billingAddress.city,
          country: cartData.billingAddress.country,
        }
        : undefined,
      shippingAddress: cartData.shippingAddress
        ? {
          firstName: cartData.shippingAddress.firstName,
          lastName: cartData.shippingAddress.lastName,
          streetName: cartData.shippingAddress.streetName,
          streetNumber: cartData.shippingAddress.streetNumber,
          postalCode: cartData.shippingAddress.postalCode,
          city: cartData.shippingAddress.city,
          country: cartData.shippingAddress.country,
        }
        : undefined,
    };
  }

  async getCartModel(cartId: string, req?: Request): Promise<CartModel> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    const response = await axios.get(
      `${config.apiUrl}/${config.projectKey}/carts/${cartId}`,
      { headers }
    );
    return response.data as CartModel;
  }

  async getCartWithExpands(cartId: string, req?: Request): Promise<any> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    const expands = [
      "lineItems[*].discountedPricePerQuantity[*].discountedPrice.includedDiscounts[*].discount",
      "lineItems[*].price.discounted.discount",
      "lineItems[*].distributionChannel",
      "discountCodes[*].discountCode",
      "discountCodes[*].discountCode.cartDiscounts[*]",
      "store",
    ];
    const expandQuery = expands.map((e) => `expand=${encodeURIComponent(e)}`).join("&");
    const response = await axios.get(
      `${config.apiUrl}/${config.projectKey}/carts/${cartId}?${expandQuery}`,
      { headers }
    );
    return response.data;
  }

  async createShareToken(
    cartId: string,
    senderEmail: string,
    senderName: string,
    req?: Request
  ): Promise<{ shareToken: string; shareUrl: string }> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    const crypto = require("crypto");
    const cartUrl = `${config.apiUrl}/${config.projectKey}/carts/${cartId}`;
    let cart: CartModel;
    try {
      const cartResponse = await axios.get(cartUrl, { headers });
      cart = cartResponse.data;
    } catch (error: any) {
      if (error.response?.status === 404) throw new Error("Cart not found");
      throw new Error(`Failed to fetch cart: ${error.message}`);
    }

    for (let i = 0; i < SHARE_TOKEN_MAX_ATTEMPTS; i++) {
      const shareToken = crypto.randomBytes(SHARE_TOKEN_LENGTH).toString("hex");
      try {
        const cartSnapshot = {
          lineItems: cart.lineItems.map((item: any) => ({
            productId: item.productId,
            variantId: item.variant.id,
            quantity: item.quantity,
            name: item.name,
            price: item.price.value,
            totalPrice: item.totalPrice,
            customFields: item.custom?.fields,
          })),
          totalPrice: cart.totalPrice,
          currency: cart.totalPrice.currencyCode,
        };
        const expiresAt = new Date(
          Date.now() + SHARE_EXPIRY_DAYS * 24 * 60 * 60 * 1000
        );
        const shareData = {
          cartSnapshot,
          senderEmail,
          senderName,
          sharedAt: new Date().toISOString(),
          expiresAt: expiresAt.toISOString(),
          viewCount: 0,
        };
        await axios.post(
          `${config.apiUrl}/${config.projectKey}/custom-objects`,
          { container: SHARE_BASKET_CONTAINER, key: shareToken, value: shareData },
          { headers }
        );
        const shareUrl = `${process.env.EMAIL_FRONTEND_URL || process.env.FRONTEND_URL || "http://localhost:3001"}/shared-basket/${shareToken}`;
        
        console.log('[ShareBasket] Share token stored in CommerceTools:', {
          shareToken,
          cartId: cart.id,
          cartVersion: cart.version,
          cartItemCount: cart.lineItems?.length,
          senderEmail,
          senderName,
          expiresAt: shareData.expiresAt
        });
        
        return { shareToken, shareUrl };
      } catch (error: any) {
        if (error.response?.status === 409) continue;
        console.error(
          "[CartRepository] Failed to create share token:",
          error.response?.data || error.message
        );
        throw error;
      }
    }
    throw new Error("Failed to generate unique share token");
  }

  async getSharedCart(shareToken: string, req?: Request): Promise<any> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    const customObjectUrl = `${config.apiUrl}/${config.projectKey}/custom-objects/${SHARE_BASKET_CONTAINER}/${shareToken}`;
    try {
      const response = await axios.get(customObjectUrl, { headers });
      const customObject = response.data;
      const shareData = customObject.value;
      const expiresAt = new Date(shareData.expiresAt);
      
      console.log('[ShareBasket] Retrieved share data from CommerceTools:', {
        shareToken,
        cartSnapshotExists: !!shareData.cartSnapshot,
        cartSnapshotStructure: shareData.cartSnapshot ? Object.keys(shareData.cartSnapshot) : [],
        senderEmail: shareData.senderEmail,
        senderName: shareData.senderName,
        sharedAt: shareData.sharedAt,
        expiresAt: shareData.expiresAt,
        viewCount: shareData.viewCount,
        isExpired: expiresAt < new Date()
      });
      
      if (expiresAt < new Date()) {
        console.warn('[ShareBasket] Share link expired:', { shareToken, expiresAt });
        const err: any = new Error("Share link has expired");
        err.statusCode = 410;
        throw err;
      }
      shareData.viewCount = (shareData.viewCount || 0) + 1;
      
      console.log('[ShareBasket] Incrementing view count:', {
        shareToken,
        oldViewCount: shareData.viewCount - 1,
        newViewCount: shareData.viewCount
      });
      await axios.post(
        `${config.apiUrl}/${config.projectKey}/custom-objects`,
        {
          version: customObject.version,
          container: SHARE_BASKET_CONTAINER,
          key: shareToken,
          value: shareData,
        },
        { headers }
      );
      
      console.log('[ShareBasket] Returning share data with structure:', {
        shareToken,
        topLevelKeys: Object.keys(shareData),
        hasCartSnapshot: !!shareData.cartSnapshot,
        cartSnapshotType: shareData.cartSnapshot ? typeof shareData.cartSnapshot : 'undefined'
      });
      
      return shareData;
    } catch (error: any) {
      if (error.statusCode === 410) throw error;
      if (error.response?.status === 404) {
        const notFoundError: any = new Error("Share link not found");
        notFoundError.statusCode = 404;
        throw notFoundError;
      }
      console.error(
        "[CartRepository] Failed to retrieve shared cart:",
        error.response?.data || error.message
      );
      throw new Error(`Failed to retrieve shared cart: ${error.message}`);
    }
  }


  async getCustomerIdByEmail(email: string): Promise<string | null> {
    const config = this.getConfig();
    // We don't have request context here easily unless passed, but we can default headers or use a service account token if available. 
    // BaseCommercetoolsRepository usually handles auth.
    // NOTE: We might need to pass req/res to these new methods if they rely on user-context auth, 
    // but for "system" actions (like merge on login), we safely use client credentials (which Base repo does).

    try {
      // Use axios directly with client credentials (getAuthHeaders without req implies client creds usually? Need to check Base)
      // Actually BaseCommercetoolsRepository.getAuthHeaders(req) uses flow based on req. 
      // If req is undefined, it *should* fall back to client credentials if implemented that way, 
      // OR we should pass req. Let's assume we need to pass req in UseCase and down.

      // For now, implementing with the assumption that we can get a token.
      // In 'routes.ts', we can pass 'req'.

      // Query Customer
      const encodedEmail = encodeURIComponent(`email="${email}"`);
      const response = await axios.get(
        `${config.apiUrl}/${config.projectKey}/customers?where=${encodedEmail}&limit=1`,
        { headers: await this.getAuthHeaders() }
      );

      if (response.data.results?.length > 0) {
        return response.data.results[0].id;
      }
      return null;
    } catch (error) {
      console.error("Error fetching customer by email", error);
      return null;
    }
  }

  async createCustomer(email: string, firstName: string, lastName: string): Promise<any | null> {
    const config = this.getConfig();
    try {
      const response = await axios.post(
        `${config.apiUrl}/${config.projectKey}/customers`,
        {
          email,
          firstName,
          lastName,
          password: Math.random().toString(36).slice(-8) + "Aa1!", // Random password, auth is handled by Ping
        },
        { headers: await this.getAuthHeaders() }
      );
      return response.data.customer;
    } catch (error) {
      console.error("Error creating customer", error);
      return null;
    }
  }

  async getActiveCartByAnonymousId(anonymousId: string): Promise<CartModel | null> {
    const config = this.getConfig();
    const where = encodeURIComponent(`anonymousId="${anonymousId}" and cartState="Active"`);
    try {
      const response = await axios.get(
        `${config.apiUrl}/${config.projectKey}/carts?where=${where}&limit=1&sort=lastModifiedAt desc`,
        { headers: await this.getAuthHeaders() }
      );
      if (response.data.results?.length > 0) {
        return this.getCartModel(response.data.results[0].id); // Re-fetch to get full details/expands if needed, or just return result
      }
      return null;
    } catch (error) {
      return null;
    }
  }

  // Renamed to match UseCase expectation or alias it
  async getActiveCartByEmail(email: string): Promise<CartModel | null> {
    return this.getCartDetailsByEmail(email);
  }

  async assignCartToCustomer(cartId: string, version: number, customerId: string, customerEmail: string): Promise<CartModel | null> {
    const actions: any[] = [
      { action: "setCustomerId", customerId },
      { action: "setCustomerEmail", email: customerEmail }
    ];
    return this.updateCart(cartId, version, actions);
  }

  async mergeCarts(targetCart: CartModel, sourceCart: CartModel): Promise<CartModel | null> {
    // 1. Replicate logic from frontend: Iterate source items and add to target
    // We use the 'addItem' logic which handles MultiBuy and grouping!

    const itemsToAdd = [];

    if (sourceCart.lineItems) {
      for (const item of sourceCart.lineItems) {
        itemsToAdd.push({
          productId: item.productId,
          variantId: item.variant.id,
          quantity: item.quantity,
          customFields: item.custom?.fields || {},
          currency: item.totalPrice.currencyCode || 'USD', // or item.price.value.currencyCode
          externalPrice: item.price?.value // Maintain external price if any
        });
      }
    }

    if (itemsToAdd.length === 0) return targetCart;

    // 2. Add items to target cart
    // We use 'addItem' which we already implemented!
    const updatedCart = await this.addItem(
      targetCart.id,
      itemsToAdd,
      undefined, // email already set
      undefined, // country
      undefined, // req (might need to pass for auth?) 
      undefined // res
    );

    // 3. Delete source cart
    if (updatedCart) {
      try {
        await this.deleteCart(sourceCart.id, sourceCart.version);
      } catch (e) {
        console.warn("Failed to delete source cart after merge", e);
      }
    }

    return updatedCart;
  }
}
