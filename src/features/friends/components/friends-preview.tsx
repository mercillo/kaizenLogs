import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/card";
import { describeFeeling, feelingWord } from "@/features/moods/moods";
import { feedDayLabel, feelsVerb, suggestCheckIn } from "../feed";
import type { FeedPost } from "../queries";
import { Streak } from "./streak";

// A peek at the friends feed on the day page: the latest few shared moods
// from today and yesterday. The full feed is on /friends.
export function FriendsPreview({
  id,
  hasFriends,
  posts,
  streaks,
  today,
}: {
  id: string;
  hasFriends: boolean;
  posts: FeedPost[];
  streaks: Map<string, number>;
  today: string;
}) {
  return (
    <Card aria-labelledby={id}>
      <CardHeader>
        <h2 id={id} className="text-lg font-semibold">
          Friends
        </h2>
        <Link
          href="/friends"
          className="text-sm text-muted underline-offset-4 hover:underline"
        >
          {hasFriends ? "See all" : "Add friends"}
        </Link>
      </CardHeader>
      {!hasFriends ? (
        <p className="text-sm text-muted">
          Add friends to see how they&apos;re feeling and cheer each other on.
        </p>
      ) : posts.length === 0 ? (
        <p className="text-sm text-muted">
          No moods shared today or yesterday.
        </p>
      ) : (
        <ul className="flex flex-col">
          {posts.map(({ person, date, feeling }) => {
            const info = describeFeeling(feeling);
            return (
              <li
                key={`${person.userId}:${date}`}
                className="flex items-start gap-3 border-t border-line py-3 first:border-t-0 first:pt-0"
              >
                <span className="text-2xl leading-none" aria-hidden="true">
                  {info.emoji}
                </span>
                <div className="min-w-0">
                  <p className="text-sm">
                    <span className="font-semibold">{person.displayName}</span>{" "}
                    {feelsVerb(date, today)} {feelingWord(feeling)}
                    <Streak days={streaks.get(person.userId)} />
                  </p>
                  <p className="text-sm text-muted">
                    {feedDayLabel(date, today)}
                  </p>
                  {suggestCheckIn(feeling, date, today) && (
                    <p className="mt-1 text-sm text-muted">
                      Maybe check in on them?
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
