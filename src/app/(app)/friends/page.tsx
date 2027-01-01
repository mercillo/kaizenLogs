import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { AddFriendForm } from "@/features/friends/components/add-friend-form";
import { ConnectionRow } from "@/features/friends/components/connection-row";
import { FriendFeedList } from "@/features/friends/components/friend-feed";
import { FEED_MAX_WEEKS, feedStart, parseWeeks } from "@/features/friends/feed";
import {
  type Connection,
  getFriendFeed,
  getFriendsOverview,
  getFriendStreaks,
} from "@/features/friends/queries";
import { ProfileForm } from "@/features/profiles/components/profile-form";
import { getMyProfile } from "@/features/profiles/queries";
import { todayIn } from "@/features/entries/dates";
import { getMySettings } from "@/features/settings/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Friends" };

export default function FriendsPage({ searchParams }: PageProps<"/friends">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <PageHeader
        title="Friends"
        description="See how your friends are feeling, and cheer each other on."
      />
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        {searchParams.then(({ weeks }) => (
          <Friends weeks={parseWeeks(weeks)} />
        ))}
      </Suspense>
    </main>
  );
}

async function Friends({ weeks }: { weeks: number }) {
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
        <p className="text-sm text-muted">
          Friends add you by your exact username. Nobody can search for you or
          see a list of users. Friends only ever see your name and the moods you
          choose to share, never your journal.
        </p>
        <ProfileForm submitLabel="Save and continue" />
      </Card>
    );
  }

  const supabase = await createClient();
  const [{ friends, received, sent }, streaks, settings] = await Promise.all([
    getFriendsOverview(supabase, profile.userId),
    getFriendStreaks(supabase),
    getMySettings(),
  ]);
  const today = todayIn(settings?.timeZone ?? "UTC");
  const feed = await getFriendFeed(
    supabase,
    friends.map((f) => f.person),
    feedStart(today, weeks),
  );
  const olderHref =
    feed.hasOlder && weeks < FEED_MAX_WEEKS
      ? `/friends?weeks=${weeks + 1}`
      : null;

  return (
    <>
      <p className="text-sm text-muted">
        You&apos;re{" "}
        <strong className="text-foreground">@{profile.username}</strong>.
        Friends add you by typing it exactly. Change it in{" "}
        <Link href="/settings" className="underline underline-offset-4">
          Settings
        </Link>
        .
      </p>

      {friends.length > 0 && (
        <Card aria-labelledby="friend-feed">
          <CardHeader>
            <h2 id="friend-feed" className="text-lg font-semibold">
              How your friends are feeling
            </h2>
          </CardHeader>
          <FriendFeedList
            feed={feed}
            streaks={streaks}
            today={today}
            olderHref={olderHref}
          />
        </Card>
      )}

      {received.length > 0 && (
        <PeopleCard
          id="friend-requests"
          title={`Friend requests (${received.length})`}
          note="They'll only see your name, username and the moods you share. Declining is silent."
          people={received}
          kind="received"
        />
      )}

      <Card aria-labelledby="add-friend">
        <CardHeader>
          <h2 id="add-friend" className="text-lg font-semibold">
            Add a friend
          </h2>
        </CardHeader>
        <AddFriendForm />
      </Card>

      {sent.length > 0 && (
        <PeopleCard
          id="sent-requests"
          title="Waiting for them"
          people={sent}
          kind="sent"
        />
      )}

      <PeopleCard
        id="your-friends"
        title={friends.length > 0 ? `Friends (${friends.length})` : "Friends"}
        note={
          friends.length === 0
            ? "No friends yet. Send a request above, or share your username with someone so they can add you."
            : "Removing someone is silent: they're not told."
        }
        people={friends}
        kind="friend"
        streaks={streaks}
      />
    </>
  );
}

function PeopleCard({
  id,
  title,
  note,
  people,
  kind,
  streaks,
}: {
  id: string;
  title: string;
  note?: string;
  people: Connection[];
  kind: "friend" | "received" | "sent";
  streaks?: Map<string, number>;
}) {
  return (
    <Card aria-labelledby={id}>
      <CardHeader>
        <h2 id={id} className="text-lg font-semibold">
          {title}
        </h2>
      </CardHeader>
      {note && <p className="text-sm text-muted">{note}</p>}
      {people.length > 0 && (
        <ul className="divide-y divide-line">
          {people.map((connection) => (
            <ConnectionRow
              key={connection.id}
              connection={connection}
              kind={kind}
              streak={streaks?.get(connection.person.userId)}
            />
          ))}
        </ul>
      )}
    </Card>
  );
}
