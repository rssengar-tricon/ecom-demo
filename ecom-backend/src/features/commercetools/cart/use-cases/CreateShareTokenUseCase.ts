import type { CartRepository } from "../repo";

export class CreateShareTokenUseCase {
  constructor(private cartRepository: CartRepository) {}

  async execute(cartId: string, senderEmail: string, senderName: string, req?: any): Promise<{ shareToken: string; shareUrl: string }> {
    return this.cartRepository.createShareToken(cartId, senderEmail, senderName, req);
  }
}
