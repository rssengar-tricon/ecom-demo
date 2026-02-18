import { CartRepository } from "../repo";
import { CartModel } from "../model";
import axios from "axios";
import { getCommercetoolsConfig } from "../../../../config/commercetools";
import { CommercetoolsCartRepository } from "../repo.commercetools";
import { DELEGATE_RATE_TO_CUSTOMER_GROUP } from "../constants";

/**
 * Interface for price change notifications
 */
interface PriceChange {
  productId: string;
  productName: string;
  oldPrice: number;
  newPrice: number;
  isAddOn?: boolean; // Flag to identify add-on price changes
  parentProductId?: string; // Link add-on to parent product
}

/**
 * SyncCartPricesUseCase
 * 
 * Synchronizes cart line item prices with the current product catalog prices.
 * 
 * ARCHITECTURE NOTES:
 * - Handles ExternalPrice mode where synthetic price IDs don't match catalog
 * - Customer groups stored at line item level via custom.fields['delegate-rate']
 * - Uses delegate-rate to match correct price tier from product catalog
 * - Compares FINAL prices only (not base + discount) to avoid false positives
 * - Applies discounted price as externalPrice (ExternalPrice mode doesn't auto-discount)
 * 
 * ADD-ON HANDLING:
 * - Add-ons are separate products in CommerceTools
 * - Available add-ons listed in product's relatedAddOns attribute
 * - Selected add-ons stored in lineItem.custom.fields.attachedAddOns (array of product IDs)
 * - Add-on prices tracked in lineItem.custom.fields.addOnPrices (parallel array)
 * - Detects and reports add-on price changes to user
 * - Updates stored add-on prices in custom field when changed
 * 
 * PRICE MATCHING PRIORITY:
 * 1. Customer group + country
 * 2. Customer group only
 * 3. Country only
 * 4. First available price (fallback)
 * 
 * SECURITY:
 * - Called before checkout and tax calculation
 * - Prevents users from checking out with stale prices
 * - Returns price changes for user notification
 */
export class SyncCartPricesUseCase {
  private ctRepository: CommercetoolsCartRepository;

  constructor(private cartRepository: CartRepository) {
    this.ctRepository = cartRepository as CommercetoolsCartRepository;
  }

  /**
   * Synchronizes cart prices with current product catalog prices
   * Handles ExternalPrice mode by comparing final prices only
   * @param cartId - The cart ID to synchronize
   * @param req - Optional request object for authentication
   * @returns Updated cart and array of price changes detected
   */
  async execute(cartId: string, req?: any): Promise<{ cart: CartModel; priceChanges: PriceChange[] }> {
    try {
      const cart = await this.fetchCart(cartId, req);
      const lineItems = cart.lineItems || [];

      if (lineItems.length === 0) {
        return { cart, priceChanges: [] };
      }

      const productIds = this.extractProductIds(lineItems);
      const productMap = await this.fetchProducts(productIds, req);
      const { actions, priceChanges } = this.buildUpdateActions(lineItems, productMap, cart);

      if (actions.length > 0) {
        let updatedCart = await this.applyCartUpdates(cartId, cart.version, actions, req);

        // After updating prices, recalculate multi-buy discounts with the new prices
        // This ensures that if catalog prices changed, the discounts are re-applied correctly
        updatedCart = await this.cartRepository.recalculateMultiBuyDiscounts(updatedCart.id, req) || updatedCart;

        return { cart: updatedCart, priceChanges };
      }

      return { cart, priceChanges: [] };

    } catch (error: any) {
      throw new Error(`Failed to sync cart prices: ${error.message}`);
    }
  }

  /**
   * Fetch cart from repository
   */
  private async fetchCart(cartId: string, req?: any): Promise<CartModel> {
    const cart = await this.cartRepository.getCartModel(cartId, req);
    if (!cart) {
      throw new Error('Cart not found');
    }
    return cart;
  }

  /**
   * Extract all product IDs from line items (including add-ons)
   */
  private extractProductIds(lineItems: any[]): Set<string> {
    const productIds = new Set<string>();

    lineItems.forEach((item: any) => {
      productIds.add(item.productId);

      const attachedAddOns = item.custom?.fields?.attachedAddOns;
      if (attachedAddOns && Array.isArray(attachedAddOns)) {
        attachedAddOns.forEach((addOnId: string) => {
          productIds.add(addOnId);
        });
      }
    });

    return productIds;
  }

  /**
   * Fetch product details from CommerceTools in parallel
   */
  private async fetchProducts(productIds: Set<string>, req?: any): Promise<Map<string, any>> {
    const config = getCommercetoolsConfig();
    const headers = await (this.ctRepository as any).getAuthHeaders(req);

    const productPromises = Array.from(productIds).map(async (productId) => {
      try {
        const url = `${config.apiUrl}/${config.projectKey}/products/${productId}`;
        console.log('[SyncCartPrices] Fetching product from:', url);

        const response = await axios.get(url, { headers });
        return response.data;
      } catch (error: any) {
        console.error(`[SyncCartPrices] Failed to fetch product ${productId}:`, error.message);
        return null;
      }
    });

    const products = (await Promise.all(productPromises)).filter(p => p !== null);
    return new Map(products.map(p => [p.id, p]));
  }

  /**
   * Build all update actions by checking line items and add-ons for price changes
   */
  private buildUpdateActions(lineItems: any[], productMap: Map<string, any>, cart: CartModel): { actions: any[]; priceChanges: PriceChange[] } {
    const actions: any[] = [];
    const priceChanges: PriceChange[] = [];
    const itemsToRemove: string[] = [];

    for (const lineItem of lineItems) {
      const product = productMap.get(lineItem.productId);

      if (!product) {
        itemsToRemove.push(lineItem.id);
        continue;
      }

      const lineItemCustomerGroupId = this.extractCustomerGroupId(lineItem);

      // Check main line item price
      const mainItemResult = this.checkLineItemPrice(lineItem, product, cart, lineItemCustomerGroupId);
      if (mainItemResult.priceChanged) {
        priceChanges.push(mainItemResult.priceChange!);
        // Action can be a single object or an array (for multi-buy items)
        if (Array.isArray(mainItemResult.action)) {
          actions.push(...mainItemResult.action);
        } else {
          actions.push(mainItemResult.action!);
        }
      }

      // Check add-on prices
      const addOnResults = this.checkAddOnPrices(lineItem, productMap, cart, lineItemCustomerGroupId);
      priceChanges.push(...addOnResults.priceChanges);
      actions.push(...addOnResults.actions);
    }

    // Add remove actions for deleted products
    itemsToRemove.forEach(lineItemId => {
      actions.push({ action: 'removeLineItem', lineItemId });
    });

    return { actions, priceChanges };
  }

  /**
   * Extract customer group ID from line item
   */
  private extractCustomerGroupId(lineItem: any): string | undefined {
    return lineItem.price?.customerGroup?.id
      || (lineItem.custom?.fields?.['delegate-rate']
        ? DELEGATE_RATE_TO_CUSTOMER_GROUP[lineItem.custom.fields['delegate-rate']]
        : undefined);
  }

  /**
   * Check if a line item's price has changed
   * Skips price change detection for items with multi-buy discounts
   */
  private checkLineItemPrice(lineItem: any, product: any, cart: CartModel, customerGroupId?: string): {
    priceChanged: boolean;
    priceChange?: PriceChange;
    action?: any;
  } {
    const prices = product.masterData.current.masterVariant.prices || [];
    const matchedPrice = this.findMatchingPrice(prices, customerGroupId, cart.country);

    if (!matchedPrice) {
      return { priceChanged: false };
    }

    const currentFinalPrice = lineItem.price.value.centAmount;
    const catalogFinalPrice = matchedPrice.discounted?.value.centAmount || matchedPrice.value.centAmount;

    // Check if item has original-base-price (set by multi-buy logic)
    // This applies to ALL items touched by multi-buy, whether they're discounted or not
    const originalBasePrice = lineItem.custom?.fields?.['original-base-price']?.centAmount;

    if (originalBasePrice) {
      // Item was processed by multi-buy logic - compare against original base price
      // This handles both discounted and non-discounted split items from multi-buy

      if (catalogFinalPrice !== originalBasePrice) {
        // Merchant changed the base price - update BOTH the custom field AND the line item price
        // Then the multi-buy recalculation will re-split and apply discounts based on new prices
        return {
          priceChanged: true,
          priceChange: {
            productId: lineItem.productId,
            productName: lineItem.name['en-US'] || lineItem.name['en'] || Object.values(lineItem.name)[0] || 'Unknown',
            oldPrice: originalBasePrice / 100,
            newPrice: catalogFinalPrice / 100
          },
          action: [
            // First update the line item price to the new catalog price
            {
              action: 'setLineItemPrice',
              lineItemId: lineItem.id,
              externalPrice: matchedPrice.discounted?.value || matchedPrice.value
            },
            // Then update the custom field to track the new base price
            {
              action: 'setLineItemCustomField',
              lineItemId: lineItem.id,
              name: 'original-base-price',
              value: {
                currencyCode: matchedPrice.value.currencyCode,
                centAmount: catalogFinalPrice
              }
            }
          ]
        };
      }

      // Price hasn't changed - no action needed
      return { priceChanged: false };
    }

    // Normal item (no multi-buy processing) - standard price check
    if (currentFinalPrice !== catalogFinalPrice) {
      return {
        priceChanged: true,
        priceChange: {
          productId: lineItem.productId,
          productName: lineItem.name['en-US'] || lineItem.name['en'] || Object.values(lineItem.name)[0] || 'Unknown',
          oldPrice: currentFinalPrice / 100,
          newPrice: catalogFinalPrice / 100
        },
        action: {
          action: 'setLineItemPrice',
          lineItemId: lineItem.id,
          externalPrice: matchedPrice.discounted?.value || matchedPrice.value
        }
      };
    }

    return { priceChanged: false };
  }

  /**
   * Check add-on prices for a line item
   */
  private checkAddOnPrices(lineItem: any, productMap: Map<string, any>, cart: CartModel, customerGroupId?: string): {
    priceChanges: PriceChange[];
    actions: any[];
  } {
    const priceChanges: PriceChange[] = [];
    const actions: any[] = [];

    const attachedAddOns = lineItem.custom?.fields?.attachedAddOns;
    if (!attachedAddOns || !Array.isArray(attachedAddOns) || attachedAddOns.length === 0) {
      return { priceChanges, actions };
    }

    const storedAddOnPrices = lineItem.custom?.fields?.addOnPrices || [];

    attachedAddOns.forEach((addOnProductId: string, index: number) => {
      const addOnProduct = productMap.get(addOnProductId);
      if (!addOnProduct) return;

      const addOnPrices = addOnProduct.masterData.current.masterVariant.prices || [];
      const addOnMatchedPrice = this.findMatchingPrice(addOnPrices, customerGroupId, cart.country);
      if (!addOnMatchedPrice) return;

      const newAddOnPrice = addOnMatchedPrice.discounted?.value.centAmount || addOnMatchedPrice.value.centAmount;
      const oldAddOnPrice = storedAddOnPrices[index];

      if (oldAddOnPrice !== undefined && oldAddOnPrice !== newAddOnPrice) {
        priceChanges.push({
          productId: addOnProductId,
          productName: addOnProduct.masterData.current.name['en-US']
            || addOnProduct.masterData.current.name['en']
            || Object.values(addOnProduct.masterData.current.name)[0]
            || 'Unknown Add-on',
          oldPrice: oldAddOnPrice / 100,
          newPrice: newAddOnPrice / 100,
          isAddOn: true,
          parentProductId: lineItem.productId
        });

        const updatedAddOnPrices = [...storedAddOnPrices];
        updatedAddOnPrices[index] = newAddOnPrice;

        actions.push({
          action: 'setLineItemCustomField',
          lineItemId: lineItem.id,
          name: 'addOnPrices',
          value: updatedAddOnPrices
        });
      } else if (oldAddOnPrice === undefined) {
        const initialAddOnPrices = storedAddOnPrices.length > 0 ? [...storedAddOnPrices] : [];
        initialAddOnPrices[index] = newAddOnPrice;

        actions.push({
          action: 'setLineItemCustomField',
          lineItemId: lineItem.id,
          name: 'addOnPrices',
          value: initialAddOnPrices
        });
      }
    });

    return { priceChanges, actions };
  }

  /**
   * Apply all update actions to the cart
   */
  private async applyCartUpdates(cartId: string, version: number, actions: any[], req?: any): Promise<CartModel> {
    actions.push({
      action: 'recalculate',
      updateProductData: true
    });

    const updatedCart = await this.cartRepository.updateCart(cartId, version, actions, req);
    if (!updatedCart) {
      throw new Error('Failed to update cart');
    }

    return updatedCart;
  }

  /**
   * Find the best matching price for a product based on customer group and country
   * Priority: customerGroup + country > customerGroup > country > first price
   */
  private findMatchingPrice(prices: any[], customerGroupId?: string, country?: string): any {
    if (!prices || prices.length === 0) return null;

    // Priority 1: Match both customerGroup and country
    if (customerGroupId && country) {
      const match = prices.find(p =>
        p.customerGroup?.id === customerGroupId && p.country === country
      );
      if (match) return match;
    }

    // Priority 2: Match customerGroup only
    if (customerGroupId) {
      const match = prices.find(p => p.customerGroup?.id === customerGroupId);
      if (match) return match;
    }

    // Priority 3: Match country only
    if (country) {
      const match = prices.find(p => p.country === country);
      if (match) return match;
    }

    // Priority 4: First price (fallback)
    return prices[0];
  }
}
