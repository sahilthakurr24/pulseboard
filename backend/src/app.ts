import express from "express";
import { Express } from "express";
import { clerkMiddleware } from "@clerk/express";
import AuthRouter from "./modules/auth/auth.routes.js";
import PollsRouter from "./modules/polls/polls.routes.js";
import {
  corsMiddleware,
  errorHandler,
  notFoundHandler,
  securityHeaders,
} from "./common/http/middleware.js";

export const app: Express = express();

//basic middleware
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(securityHeaders);
app.use(corsMiddleware);

app.get("/health", (req, res) => {
  res.json({ healthy: true });
});

app.use(clerkMiddleware());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use("/auth/", AuthRouter);
app.use("/poll", PollsRouter);

app.use(notFoundHandler);
app.use(errorHandler);
