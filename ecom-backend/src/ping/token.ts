import axios from "axios";
import { getPingConfig } from "../config/ping";

export async function exchangeCodeForToken(code: string): Promise<any> {
  const config = getPingConfig();
  const basicAuth = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64');
  const params = new URLSearchParams();
  params.append('grant_type', 'authorization_code');
  params.append('code', code);
  params.append('redirect_uri', config.redirectUri);

  console.log('[PING API] Token Exchange', config.tokenUrl);

  const response = await axios.post(
    config.tokenUrl,
    params,
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${basicAuth}`,
      },
    }
  );

  return response.data;
}

import { jwtDecode } from "jwt-decode";
export function getUserInfo(accessToken: string): any {
  return jwtDecode(accessToken);
}

export async function fetchPingAccessToken(scope: string): Promise<string> {
  const config = getPingConfig();
  const basicAuth = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64');
  const params = new URLSearchParams();
  params.append('grant_type', 'client_credentials');
  params.append('scope', scope);
  console.log('[PING API] POST', config.tokenUrl, params.toString());
  console.log('PING_TOKEN_URL:', process.env.PING_TOKEN_URL);
  const response = await axios.post(
    config.tokenUrl,
    params,
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${basicAuth}`,
      },
    }
  );
  console.log('[PING API] Response', response.status, response.data);
  return response.data.access_token;
}
