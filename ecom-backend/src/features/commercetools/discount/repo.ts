import type {
  ProductDiscountListResponse,
  ProductDiscount,
  CartDiscountListResponse,
} from "./model";

export interface DiscountRepository {
  getProductDiscountList(req?: any): Promise<ProductDiscountListResponse>;
  getCartDiscountList(req?: any): Promise<CartDiscountListResponse>;
  getProductDiscountById(id: string, req?: any): Promise<ProductDiscount>;
}
