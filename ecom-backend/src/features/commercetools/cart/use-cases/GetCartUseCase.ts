import { CartView } from "../domain/CartView";
import { CartRepository } from "../repo";

export class GetCartUseCase {
    constructor(private cartRepository: CartRepository) { }

    async execute(cartId: string, isEmail: boolean = false, req?: any, res?: any, cartModel?: any): Promise<CartView | null> {
        if (isEmail) {
            return this.cartRepository.getCartByEmail(cartId, req, res) as unknown as CartView;
        } else {
            return this.cartRepository.getUnifiedCart(cartId, req, res, cartModel) as unknown as CartView;
        }
    }
}
