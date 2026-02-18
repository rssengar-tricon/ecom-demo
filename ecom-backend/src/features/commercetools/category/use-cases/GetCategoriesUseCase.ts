import type { CategoryRepository } from "../repo";
import type { CategoryResponse } from "../model";

export class GetCategoriesUseCase {
  private categoryRepository: CategoryRepository;

  constructor(categoryRepository: CategoryRepository) {
    this.categoryRepository = categoryRepository;
  }

  async execute(req?: any): Promise<CategoryResponse> {
    return this.categoryRepository.getCategories(req);
  }
}
