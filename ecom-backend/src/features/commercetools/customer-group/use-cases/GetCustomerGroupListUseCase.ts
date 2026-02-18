import type { CustomerGroupRepository } from "../repo";
import type { CustomerGroupListResponse } from "../model";

export class GetCustomerGroupListUseCase {
  constructor(private customerGroupRepository: CustomerGroupRepository) {}

  async execute(req?: any): Promise<CustomerGroupListResponse> {
    return this.customerGroupRepository.getCustomerGroupList(req);
  }
}
