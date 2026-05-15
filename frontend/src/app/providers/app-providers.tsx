import { ClerkProvider } from "@clerk/react";
import { RouterProvider } from "@tanstack/react-router";

import { ThemeProvider } from "@/app/providers/theme-provider";
import { router } from "@/app/router";
import { AuthSyncProvider } from "@/features/auth/auth-sync-provider";
import { clerkPublishableKey } from "@/lib/env";

export function AppProviders() {
  const app = (
    <ThemeProvider>
      <RouterProvider router={router} />
    </ThemeProvider>
  );

  if (!clerkPublishableKey) {
    return app;
  }

  return (
    <ClerkProvider publishableKey={clerkPublishableKey}>
      <AuthSyncProvider>{app}</AuthSyncProvider>
    </ClerkProvider>
  );
}
