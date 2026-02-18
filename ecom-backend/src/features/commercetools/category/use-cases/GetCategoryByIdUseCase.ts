import type { Category } from "../model";
import type { CategoryRepository } from "../repo";

export class GetCategoryByIdUseCase {
  private categoryRepository: CategoryRepository;

  constructor(categoryRepository: CategoryRepository) {
    this.categoryRepository = categoryRepository;
  }

  async execute(id: string, params?: any, req?: any): Promise<Category> {
    return this.categoryRepository.getCategoryById(id, params, req);
  }
}
