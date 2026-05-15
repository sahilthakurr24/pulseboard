import { SignInButton, SignUpButton, UserButton, useUser } from "@clerk/react";
import { Link } from "@tanstack/react-router";
import { LogIn, Menu, Plus, RadioTower } from "lucide-react";
import { useState } from "react";

import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { clerkPublishableKey } from "@/lib/env";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Dashboard", to: "/" },
  { label: "Polls", to: "/polls" },
  { label: "Results", to: "/results" },
  { label: "Analytics", to: "/analytics" },
] as const;

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b bg-background/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <RadioTower className="size-5" />
          </span>
          <span className="grid leading-tight">
            <strong className="text-sm font-semibold tracking-tight">
              Pulseboard
            </strong>
            <span className="text-xs text-muted-foreground">
              Live polling studio
            </span>
          </span>
        </Link>

        <nav
          className="hidden items-center gap-1 md:flex"
          aria-label="Main navigation"
        >
          {navItems.map((item) => (
            <Link
              activeProps={{
                className: "bg-accent text-accent-foreground",
              }}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              key={item.label}
              to={item.to}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          <Button asChild className="shadow-sm">
            <Link to="/polls/create">
              <Plus />
              Create poll
            </Link>
          </Button>
          <AuthControls />
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <AuthControls compact />
          <Button
            aria-expanded={open}
            aria-label="Toggle navigation"
            onClick={() => setOpen((current) => !current)}
            size="icon"
            variant="ghost"
          >
            <Menu />
          </Button>
        </div>
      </div>

      <div
        className={cn(
          "border-t px-4 py-4 md:hidden",
          open ? "block" : "hidden",
        )}
      >
        <nav className="grid gap-2" aria-label="Mobile navigation">
          {navItems.map((item) => (
            <Link
              activeProps={{
                className: "bg-accent text-accent-foreground",
              }}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              key={item.label}
              onClick={() => setOpen(false)}
              to={item.to}
            >
              {item.label}
            </Link>
          ))}
          <Button asChild className="mt-2 justify-start">
            <Link onClick={() => setOpen(false)} to="/polls/create">
              <Plus />
              Create poll
            </Link>
          </Button>
          <div className="mt-2 border-t pt-3">
            <AuthControls mobile />
          </div>
        </nav>
      </div>
    </header>
  );
}

function AuthControls({
  compact = false,
  mobile = false,
}: {
  compact?: boolean;
  mobile?: boolean;
}) {
  if (!clerkPublishableKey) {
    return (
      <Button
        className={cn(mobile && "w-full justify-start")}
        size={compact ? "icon" : "default"}
        variant="outline"
      >
        <LogIn />
        {!compact && "Sign in"}
      </Button>
    );
  }

  return <ClerkAuthControls compact={compact} mobile={mobile} />;
}

function ClerkAuthControls({
  compact,
  mobile,
}: {
  compact: boolean;
  mobile: boolean;
}) {
  const { isLoaded, isSignedIn } = useUser();

  if (!isLoaded) {
    return (
      <div
        className={cn(
          "size-9 animate-pulse rounded-full bg-muted",
          mobile && "size-10",
        )}
      />
    );
  }

  if (isSignedIn) {
    return (
      <div className={cn("flex items-center gap-2", mobile && "justify-start")}>
        <UserButton
          appearance={{
            elements: {
              avatarBox: "size-9",
              userButtonPopoverCard: "border border-border shadow-lg",
            },
          }}
        />
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-2", mobile && "grid")}>
      <SignInButton mode="modal">
        <Button
          className={cn(mobile && "w-full justify-start")}
          size={compact ? "icon" : "default"}
          variant="outline"
        >
          <LogIn />
          {!compact && "Sign in"}
        </Button>
      </SignInButton>
      {!compact && (
        <SignUpButton mode="modal">
          <Button
            className={cn(mobile && "w-full justify-start")}
            variant="secondary"
          >
            Get started
          </Button>
        </SignUpButton>
      )}
    </div>
  );
}
