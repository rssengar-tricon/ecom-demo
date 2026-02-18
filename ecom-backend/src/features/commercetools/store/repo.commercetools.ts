import axios from "axios";
import { Response } from "express";
import type { StoreListResponse, StoreByKeyResponse } from "./model";
import type { StoreRepository } from "./repo";
import { BaseCommercetoolsRepository } from "../BaseCommercetoolsRepository";

export class CommercetoolsStoreRepository
  extends BaseCommercetoolsRepository
  implements StoreRepository
{
  async getStoreList(
    res: Response<StoreListResponse>,
    req?: any
  ): Promise<Response<StoreListResponse>> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    const response = await axios.get(
      `${config.apiUrl}/${config.projectKey}/stores`,
      { headers }
    );
    return res.json(response.data);
  }

  async getStoreByKey(key: string, req?: any): Promise<StoreByKeyResponse> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    const response = await axios.get(
      `${config.apiUrl}/${config.projectKey}/stores/key=${key}`,
      { headers }
    );
    return response.data;
  }
}
