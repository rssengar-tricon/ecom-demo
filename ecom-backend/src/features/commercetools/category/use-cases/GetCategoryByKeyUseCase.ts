import type { Category } from "../model";
import type { CategoryRepository } from "../repo";

export class GetCategoryByKeyUseCase {
  private categoryRepository: CategoryRepository;

  constructor(categoryRepository: CategoryRepository) {
    this.categoryRepository = categoryRepository;
  }

  async execute(key: string, params?: any, req?: any): Promise<Category> {
    return this.categoryRepository.getCategoryByKey(key, params, req);
  }
}
