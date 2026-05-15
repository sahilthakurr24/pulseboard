import type { BackendClient } from "@/hooks/use-backend-client";

export type CreateUserPayload = {
  email: string;
  name: string;
  imageUrl: string;
};

export type BackendUser = {
  id?: string;
  email?: string;
  name?: string;
  imageUrl?: string;
  [key: string]: unknown;
};

export function createBackendUser(
  client: BackendClient,
  payload: CreateUserPayload,
) {
  return client.post<BackendUser>("/auth/create-user", payload);
}

export function getMe(client: BackendClient) {
  return client.get<BackendUser>("/auth/get-me");
}
