import type { BackendClient } from "@/hooks/use-backend-client";
import { apiRequest } from "@/lib/api";
import type {
  CreatePollPayload,
  Poll,
  PollOption,
  CreatePollResponse,
  MyPollsResponse,
  GetPollResponse,
  PollResponse,
} from "@/features/polls/poll-types";

type PollMutationResponse = Poll | PollResponse;
type VoteCountSource = Pick<
  PollOption,
  "votesCount" | "voteCount" | "votes" | "_count"
>;

function isWrappedPoll(
  response: PollMutationResponse,
): response is PollResponse {
  return "poll" in response;
}

function unwrapPollResponse(response: PollMutationResponse) {
  return isWrappedPoll(response) ? response.poll : response;
}

export function getOptionVotes(option: VoteCountSource) {
  if (typeof option.votesCount === "number") {
    return option.votesCount;
  }

  if (typeof option.voteCount === "number") {
    return option.voteCount;
  }

  if (typeof option.votes === "number") {
    return option.votes;
  }

  if (Array.isArray(option.votes)) {
    return option.votes.length;
  }

  if (typeof option._count?.votes === "number") {
    return option._count.votes;
  }

  return 0;
}

export function normalizePoll(poll: Poll): Poll {
  return {
    ...poll,
    options: poll.options?.map((option) => ({
      ...option,
      votesCount: getOptionVotes(option),
    })),
  };
}

function normalizePolls(polls: Poll[]) {
  return polls.map(normalizePoll);
}

export async function getPublicPolls() {
  const polls = await apiRequest<Poll[]>({ method: "GET", url: "/poll" });

  return normalizePolls(Array.isArray(polls) ? polls : []);
}

export async function getPoll(slug: string) {
  const response = await apiRequest<GetPollResponse>({
    method: "GET",
    url: `/poll/${slug}`,
  });

  return {
    ...response,
    poll: normalizePoll(response.poll),
  };
}

export async function createPoll(
  client: BackendClient,
  payload: CreatePollPayload,
) {
  const response = await client.post<CreatePollResponse>(
    "/poll/create",
    payload,
  );

  return {
    ...response,
    poll: normalizePoll(response.poll),
  };
}

export async function getMyPolls(client: BackendClient) {
  const response = await client.get<MyPollsResponse>("/poll/mine");

  return {
    ...response,
    polls: normalizePolls(Array.isArray(response.polls) ? response.polls : []),
  };
}

export async function votePoll(
  client: BackendClient,
  slug: string,
  optionId: string,
) {
  const response = await client.post<PollMutationResponse>(
    `/poll/${slug}/vote`,
    { optionId },
  );

  return normalizePoll(unwrapPollResponse(response));
}

export async function publishPoll(client: BackendClient, slug: string) {
  const response = await client.patch<PollMutationResponse>(
    `/poll/${slug}/publish`,
  );

  return normalizePoll(unwrapPollResponse(response));
}

export function deletePoll(client: BackendClient, slug: string) {
  return client.delete<{ success: boolean }>(`/poll/${slug}`);
}
