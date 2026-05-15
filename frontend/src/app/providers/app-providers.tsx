import { ClerkProvider } from "@clerk/react";
import { RouterProvider } from "@tanstack/react-router";

import { ThemeProvider } from "@/app/providers/theme-provider";
import { router } from "@/app/router";
import { AuthSyncProvider } from "@/features/auth/auth-sync-provider";
import { clerkPublishableKey } from "@/lib/env";

if (!clerkPublishableKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY");
}

export function AppProviders() {
  return (
    <ClerkProvider publishableKey={clerkPublishableKey}>
      <AuthSyncProvider>
        <ThemeProvider>
          <RouterProvider router={router} />
        </ThemeProvider>
      </AuthSyncProvider>
    </ClerkProvider>
  );
}
