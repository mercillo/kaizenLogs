import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { ProfileForm } from "@/features/profiles/components/profile-form";
import { getMyProfile } from "@/features/profiles/queries";

export const metadata: Metadata = { title: "Friends" };

export default function FriendsPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        Friends
      </h1>
      <Suspense fallback={<p className="text-foreground/70">Loading…</p>}>
        <Friends />
      </Suspense>
    </main>
  );
}

async function Friends() {
  const profile = await getMyProfile();

  // First visit: pick a username before anything else.
  if (!profile) {
    return (
      <Card aria-labelledby="pick-username">
        <CardHeader>
          <h2 id="pick-username" className="text-lg font-semibold">
            Pick a username
          </h2>
        </CardHeader>
        <p className="text-sm text-foreground/70">
          Friends add you by your exact username. Nobody can search for you or
          see a list of users. Friends only ever see your name and the moods you
          choose to share, never your journal.
        </p>
        <ProfileForm submitLabel="Save and continue" />
      </Card>
    );
  }

  return (
    <Card aria-labelledby="your-profile">
      <CardHeader>
        <h2 id="your-profile" className="text-lg font-semibold">
          {profile.displayName}{" "}
          <span className="font-normal text-foreground/60">
            @{profile.username}
          </span>
        </h2>
      </CardHeader>
      <p className="text-sm text-foreground/70">
        Friends add you by typing <strong>@{profile.username}</strong>. Adding
        friends comes next. Change your name or username in{" "}
        <Link href="/settings" className="underline underline-offset-4">
          Settings
        </Link>
        .
      </p>
    </Card>
  );
}
