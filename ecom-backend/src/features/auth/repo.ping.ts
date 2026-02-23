import axios from "axios";
import { jwtDecode } from "jwt-decode";
import type { AuthRepository } from "./repo";
import { getPingConfig } from "../../config/ping";

export class PingAuthRepository implements AuthRepository {
  getLoginUrl(): string {
    const config = getPingConfig();
    const params = new URLSearchParams({
      client_id: config.clientId,
      response_type: config.responseType,
      scope: config.scope,
      redirect_uri: config.redirectUri,
    });
    return `${config.authorizationEndpoint}?${params.toString()}`;
  }

  async exchangeCodeForToken(code: string): Promise<any> {
    const config = getPingConfig();
    const basicAuth = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64");
    const params = new URLSearchParams();
    params.append("grant_type", "authorization_code");
    params.append("code", code);
    params.append("redirect_uri", config.redirectUri);

    const response = await axios.post(config.tokenUrl, params, {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${basicAuth}`,
      },
    });

    return response.data;
  }

  getUserInfo(accessToken: string): any {
    if (process.env.E2E_AUTH_BYPASS === '1' && accessToken === process.env.E2E_TEST_TOKEN) {
      return {
        email: process.env.E2E_TEST_USER_EMAIL || 'e2e@test.example',
        name: 'E2E User',
        given_name: 'E2E',
        family_name: 'User',
      };
    }
    return jwtDecode(accessToken);
  }
}
