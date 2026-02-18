import { fetchCommerceToolsToken, getCommercetoolsConfig } from "../../config/commercetools";
import { PingAuthRepository } from "../auth/repo.ping";

export abstract class BaseCommercetoolsRepository {
  public static async initializeServiceToken(): Promise<void> {
    const config = getCommercetoolsConfig();
    const token = await fetchCommerceToolsToken(config.scopes);
    const now = Math.floor(Date.now() / 1000);
    try {
      const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64").toString());
      BaseCommercetoolsRepository.serviceTokenExpiry = payload.exp;
    } catch {
      BaseCommercetoolsRepository.serviceTokenExpiry = now + 600;
    }
    BaseCommercetoolsRepository.serviceToken = token;
  }

  private static serviceToken: string | null = null;
  private static serviceTokenExpiry: number | null = null;

  protected async getAuthHeaders(req?: any): Promise<{ Authorization: string; "Content-Type": string }> {
    const config = getCommercetoolsConfig();
    let token: string | undefined;
    const pingAuthRepo = new PingAuthRepository();

    if (req && req.cookies && req.cookies.auth_token) {
      const candidateToken = req.cookies.auth_token;
      try {
        const userInfo = pingAuthRepo.getUserInfo(candidateToken);
        const now = Math.floor(Date.now() / 1000);
        if (userInfo && userInfo.email && userInfo.exp && userInfo.exp > now) {
          token = candidateToken;
          console.log("Using valid auth_token from cookies");
        }
      } catch (e) {
        // fallback to service token
      }
    }

    if (!token) {
      const now = Math.floor(Date.now() / 1000);
      if (
        BaseCommercetoolsRepository.serviceToken &&
        BaseCommercetoolsRepository.serviceTokenExpiry &&
        BaseCommercetoolsRepository.serviceTokenExpiry > now + 60
      ) {
        token = BaseCommercetoolsRepository.serviceToken;
      } else {
        token = await fetchCommerceToolsToken(config.scopes);
        try {
          const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64").toString());
          BaseCommercetoolsRepository.serviceTokenExpiry = payload.exp;
        } catch {
          BaseCommercetoolsRepository.serviceTokenExpiry = now + 600;
        }
        BaseCommercetoolsRepository.serviceToken = token;
      }
    }

    return {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
  }

  protected getConfig() {
    return getCommercetoolsConfig();
  }
}
