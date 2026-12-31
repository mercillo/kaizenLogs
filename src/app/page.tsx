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
          A small daily journal for gratitude and reflection. A few quiet
          minutes each morning and evening, a little better every day.
        </p>
      </header>

      <ul className="flex flex-col gap-3 text-foreground/80">
        <li>
          Set the day&apos;s priorities and note what you&apos;re grateful for.
        </li>
        <li>Look back on highlights and lessons each evening.</li>
        <li>Made for your phone, and private to you.</li>
      </ul>

      <Link
        href="/login"
        className={buttonStyles("primary", "w-full sm:w-auto sm:self-start")}
      >
        Sign in
      </Link>

      <p className="text-sm text-foreground/60">
        Only you can see your journal, and nothing is ever sold.{" "}
        <Link href="/privacy" className="underline underline-offset-4">
          Privacy
        </Link>
      </p>
    </main>
  );
}
