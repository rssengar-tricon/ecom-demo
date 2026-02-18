import { Request, Response } from "express";
import { GetChannelListUseCase } from "./service";

export class ChannelController {
  constructor(private getChannelListUseCase: GetChannelListUseCase) {}

  async getChannelList(req: Request, res: Response) {
    try {
      const channels = await this.getChannelListUseCase.execute(req);
      res.json(channels);
    } catch (error) {
      res.status(500).json({
        error: "Failed to fetch channel list",
        details: error instanceof Error ? error.message : error,
      });
    }
  }
}
