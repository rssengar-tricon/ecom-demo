
import { CartRepository } from "../repo";
import { CartModel } from "../model";

export class AddItemUseCase {
    constructor(
        private cartRepository: CartRepository
    ) { }

    async execute(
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
        req?: any,
        res?: any
    ): Promise<CartModel | null> {
        return this.cartRepository.addItem(cartId, items, email, country, req, res);
    }
}
