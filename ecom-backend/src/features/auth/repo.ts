export interface AuthRepository {
  getLoginUrl(): string;
  exchangeCodeForToken(code: string): Promise<any>;
  getUserInfo(accessToken: string): any;
}
