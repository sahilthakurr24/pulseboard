export type PollOption = {
  id: string;
  text: string;
  votesCount?: number;
  voteCount?: number;
  votes?: number | unknown[];
  _count?: {
    votes?: number;
  };
};

export type CreatePollResponse = {
  success: boolean;
  message: string;
  poll: Poll;
};

export type GetPollResponse = {
  success: boolean;
  poll: Poll;
};

export type PollResponse = {
  success?: boolean;
  message?: string;
  poll: Poll;
};

export type Poll = {
  id: string;
  slug: string;
  title: string;
  description?: string | null;
  allowAnonymous?: boolean;
  expirationHours?: number | null;
  isPublished?: boolean;
  isClosed?: boolean;
  createdAt?: string;
  updatedAt?: string;
  options?: PollOption[];
};

export type MyPollsResponse = {
  success: string;
  polls: Poll[];
};

export type CreatePollPayload = {
  title: string;
  description: string;
  allowAnonymous: boolean;
  expirationHours: number;
  options: Array<{ text: string }>;
};

export type VoteUpdatedPayload = {
  pollSlug?: string;
  slug?: string;
  pollId?: string;
  id?: string;
  optionId?: string;
  options: Array<{
    id: string;
    votesCount?: number;
    voteCount?: number;
    votes?: number | unknown[];
    _count?: {
      votes?: number;
    };
  }>;
};
