import Link from "next/link";
import { describeFeeling, feelingWord } from "@/features/moods/moods";
import { feedDayLabel, feelsVerb, suggestCheckIn } from "../feed";
import type { FriendFeed } from "../queries";
import { Streak } from "./streak";

// "How your friends are feeling": shared moods, newest change first.
export function FriendFeedList({
  feed,
  streaks,
  today,
  olderHref,
}: {
  feed: FriendFeed;
  streaks: Map<string, number>;
  today: string;
  olderHref: string | null;
}) {
  if (feed.posts.length === 0 && !feed.hasOlder) {
    return (
      <p className="text-sm text-muted">
        No moods shared yet. When a friend shares how they&apos;re feeling, it
        shows up here.
      </p>
    );
  }

  return (
    <>
      {feed.posts.length === 0 ? (
        <p className="text-sm text-muted">Nothing shared this week.</p>
      ) : (
        <ul className="divide-y divide-line">
          {feed.posts.map(({ person, date, feeling }) => {
            const info = describeFeeling(feeling);
            return (
              <li
                key={`${person.userId}:${date}`}
                className="flex items-start gap-3 py-3"
              >
                <span className="text-2xl leading-none" aria-hidden="true">
                  {info.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <p>
                    <span className="font-medium">{person.displayName}</span>{" "}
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
      {olderHref && (
        <Link
          href={olderHref}
          scroll={false}
          className="self-start text-sm font-semibold text-accent underline-offset-4 hover:underline"
        >
          Show older
        </Link>
      )}
    </>
  );
}
