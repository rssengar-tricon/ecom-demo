import { Request, Response } from "express";
import {
  GetCategoriesUseCase,
  GetCategoryByIdUseCase,
  GetCategoryByKeyUseCase,
} from "./service";
import type { Category } from "./model";

export class CategoryController {
  constructor(
    private getCategoriesUseCase: GetCategoriesUseCase,
    private getCategoryByIdUseCase: GetCategoryByIdUseCase,
    private getCategoryByKeyUseCase: GetCategoryByKeyUseCase
  ) {}

  async getCategories(req: Request, res: Response) {
    try {
      const categoryList = await this.getCategoriesUseCase.execute(req);

      if (!categoryList || !Array.isArray(categoryList.results)) {
        return res.status(500).json({ error: "Malformed response" });
      }

      if (categoryList.results.length === 0) {
        return res.status(404).json({ error: "No categories found" });
      }

      res.json(categoryList);
    } catch (error) {
      res.status(500).json({
        error: "Failed to fetch categories",
        details: error instanceof Error ? error.message : error,
      });
    }
  }

  async getCategory(req: Request, res: Response) {
    try {
      const rawId = req.params?.id ?? req.cookies?.categoryId;
      const rawKey = req.params?.key;

      const id =
        typeof rawId === "string"
          ? rawId
          : Array.isArray(rawId)
            ? rawId[0]
            : undefined;

      const key =
        typeof rawKey === "string"
          ? rawKey
          : Array.isArray(rawKey)
            ? rawKey[0]
            : undefined;

      let category: Category | null = null;

      if (id) {
        category = await this.getCategoryByIdUseCase.execute(id, req.query, req);
      } else if (key) {
        category = await this.getCategoryByKeyUseCase.execute(key, req.query, req);
      } else {
        return res.status(400).json({ error: "Category id or key required" });
      }

      if (!category) {
        return res.status(404).json({ error: "Category not found" });
      }

      res.json(category);
    } catch (error) {
      res.status(500).json({
        error: "Failed to fetch category",
        details: error instanceof Error ? error.message : error,
      });
    }
  }
}
