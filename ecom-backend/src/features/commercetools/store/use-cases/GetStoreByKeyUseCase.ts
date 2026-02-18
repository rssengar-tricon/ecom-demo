import type { StoreByKeyResponse } from "../model";
import type { StoreRepository } from "../repo";

export class GetStoreByKeyUseCase {
  constructor(private storeRepository: StoreRepository) {}

  async execute(key: string, req?: any): Promise<StoreByKeyResponse> {
    return this.storeRepository.getStoreByKey(key, req);
  }
}
