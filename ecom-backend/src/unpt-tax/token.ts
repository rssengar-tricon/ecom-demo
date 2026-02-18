import axios from "axios";
import { getUnptConfig } from "../config/unpt";
import { container } from "tsyringe";

/**
 * Fetches an UNPT tax token using client credentials.
 * Caches the token globally in Redis as unpt_tax_token.
 */
export async function fetchUnptTaxToken(): Promise<string> {
  const config = getUnptConfig();
  const params = new URLSearchParams();
  params.append('grant_type', 'client_credentials');
  params.append('client_id', config.clientId);
  params.append('client_secret', config.clientSecret);
  const response = await axios.post(
    config.tokenUrl,
    params,
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return response.data.access_token;
}
