import { Request, Response } from "express";
import { GetCustomerGroupListUseCase } from "./service";

export class CustomerGroupController {
  constructor(private getCustomerGroupListUseCase: GetCustomerGroupListUseCase) {}

  async getCustomerGroupList(req: Request, res: Response) {
    try {
      const groupList = await this.getCustomerGroupListUseCase.execute(req);
      if (!groupList || !Array.isArray(groupList.results) || groupList.results.length === 0) {
        return res.status(404).json({ error: "Customer groups not found" });
      }
      res.json(groupList);
    } catch (error) {
      console.error("[CustomerGroupController] getCustomerGroupList error:", error);
      res.status(500).json({
        error: "Failed to fetch customer group list",
        details: error instanceof Error ? error.message : error,
      });
    }
  }
}
