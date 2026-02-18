import axios from "axios";
import type { Product, ProductDetails, ProductSelection, ProductSelectionProductsResult, ProductDetailsWithQuery } from "./model";
import type { ProductRepository } from "./repo";
import { BaseCommercetoolsRepository } from "../BaseCommercetoolsRepository";

class CommercetoolsProductRepository extends BaseCommercetoolsRepository implements ProductRepository {
  async getProducts(req?: any, res?: any, query?: any): Promise<Product[]> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    const response = await axios.get(`${config.apiUrl}/${config.projectKey}/product-projections`, {
      headers,
      params: query,
    });
    return response.data.results as Product[];
  }

  async getProductById(productId: string, req?: any, res?: any, query?: any): Promise<Product | null> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    try {
      const response = await axios.get(
        `${config.apiUrl}/${config.projectKey}/product-projections/${productId}`,
        { headers, params: query }
      );
      return response.data as Product;
    } catch {
      return null;
    }
  }

  async getProductDetailsById(productId: string, req?: any, query?: any): Promise<ProductDetails | null> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    try {
      const response = await axios.get(`${config.apiUrl}/${config.projectKey}/products/${productId}`, {
        headers,
        params: query,
      });
      return response.data;
    } catch {
      return null;
    }
  }

  async getProductDetailsWithQuery(req?: any, query?: any): Promise<ProductDetailsWithQuery> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    const response = await axios.get(`${config.apiUrl}/${config.projectKey}/products`, {
      headers,
      params: query,
    });
    return response.data;
  }

  async getProductSelections(req?: any, query?: any): Promise<ProductSelection[]> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    const response = await axios.get(`${config.apiUrl}/${config.projectKey}/product-selections`, {
      headers,
      params: query,
    });
    return response.data.results as ProductSelection[];
  }

  async getProductsBySelectionId(
    selectionId: string,
    req?: any,
    query?: any
  ): Promise<ProductSelectionProductsResult> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    const response = await axios.get(
      `${config.apiUrl}/${config.projectKey}/product-selections/${selectionId}/products`,
      { headers, params: query }
    );
    return response.data;
  }

  async getProductByKey(key: string, req?: any, query?: any): Promise<ProductDetails | null> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    try {
      const response = await axios.get(
        `${config.apiUrl}/${config.projectKey}/products/key=${key}`,
        { headers, params: query }
      );
      return response.data;
    } catch {
      return null;
    }
  }
}

export default CommercetoolsProductRepository;
