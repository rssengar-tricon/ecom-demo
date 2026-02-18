import type { Response } from "express";
import type { StoreListResponse } from "./model";
import type { StoreByKeyResponse } from "./model";

export interface StoreRepository {
  getStoreList(res: Response<StoreListResponse>, req?: any): Promise<Response<StoreListResponse>>;
  getStoreByKey(key: string, req?: any): Promise<StoreByKeyResponse>;
}
