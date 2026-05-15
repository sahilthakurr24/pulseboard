import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";

import { AppLayout } from "@/components/layout/app-layout";
import { AnalyticsPage } from "@/pages/analytics";
import { CreatePollPage } from "@/pages/create-poll";
import { HomePage } from "@/pages/home";
import { PollDetailPage } from "@/pages/poll-detail";
import { PollsPage } from "@/pages/polls";
import { ResultsPage } from "@/pages/results";

const rootRoute = createRootRoute({
  component: () => (
    <AppLayout>
      <Outlet />
    </AppLayout>
  ),
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: HomePage,
});

const pollsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/polls",
  component: PollsPage,
});

const createPollRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/polls/create",
  component: CreatePollPage,
});

const pollDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/polls/$slug",
  component: PollDetailPage,
});

const resultsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/results",
  component: ResultsPage,
});

const analyticsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/analytics",
  component: AnalyticsPage,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  pollsRoute,
  createPollRoute,
  pollDetailRoute,
  resultsRoute,
  analyticsRoute,
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
