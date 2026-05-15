import { useUser } from "@clerk/react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import {
  type BackendUser,
  createBackendUser,
  getMe,
} from "@/features/auth/auth-api";
import {
  BackendUserContext,
  type BackendUserStatus,
} from "@/features/auth/backend-user-context";
import { useBackendClient } from "@/hooks/use-backend-client";

export function AuthSyncProvider({ children }: { children: ReactNode }) {
  const client = useBackendClient();
  const { isLoaded, isSignedIn, user } = useUser();
  const syncedUserIdRef = useRef<string | null>(null);
  const [backendUser, setBackendUser] = useState<BackendUser | null>(null);
  const [status, setStatus] = useState<BackendUserStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    if (!isSignedIn || !user) {
      syncedUserIdRef.current = null;
      queueMicrotask(() => {
        setBackendUser(null);
        setStatus("idle");
        setError(null);
      });
      return;
    }

    if (syncedUserIdRef.current === user.id) {
      return;
    }

    const email =
      user.primaryEmailAddress?.emailAddress ??
      user.emailAddresses[0]?.emailAddress;

    if (!email) {
      queueMicrotask(() => {
        setStatus("error");
        setError("Signed-in Clerk user has no email address.");
      });
      return;
    }

    const imageUrl = user.imageUrl;
    const name = user.fullName ?? user.username ?? email;
    let active = true;
    syncedUserIdRef.current = user.id;
    queueMicrotask(() => {
      setStatus("syncing");
      setError(null);
    });

    async function syncUser() {
      try {
        await createBackendUser(client, {
          email,
          imageUrl,
          name,
        });

        const currentUser = await getMe(client);

        if (!active) {
          return;
        }

        setBackendUser(currentUser);
        setStatus("authenticated");
      } catch (syncError) {
        if (!active) {
          return;
        }

        syncedUserIdRef.current = null;
        setStatus("error");
        setError(
          syncError instanceof Error
            ? syncError.message
            : "Failed to sync authenticated user.",
        );
      }
    }

    void syncUser();

    return () => {
      active = false;
    };
  }, [client, isLoaded, isSignedIn, user]);

  const value = useMemo(
    () => ({
      error,
      status,
      user: backendUser,
    }),
    [backendUser, error, status],
  );

  return (
    <BackendUserContext.Provider value={value}>
      {children}
    </BackendUserContext.Provider>
  );
}
