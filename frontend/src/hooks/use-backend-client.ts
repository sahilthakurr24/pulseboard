import { useAuth } from "@clerk/react";
import { useMemo } from "react";

import { apiRequest } from "@/lib/api";

export type BackendClient = ReturnType<typeof useBackendClient>;

export function useBackendClient() {
  const { getToken } = useAuth();

  return useMemo(
    () => ({
      async get<T>(path: string) {
        const token = await getToken();

        return apiRequest<T>({ token, url: path });
      },
      async post<T>(path: string, body: unknown) {
        const token = await getToken();

        return apiRequest<T>({
          data: body,
          method: "POST",
          token,
          url: path,
        });
      },
      async patch<T>(path: string, body?: unknown) {
        const token = await getToken();

        return apiRequest<T>({
          data: body,
          method: "PATCH",
          token,
          url: path,
        });
      },
      async delete<T>(path: string) {
        const token = await getToken();

        return apiRequest<T>({
          method: "DELETE",
          token,
          url: path,
        });
      },
    }),
    [getToken],
  );
}
