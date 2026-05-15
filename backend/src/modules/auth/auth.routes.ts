import express from "express";
import { createUser, getMe } from "./auth.controller.js";
import { requireAuth } from "@clerk/express";
import { asyncHandler } from "../../common/http/async-handler.js";

const router = express.Router();

router.post("/create-user", requireAuth(), asyncHandler(createUser));
router.get("/get-me", requireAuth(), asyncHandler(getMe));

export default router;
