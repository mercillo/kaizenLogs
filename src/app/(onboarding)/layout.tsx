import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { Logo } from "@/features/navigation/logo";

// The welcome screen: signed in, but no journal yet, so no main nav.
export default function OnboardingLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-2 sm:px-6 lg:px-12">
          <Logo href="/welcome" />
          <SignOutButton plain className="py-2" />
        </div>
      </header>
      {children}
    </>
  );
}
