import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";

export function SignOutButton({
  className = "w-full sm:w-auto",
}: {
  className?: string;
}) {
  return (
    <form action={signOut}>
      <Button type="submit" variant="secondary" className={className}>
        Sign out
      </Button>
    </form>
  );
}
