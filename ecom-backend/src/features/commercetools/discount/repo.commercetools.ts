import axios from "axios";
import type {
  ProductDiscountListResponse,
  ProductDiscount,
  CartDiscountListResponse,
} from "./model";
import type { DiscountRepository } from "./repo";
import { BaseCommercetoolsRepository } from "../BaseCommercetoolsRepository";

export class CommercetoolsDiscountRepository
  extends BaseCommercetoolsRepository
  implements DiscountRepository
{
  async getProductDiscountList(req?: any): Promise<ProductDiscountListResponse> {
    const config = this.getConfig();
    const url = `${config.apiUrl}/${config.projectKey}/product-discounts`;
    const headers = await this.getAuthHeaders(req);
    const response = await axios.get(url, { headers });
    return response.data;
  }

  async getCartDiscountList(req?: any): Promise<CartDiscountListResponse> {
    const config = this.getConfig();
    const url = `${config.apiUrl}/${config.projectKey}/cart-discounts`;
    const headers = await this.getAuthHeaders(req);
    const response = await axios.get(url, { headers });
    return response.data;
  }

  async getProductDiscountById(id: string, req?: any): Promise<ProductDiscount> {
    const config = this.getConfig();
    const url = `${config.apiUrl}/${config.projectKey}/product-discounts/${id}`;
    const headers = await this.getAuthHeaders(req);
    const response = await axios.get(url, { headers });
    return response.data;
  }
}
