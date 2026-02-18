import { Request, Response } from "express";
import {
  GetProductsUseCase,
  GetProductByIdUseCase,
  GetProductDetailsByIdUseCase,
  GetProductSelectionsUseCase,
  GetProductsBySelectionIdUseCase,
  GetProductDetailsByQueryUseCase,
  GetProductByKeyUseCase,
} from "./service";

const normalize = (value: unknown): string | undefined => {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value[0];
  return undefined;
};

export class ProductController {
  constructor(
    private getProductsUseCase: GetProductsUseCase,
    private getProductByIdUseCase?: GetProductByIdUseCase,
    private getProductDetailsByIdUseCase?: GetProductDetailsByIdUseCase,
    private getProductSelectionsUseCase?: GetProductSelectionsUseCase,
    private getProductsBySelectionIdUseCase?: GetProductsBySelectionIdUseCase,
    private getProductDetailsByQueryUseCase?: GetProductDetailsByQueryUseCase,
    private getProductByKeyUseCase?: GetProductByKeyUseCase
  ) {}

  async getProductsBySelectionId(req: Request, res: Response) {
    try {
      const selectionId = normalize(
        req.cookies?.selectionId ?? req.params?.id ?? req.query?.selectionId
      );
      if (!selectionId) {
        return res.status(400).json({
          error: "selectionId is required in cookie, params, or query",
        });
      }
      if (!this.getProductsBySelectionIdUseCase) {
        return res.status(500).json({
          error: "GetProductsBySelectionIdUseCase not configured",
        });
      }
      const result = await this.getProductsBySelectionIdUseCase.execute(
        selectionId,
        req,
        req.query
      );
      if (!result) {
        return res.status(404).json({
          error: "Products for selection not found",
        });
      }
      res.json(result);
    } catch (error) {
      res.status(400).json({
        error: "Failed to fetch products for selection",
        details: error instanceof Error ? error.message : error,
      });
    }
  }

  async getProductSelections(req: Request, res: Response) {
    try {
      if (!this.getProductSelectionsUseCase) {
        return res.status(500).json({
          error: "GetProductSelectionsUseCase not configured",
        });
      }
      const selections = await this.getProductSelectionsUseCase.execute(req, req.query);
      if (!selections) {
        return res.status(404).json({
          error: "Product selections not found",
        });
      }
      res.json(selections);
    } catch (error) {
      res.status(400).json({
        error: "Failed to fetch product selections",
        details: error instanceof Error ? error.message : error,
      });
    }
  }

  async getProductDetailsById(req: Request, res: Response) {
    try {
      const productId = normalize(
        req.cookies?.productId ?? req.params?.id ?? req.query?.productId
      );
      if (!productId) {
        return res.status(400).json({
          error: "productId is required in cookie, params, or query",
        });
      }
      if (!this.getProductDetailsByIdUseCase) {
        return res.status(500).json({
          error: "GetProductDetailsByIdUseCase not configured",
        });
      }
      const product = await this.getProductDetailsByIdUseCase.execute(
        productId,
        req,
        req.query
      );
      if (!product) {
        return res.status(404).json({
          error: "Product not found",
        });
      }
      res.json(product);
    } catch (error) {
      res.status(400).json({
        error: "Failed to fetch product details",
        details: error instanceof Error ? error.message : error,
      });
    }
  }

  async getProducts(req: Request, res: Response) {
    try {
      const products = await this.getProductsUseCase.execute(req, res, req.query);
      if (!products || !Array.isArray(products)) {
        return res.status(404).json({
          error: "Products not found",
        });
      }
      const total = (products as any).total ?? products.length;
      if ((products as any).total) {
        delete (products as any).total;
      }
      res.json({
        count: products.length,
        total,
        results: products,
      });
    } catch (error) {
      res.status(400).json({
        error: "Failed to fetch products",
        details: error instanceof Error ? error.message : error,
      });
    }
  }

  async getProductsWithQuery(req: Request, res: Response) {
    try {
      const products = await this.getProductDetailsByQueryUseCase?.execute(req, req.query);
      if (!products) {
        return res.status(404).json({
          error: "Product not found",
        });
      }
      res.json(products);
    } catch (error) {
      res.status(400).json({
        error: "Failed to fetch product details",
        details: error instanceof Error ? error.message : error,
      });
    }
  }

  async getProductById(req: Request, res: Response) {
    try {
      const productId = normalize(
        req.cookies?.productId ?? req.params?.id ?? req.query?.productId
      );
      if (!productId) {
        return res.status(400).json({
          error: "productId is required in cookie, params, or query",
        });
      }
      if (!this.getProductByIdUseCase) {
        return res.status(500).json({
          error: "GetProductByIdUseCase not configured",
        });
      }
      const product = await this.getProductByIdUseCase.execute(
        productId,
        req,
        res,
        req.query
      );
      if (!product) {
        return res.status(404).json({
          error: "Product not found",
        });
      }
      res.json(product);
    } catch (error) {
      res.status(400).json({
        error: "Failed to fetch product",
        details: error instanceof Error ? error.message : error,
      });
    }
  }

  async getProductByKey(req: Request, res: Response) {
    try {
      const key = normalize(req.cookies?.key ?? req.params?.key ?? req.query?.key);
      if (!key) {
        return res.status(400).json({
          error: "key is required in cookie, params, or query",
        });
      }
      if (!this.getProductByKeyUseCase) {
        return res.status(500).json({
          error: "GetProductByKeyUseCase not configured",
        });
      }
      const product = await this.getProductByKeyUseCase.execute(key, req, req.query);
      if (!product) {
        return res.status(404).json({
          error: "Product not found",
        });
      }
      res.json(product);
    } catch (error) {
      res.status(400).json({
        error: "Failed to fetch product by key",
        details: error instanceof Error ? error.message : error,
      });
    }
  }
}
