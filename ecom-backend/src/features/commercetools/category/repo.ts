import type { Category, CategoryResponse } from "./model";

export interface CategoryRepository {
  getCategories(req?: any): Promise<CategoryResponse>;
  getCategoryById(id: string, params?: any, req?: any): Promise<Category>;
  getCategoryByKey(key: string, params?: any, req?: any): Promise<Category>;
}
