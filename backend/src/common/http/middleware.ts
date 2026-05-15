import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { env } from "../config/env.js";
import { HttpError } from "./errors.js";

export function securityHeaders(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
}

export function corsMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const requestOrigin = req.headers.origin;
  const allowsAnyOrigin = env.corsOrigins.includes("*");
  const allowedOrigin =
    allowsAnyOrigin || !requestOrigin || env.corsOrigins.includes(requestOrigin)
      ? requestOrigin ?? "*"
      : "";

  if (allowedOrigin) {
    res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
  }

  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, Clerk-Session-Id",
  );

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  if (requestOrigin && !allowedOrigin) {
    return res.status(403).json({
      success: false,
      message: "Origin is not allowed",
    });
  }

  return next();
}

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: error.flatten(),
    });
  }

  if (error instanceof HttpError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      details: error.details,
    });
  }

  console.error(error);

  return res.status(500).json({
    success: false,
    message: "Something went wrong",
  });
}
