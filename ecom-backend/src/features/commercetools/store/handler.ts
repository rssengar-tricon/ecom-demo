import { Request, Response } from "express";
import { GetStoreListUseCase, GetStoreByKeyUseCase } from "./service";
import type { StoreListResponse } from "./model";

export class StoreController {
  constructor(
    private getStoreListUseCase: GetStoreListUseCase,
    private getStoreByKeyUseCase?: GetStoreByKeyUseCase
  ) {}

  async getStoreList(req: Request, res: Response<StoreListResponse>) {
    try {
      await this.getStoreListUseCase.execute(res, req);
    } catch (error) {
      console.error("[StoreController] getStoreList error:", error);
      res.status(500).json({
        limit: 0,
        offset: 0,
        count: 0,
        total: 0,
        results: [],
        errors: [error instanceof Error ? error.message : String(error)],
      } as StoreListResponse);
    }
  }

  async getStoreByKey(req: Request, res: Response) {
    try {
      const rawKey = req.cookies?.key ?? req.params?.key ?? req.query?.key;
      const key =
        typeof rawKey === "string"
          ? rawKey
          : Array.isArray(rawKey)
            ? rawKey[0]
            : undefined;
      if (!key) {
        return res.status(400).json({
          error: "Store key is required in cookie, params, or query",
        });
      }
      if (!this.getStoreByKeyUseCase) {
        return res.status(500).json({
          error: "GetStoreByKeyUseCase not configured",
        });
      }
      const store = await this.getStoreByKeyUseCase.execute(key, req);
      if (!store) return res.status(404).json({ error: "Store not found" });
      res.json(store);
    } catch (error) {
      console.error("[StoreController] getStoreByKey error:", error);
      res.status(500).json({
        error: "Failed to fetch store by key",
        details: error instanceof Error ? error.message : error,
      });
    }
  }
}
