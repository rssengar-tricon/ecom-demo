
import { CartRepository } from "../repo";
import { CartModel, CartAction } from "../model";

export class ExecuteCartActionsUseCase {
    constructor(
        private cartRepository: CartRepository
    ) { }

    async execute(
        cartId: string,
        version: number,
        actions: CartAction[],
        req?: any,
        res?: any
    ): Promise<CartModel | null> {
        // 1. Apply the requested actions first
        const updatedCart = await this.cartRepository.updateCart(cartId, version, actions, req, res);

        if (!updatedCart) {
            return null;
        }

        // 2. Trigger multi-buy recalculation to ensure discounts are properly applied
        // This is needed because quantity changes from the cart page use this endpoint
        // TEMPORARILY DISABLED - causing compilation issues
        // const recalculatedCart = await this.cartRepository.recalculateMultiBuyDiscounts(updatedCart.id, req, res);

        return updatedCart; // recalculatedCart || updatedCart;
    }
}
