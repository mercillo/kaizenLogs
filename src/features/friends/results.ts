// What send_friend_request (migration 0007) answers, and what we tell you.
// A test checks this list matches the SQL.
export const SEND_RESULTS = {
  sent: {
    ok: true,
    message: "Request sent. They'll see it on their Friends page.",
  },
  accepted: {
    ok: true,
    message: "They'd already asked you, so you're now friends.",
  },
  already_sent: { ok: false, message: "You've already sent them a request." },
  already_friends: { ok: false, message: "You're already friends." },
  not_found: {
    ok: false,
    message: "No one has that username. Check the spelling.",
  },
  self: { ok: false, message: "That's your own username." },
  no_profile: { ok: false, message: "Pick your own username first." },
  limit_day: {
    ok: false,
    message: "That's a lot of requests for one day. Try again tomorrow.",
  },
  limit_pending: {
    ok: false,
    message: "You have 50 requests waiting. Cancel some before sending more.",
  },
} as const satisfies Record<string, { ok: boolean; message: string }>;

export type SendResult = keyof typeof SEND_RESULTS;

export function isSendResult(value: unknown): value is SendResult {
  return typeof value === "string" && Object.hasOwn(SEND_RESULTS, value);
}
