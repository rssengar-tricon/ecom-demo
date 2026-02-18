import type { StoreRepository } from "../repo";
import type { StoreListResponse } from "../model";
import { Response } from "express";

export class GetStoreListUseCase {
  constructor(private storeRepository: StoreRepository) {}

  async execute(res: Response<StoreListResponse>, req?: any): Promise<Response<StoreListResponse>> {
    return this.storeRepository.getStoreList(res, req);
  }
}
