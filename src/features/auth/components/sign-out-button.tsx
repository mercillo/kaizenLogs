import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";

// A button by default; `plain` makes it look like the header's nav links.
export function SignOutButton({
  className = "w-full sm:w-auto",
  plain = false,
}: {
  className?: string;
  plain?: boolean;
}) {
  return (
    <form action={signOut}>
      {plain ? (
        <button
          type="submit"
          className={`cursor-pointer text-sm font-medium whitespace-nowrap text-foreground/70 underline-offset-4 hover:underline ${className}`.trim()}
        >
          Sign out
        </button>
      ) : (
        <Button type="submit" variant="secondary" className={className}>
          Sign out
        </Button>
      )}
    </form>
  );
}
