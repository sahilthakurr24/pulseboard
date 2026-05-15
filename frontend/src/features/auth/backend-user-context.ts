import { createContext } from "react";

import type { BackendUser } from "@/features/auth/auth-api";

export type BackendUserStatus = "idle" | "syncing" | "authenticated" | "error";

export type BackendUserContextValue = {
  error: string | null;
  status: BackendUserStatus;
  user: BackendUser | null;
};

export const BackendUserContext = createContext<BackendUserContextValue>({
  error: null,
  status: "idle",
  user: null,
});
