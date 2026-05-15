import axios, { type AxiosRequestConfig } from "axios";

import { backendBaseUrl } from "@/lib/env";

export const api = axios.create({
  baseURL: backendBaseUrl,
  headers: {
    "Content-Type": "application/json",
  },
});

type ApiRequestOptions = AxiosRequestConfig & {
  token?: string | null;
};

type ErrorResponseBody = {
  error?: unknown;
  errors?: unknown;
  message?: unknown;
};

export class HttpError extends Error {
  status: number;
  statusText: string;
  details: unknown;

  constructor({
    details,
    message,
    status,
    statusText,
  }: {
    details: unknown;
    message: string;
    status: number;
    statusText: string;
  }) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.statusText = statusText;
    this.details = details;
  }
}

function isErrorResponseBody(value: unknown): value is ErrorResponseBody {
  return typeof value === "object" && value !== null;
}

function stringifyErrorValue(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }

  if (Array.isArray(value)) {
    const messages = value
      .map((item) => stringifyErrorValue(item))
      .filter((message): message is string => Boolean(message));

    return messages.length > 0 ? messages.join(", ") : null;
  }

  if (isErrorResponseBody(value)) {
    return (
      stringifyErrorValue(value.message) ??
      stringifyErrorValue(value.error) ??
      stringifyErrorValue(value.errors)
    );
  }

  return null;
}

function getHttpErrorMessage(data: unknown, fallback: string) {
  return stringifyErrorValue(data) ?? fallback;
}

export function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof HttpError) {
    return error.message;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

export async function apiRequest<T>({
  token,
  headers,
  ...config
}: ApiRequestOptions): Promise<T> {
  try {
    const response = await api.request<T>({
      ...config,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      const status = error.response.status;
      const statusText = error.response.statusText || "Request failed";
      const message = getHttpErrorMessage(
        error.response.data,
        `${status} ${statusText}`,
      );

      throw new HttpError({
        details: error.response.data,
        message,
        status,
        statusText,
      });
    }

    throw error;
  }
}
