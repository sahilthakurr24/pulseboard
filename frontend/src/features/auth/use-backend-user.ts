import { useContext } from "react";

import { BackendUserContext } from "@/features/auth/backend-user-context";

export function useBackendUser() {
  return useContext(BackendUserContext);
}
