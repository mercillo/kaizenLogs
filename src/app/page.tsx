import Link from "next/link";
import { buttonStyles } from "@/components/ui/button-styles";

// Public landing page. Signed-in visitors are sent to /today by the proxy.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-10 px-6 py-16">
      <header className="flex flex-col gap-4">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          KaizenLogs
        </h1>
        <p className="text-lg text-foreground/70">
          A small daily journal. A few quiet minutes a day to set your
          priorities, notice the good, and learn from the day. A little better
          every day.
        </p>
      </header>

      <ul className="flex flex-col gap-3 text-foreground/80">
        <li>
          Write a few short sections each day, and choose which ones you want.
        </li>
        <li>
          Set goals for the month, quarter and year, and keep your streak going.
        </li>
        <li>
          Add friends to share how you&apos;re feeling and cheer each other on.
          Your journal stays yours.
        </li>
      </ul>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Link
          href="/login"
          className={buttonStyles("primary", "w-full sm:w-auto")}
        >
          Sign in
        </Link>
        <Link
          href="/signup"
          className={buttonStyles("secondary", "w-full sm:w-auto")}
        >
          Create an account
        </Link>
      </div>

      <p className="text-sm text-foreground/60">
        Nothing you write is ever sold or used for ads.{" "}
        <Link href="/privacy" className="underline underline-offset-4">
          Privacy
        </Link>
      </p>
    </main>
  );
}
