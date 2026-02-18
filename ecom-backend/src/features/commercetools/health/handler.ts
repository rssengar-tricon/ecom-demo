import { Request, Response } from "express";

export const healthController = {
  health: (req: Request, res: Response) => {
    try {
      res.status(200).json({
        status: "healthy",
        httpStatus: 200,
        ok: true,
        timestamp: new Date().toISOString(),
        service: "ct-backend-middleware",
      });
    } catch (error) {
      res.status(500).json({
        status: "unhealthy",
        httpStatus: 500,
        ok: false,
        error: "Health check failed",
      });
    }
  },
};
