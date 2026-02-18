import axios from "axios";
import type { ChannelListResponse } from "./model";
import type { ChannelRepository } from "./repo";
import { BaseCommercetoolsRepository } from "../BaseCommercetoolsRepository";

export class CommercetoolsChannelRepository
  extends BaseCommercetoolsRepository
  implements ChannelRepository
{
  async getChannelList(req?: any): Promise<ChannelListResponse> {
    const config = this.getConfig();
    const url = `${config.apiUrl}/${config.projectKey}/channels`;
    const headers = await this.getAuthHeaders(req);
    const response = await axios.get(url, { headers });
    return response.data;
  }
}
