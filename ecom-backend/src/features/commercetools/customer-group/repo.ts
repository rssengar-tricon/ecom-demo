import type { CustomerGroupListResponse } from "./model";

export interface CustomerGroupRepository {
  getCustomerGroupList(req?: any): Promise<CustomerGroupListResponse>;
}
