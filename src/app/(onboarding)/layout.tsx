import { SignOutButton } from "@/features/auth/components/sign-out-button";

// The welcome screen: signed in, but no journal yet, so no main nav.
export default function OnboardingLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="border-b border-foreground/10">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <span className="font-semibold tracking-tight">KaizenLogs</span>
          <SignOutButton plain className="py-2" />
        </div>
      </header>
      {children}
    </>
  );
}
