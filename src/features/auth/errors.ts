// Turns Supabase Auth error codes into messages people can act on.
// Sign-in failures never say whether an email has an account.
const messages: Record<string, string> = {
  invalid_credentials: "Invalid email or password.",
  email_not_confirmed:
    "Please confirm your email first. Check your inbox for the link.",
  over_email_send_rate_limit:
    "Too many emails sent. Please wait a few minutes and try again.",
  over_request_rate_limit:
    "Too many attempts. Please wait a few minutes and try again.",
  weak_password: "Choose a stronger password.",
  signup_disabled: "Sign-up is turned off right now.",
  same_password: "Choose a password different from your current one.",
};

export const GENERIC_AUTH_ERROR = "Something went wrong. Please try again.";

export function authErrorMessage(code: string | undefined): string {
  return (code && messages[code]) || GENERIC_AUTH_ERROR;
}
