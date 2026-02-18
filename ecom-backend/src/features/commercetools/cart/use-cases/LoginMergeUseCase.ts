import { CartRepository } from '../repo';
import { CartModel } from "../model";
import { Request, Response } from 'express';
import { CartMapper } from '../domain/CartMapper';

export class LoginMergeUseCase {
    private cartRepository: CartRepository;

    constructor(cartRepository: CartRepository) {
        this.cartRepository = cartRepository;
    }

    public async execute(
        anonymousId: string | undefined,
        customerEmail: string,
        pingUserInfo: any, // Basic info to create customer if needed
        req: Request,
        res: Response
    ): Promise<any> {
        // 1. Resolve Customer (Get or Create)
        let customerId = await this.cartRepository.getCustomerIdByEmail(customerEmail);

        if (!customerId) {
            // Create customer if not exists
            const firstName = pingUserInfo?.firstName || 'User';
            const lastName = pingUserInfo?.lastName || '';
            const newCustomer = await this.cartRepository.createCustomer(customerEmail, firstName, lastName);
            if (newCustomer) {
                customerId = newCustomer.id;
            } else {
                // Fallback? Or throw?
                // If we can't create a customer, we can't merge properly in standard flow.
                // But maybe we can just return the current cart?
                throw new Error("Could not create or find customer.");
            }
        }

        // 2. Get Carts
        // Customer Cart
        const customerCart = await this.cartRepository.getActiveCartByEmail(customerEmail);

        // Anonymous Cart
        let anonymousCart: CartModel | null = null;
        if (anonymousId) {
            anonymousCart = await this.cartRepository.getActiveCartByAnonymousId(anonymousId);
        }

        // 3. Merge Logic
        let finalCart: CartModel | null = null;

        if (customerCart && customerCart.lineItems && anonymousCart && anonymousCart.lineItems && anonymousCart.lineItems.length > 0) {
            // CASE: Both exist -> Merge Anon into Customer
            finalCart = await this.cartRepository.mergeCarts(customerCart, anonymousCart);
            // Verify if old cart needs deletion or if mergeCarts handles it (CT merge usually consumes the source cart or we delete it)
            // If manual merge, we delete anon cart. If API merge, same.
            // We'll rely on repository to handle the "how".
        } else if (anonymousCart && anonymousCart.lineItems && anonymousCart.lineItems.length > 0 && !customerCart) {
            // CASE: Only Anon exists -> Assign to Customer
            if (customerEmail && customerId) {
                finalCart = await this.cartRepository.assignCartToCustomer(anonymousCart.id, anonymousCart.version, customerId, customerEmail);
            } else {
                finalCart = anonymousCart;
            }
        } else if (customerCart) {
            // CASE: Only Customer exists (or Anon is empty) -> Use Customer
            finalCart = customerCart;
            // Ensure anon cart is cleaned up if it was empty? Not strictly necessary but good hygiene.
        } else {
            // CASE: No carts -> Return null or create empty? 
            // Frontend expects null usually until items added.
            finalCart = null;
        }

        if (finalCart) {
            // Map to View
            return CartMapper.map(finalCart);
        }

        return null;
    }
}
