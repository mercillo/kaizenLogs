import { signOut } from "@/features/auth/actions";

export function SignOutButton() {
  return (
    <form action={signOut}>
      <button
        type="submit"
        className="h-12 w-full cursor-pointer rounded-lg border border-foreground/20 px-5 font-medium transition-colors hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-offset-2 sm:w-auto"
      >
        Sign out
      </button>
    </form>
  );
}
