import axios from "axios";
import type { Category, CategoryResponse } from "./model";
import type { CategoryRepository } from "./repo";
import { BaseCommercetoolsRepository } from "../BaseCommercetoolsRepository";

export class CommercetoolsCategoryRepository
  extends BaseCommercetoolsRepository
  implements CategoryRepository
{
  async getCategories(req?: any): Promise<CategoryResponse> {
    const config = this.getConfig();
    const url = `${config.apiUrl}/${config.projectKey}/categories`;
    const headers = await this.getAuthHeaders(req);
    const response = await axios.get(url, { headers, params: req?.params });
    return response.data;
  }

  async getCategoryById(id: string, params?: any, req?: any): Promise<Category> {
    const config = this.getConfig();
    const url = `${config.apiUrl}/${config.projectKey}/categories/${id}`;
    const headers = await this.getAuthHeaders(req);
    const response = await axios.get(url, { headers, params });
    return response.data;
  }

  async getCategoryByKey(key: string, params?: any, req?: any): Promise<Category> {
    const config = this.getConfig();
    const url = `${config.apiUrl}/${config.projectKey}/categories/key=${key}`;
    const headers = await this.getAuthHeaders(req);
    const response = await axios.get(url, { headers, params });
    return response.data;
  }
}
