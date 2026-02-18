import type { AuthRepository } from "../repo";

export class LoginUseCase {
  constructor(private authRepository: AuthRepository) {}

  getLoginUrl(): string {
    return this.authRepository.getLoginUrl();
  }

  async handleCallback(code: string) {
    return this.authRepository.exchangeCodeForToken(code);
  }

  async getUserFromToken(token: string) {
    return this.authRepository.getUserInfo(token);
  }
}
