import axios from "axios";
import type { CustomerGroupListResponse } from "./model";
import type { CustomerGroupRepository } from "./repo";
import { BaseCommercetoolsRepository } from "../BaseCommercetoolsRepository";

export class CommercetoolsCustomerGroupRepository
  extends BaseCommercetoolsRepository
  implements CustomerGroupRepository
{
  async getCustomerGroupList(req?: any): Promise<CustomerGroupListResponse> {
    const config = this.getConfig();
    const url = `${config.apiUrl}/${config.projectKey}/customer-groups`;
    const headers = await this.getAuthHeaders(req);
    const response = await axios.get(url, { headers });
    return response.data;
  }
}
