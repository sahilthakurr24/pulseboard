import { NextFunction, Request, RequestHandler, Response } from "express";

type AsyncRouteHandler = RequestHandler | ((
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<unknown>);

export function asyncHandler(handler: AsyncRouteHandler) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
