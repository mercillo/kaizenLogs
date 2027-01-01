import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CONTACT_EMAIL, PRIVACY_UPDATED } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy" };

// The privacy policy, in plain words. Every sentence here must be true of
// the code: change the page (and PRIVACY_UPDATED) whenever what's stored,
// who can see it, or who it's shared with changes.
export default function PrivacyPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-4 py-6 sm:px-6 sm:py-10">
      <Link
        href="/"
        className="self-start text-sm underline underline-offset-4"
      >
        ← KaizenLogs
      </Link>
      <header className="flex flex-col gap-2">
        <h1 className="text-4xl leading-none font-bold tracking-tight sm:text-5xl">
          Privacy
        </h1>
        <p className="text-sm text-muted">Last updated {PRIVACY_UPDATED}</p>
        <p className="text-foreground/80">
          KaizenLogs is a personal journal. The short version: what you write is
          yours. Only you can see it in the app, friends see only what you
          choose to share, and we never sell your data or use it for ads.
        </p>
      </header>

      <Section title="What we store">
        <ul className="list-disc pl-5">
          <li>
            <strong>Your account:</strong> your email address. If you sign in
            with Google, Google also sends your name and profile picture link;
            we use the name only to suggest your display name and username, and
            don&apos;t use the picture. If you use a password, it&apos;s stored
            scrambled (hashed), never as text.
          </li>
          <li>
            <strong>Your journal:</strong> what you write in each section, your
            goals, and the mood you pick each day (from the list, or a short
            word and emoji of your own), with their dates.
          </li>
          <li>
            <strong>Your settings:</strong> your time zone, which sections you
            use, and your sharing choices.
          </li>
          <li>
            <strong>Your profile and friends:</strong> your username, display
            name, and who you&apos;re friends with or have sent a request to.
          </li>
          <li>
            <strong>Counters that stop abuse:</strong> how many saves and friend
            requests you&apos;ve made today, so no one can flood the app.
          </li>
        </ul>
        <p>
          We don&apos;t collect your location, contacts, or anything from your
          device.
        </p>
      </Section>

      <Section title="Who can see it">
        <ul className="list-disc pl-5">
          <li>
            <strong>You.</strong> Your journal (everything you write, and your
            goals) is visible only to you in the app. The database itself checks
            this on every request, not just the app&apos;s pages.
          </li>
          <li>
            <strong>Your friends</strong>, once you&apos;ve both accepted, see
            your display name, your username, the moods you choose to share
            (including the word and emoji, if it&apos;s one of your own), and
            your streak (how many days in a row you&apos;ve journaled or picked
            a mood, from 2 days up; you can turn this off in Settings). Never
            what you write, which days you wrote, or your unshared moods.
          </li>
          <li>
            <strong>
              Someone you&apos;ve sent a request to, or who sent you one,
            </strong>{" "}
            sees only your display name and username until you both accept.
            There&apos;s no search or list of users: anyone who types your exact
            username can send you a request, and that&apos;s the only way to
            find you.
          </li>
          <li>
            <strong>Us.</strong> Your journal is not encrypted by the app
            itself. It&apos;s stored on our database provider&apos;s encrypted
            disks and sent over encrypted connections, but whoever runs
            KaizenLogs can technically access the database. We never read, share
            or sell what you write, and the app has no screen for viewing anyone
            else&apos;s journal.
          </li>
        </ul>
      </Section>

      <Section title="Never sold, never used for ads">
        <p>
          We don&apos;t sell or rent your data, and we never use your journal or
          moods to target ads or anything else at you. There are no ad or
          analytics trackers, tracking pixels, or third-party scripts in the
          app.
        </p>
        <p>
          If KaizenLogs ever adds paid plans, sponsors or book links, sponsors
          and links will be the same for everyone, clearly labelled, and nothing
          about you will pick them.
        </p>
      </Section>

      <Section title="Services we use">
        <p>
          These companies run parts of KaizenLogs for us and handle data only to
          provide their service:
        </p>
        <ul className="list-disc pl-5">
          <li>
            <strong>Supabase</strong> stores the database and handles sign-in.
          </li>
          <li>
            <strong>Vercel</strong> hosts the app.
          </li>
          <li>
            <strong>Google</strong>: Gmail delivers our account emails
            (confirming your email address and resetting your password), so it
            sees your email address and those messages. Google also handles
            &ldquo;Sign in with Google&rdquo;, if you choose it.
          </li>
        </ul>
        <p>
          Like most websites, the hosting services keep short-lived technical
          logs of requests (such as IP address and browser type) to keep the
          service running and secure. Our own error logs record error codes
          only, never what you wrote.
        </p>
      </Section>

      <Section title="Cookies">
        <p>
          One kind: the cookie that keeps you signed in. It can&apos;t be read
          by scripts on the page. Your browser also remembers a few display
          choices, like which goal sections you&apos;ve collapsed; those stay on
          your device. No advertising or tracking cookies.
        </p>
      </Section>

      <Section title="Deleting your account">
        <p>
          Go to <strong>Settings → Delete account</strong>. It deletes your
          account and everything in it straight away: your journal, goals,
          moods, settings, profile and friendships (your friends simply stop
          seeing you). It can&apos;t be undone.
        </p>
        <p>
          Before some upgrades we may make a private copy of the database, in
          case something goes wrong. Those copies are deleted within 30 days, so
          anything you deleted is gone from them too by then.
        </p>
      </Section>

      <Section title="Your choices">
        <ul className="list-disc pl-5">
          <li>
            Share or unshare any day&apos;s mood, or choose to always share.
          </li>
          <li>Turn off showing your streak to friends.</li>
          <li>Remove a friend at any time; they aren&apos;t told.</li>
          <li>
            Change your display name any time, and your username once every 30
            days.
          </li>
          <li>
            Ask us for a copy of your data, or for anything on this page to be
            explained.
          </li>
        </ul>
      </Section>

      <Section title="Children">
        <p>KaizenLogs isn&apos;t meant for anyone under 13.</p>
      </Section>

      <Section title="Changes and contact">
        <p>
          If this page changes, the date at the top changes too. If a change
          affects who can see your data, we&apos;ll tell you in the app before
          it applies.
        </p>
        <p>
          {CONTACT_EMAIL ? (
            <>
              Questions or requests:{" "}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="underline underline-offset-4"
              >
                {CONTACT_EMAIL}
              </a>
              .
            </>
          ) : (
            <>
              A contact address for privacy questions is coming soon. Until
              then, you can delete your account yourself in Settings.
            </>
          )}
        </p>
      </Section>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 text-foreground/80">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}
