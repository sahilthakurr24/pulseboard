import { useEffect } from "react";
import { io } from "socket.io-client";

import type { VoteUpdatedPayload } from "@/features/polls/poll-types";
import { backendBaseUrl } from "@/lib/env";

const socket = io(backendBaseUrl, {
  autoConnect: true,
});

export function useVoteUpdates(
  pollSlug: string | undefined,

  onUpdate: (payload: VoteUpdatedPayload) => void,
) {
  useEffect(() => {
    if (!pollSlug) {
      return;
    }

    const handler = (payload: VoteUpdatedPayload) => {
      if (payload.pollSlug === pollSlug || payload.slug === pollSlug) {
        onUpdate(payload);
      }
    };

    socket.on("vote-updated", handler);

    return () => {
      socket.off("vote-updated", handler);
    };
  }, [onUpdate, pollSlug]);
}

export function useAllVoteUpdates(
  onUpdate: (payload: VoteUpdatedPayload) => void,
) {
  useEffect(() => {
    socket.on("vote-updated", onUpdate);

    return () => {
      socket.off("vote-updated", onUpdate);
    };
  }, [onUpdate]);
}
