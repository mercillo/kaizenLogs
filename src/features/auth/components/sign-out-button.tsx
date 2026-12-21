import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";

export function SignOutButton() {
  return (
    <form action={signOut}>
      <Button type="submit" variant="secondary" className="w-full sm:w-auto">
        Sign out
      </Button>
    </form>
  );
}
