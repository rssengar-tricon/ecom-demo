
import { CartRepository } from "../repo";
import { CartModel } from "../model";

export class UpdateItemUseCase {
    constructor(
        private cartRepository: CartRepository
    ) { }

    async execute(
        cartId: string,
        associationKey: string,
        targetTotalQty: number,
        req?: any,
        res?: any
    ): Promise<CartModel | null> {
        return this.cartRepository.updateItem(cartId, associationKey, targetTotalQty, req, res);
    }
}
