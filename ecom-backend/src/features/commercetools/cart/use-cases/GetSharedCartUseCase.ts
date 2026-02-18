import type { CartRepository } from "../repo";

export class GetSharedCartUseCase {
  constructor(private cartRepository: CartRepository) {}

  async execute(shareToken: string, req?: any): Promise<any> {
    return this.cartRepository.getSharedCart(shareToken, req);
  }
}
