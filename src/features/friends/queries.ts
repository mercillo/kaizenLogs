import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Feeling } from "@/features/moods/moods";
import { MOOD_COLUMNS, feelingFromRow } from "@/features/moods/queries";

export type Person = { userId: string; username: string; displayName: string };
export type Connection = { id: string; person: Person; since: string };
export type FriendsOverview = {
  friends: Connection[];
  received: Connection[]; // requests waiting for you
  sent: Connection[]; // requests waiting for them
};

type Row = {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: "pending" | "accepted";
  created_at: string;
  accepted_at: string | null;
};

// Your friends and requests, each with the other person's name. RLS returns
// only rows you're in, and only profiles of people you're connected to.
export async function getFriendsOverview(
  supabase: SupabaseClient,
  me: string,
): Promise<FriendsOverview> {
  const { data: rows, error } = await supabase
    .from("connections")
    .select("id, requester_id, addressee_id, status, created_at, accepted_at")
    .returns<Row[]>();
  if (error) throw error;

  const otherId = (row: Row) =>
    row.requester_id === me ? row.addressee_id : row.requester_id;
  const ids = [...new Set(rows.map(otherId))];
  const people = new Map<string, Person>();
  if (ids.length > 0) {
    const { data, error: profileError } = await supabase
      .from("profiles")
      .select("user_id, username, display_name")
      .in("user_id", ids)
      .returns<{ user_id: string; username: string; display_name: string }[]>();
    if (profileError) throw profileError;
    for (const p of data) {
      people.set(p.user_id, {
        userId: p.user_id,
        username: p.username,
        displayName: p.display_name,
      });
    }
  }

  const overview: FriendsOverview = { friends: [], received: [], sent: [] };
  for (const row of rows) {
    const person = people.get(otherId(row));
    if (!person) continue; // e.g. an account mid-deletion
    const connection = {
      id: row.id,
      person,
      since: row.accepted_at ?? row.created_at,
    };
    if (row.status === "accepted") overview.friends.push(connection);
    else if (row.addressee_id === me) overview.received.push(connection);
    else overview.sent.push(connection);
  }
  const byName = (a: Connection, b: Connection) =>
    a.person.displayName.localeCompare(b.person.displayName);
  overview.friends.sort(byName);
  overview.received.sort((a, b) => b.since.localeCompare(a.since));
  overview.sent.sort((a, b) => b.since.localeCompare(a.since));
  return overview;
}

export type FeedPost = { person: Person; date: string; feeling: Feeling };
export type FriendFeed = { posts: FeedPost[]; hasOlder: boolean };

// Moods your friends shared from `from` on, newest change first: one post
// per friend per day, and changing a mood moves its post back to the top
// (updated_at changes). Filters by friend and `shared` itself; RLS (0008)
// would hide the rest anyway, but is the safety net, not the filter.
export async function getFriendFeed(
  supabase: SupabaseClient,
  friends: Person[],
  from: string,
): Promise<FriendFeed> {
  if (friends.length === 0) return { posts: [], hasOlder: false };
  const byId = new Map(friends.map((p) => [p.userId, p]));
  const ids = [...byId.keys()];

  const [recent, older] = await Promise.all([
    supabase
      .from("daily_moods")
      .select(`user_id, mood_date, ${MOOD_COLUMNS}`)
      .in("user_id", ids)
      .eq("shared", true)
      .gte("mood_date", from)
      .order("updated_at", { ascending: false })
      .limit(500)
      .returns<
        {
          user_id: string;
          mood_date: string;
          mood: string;
          custom_label: string | null;
          custom_emoji: string | null;
        }[]
      >(),
    // Only to know whether "Show older" would find anything.
    supabase
      .from("daily_moods")
      .select("mood_date")
      .in("user_id", ids)
      .eq("shared", true)
      .lt("mood_date", from)
      .limit(1),
  ]);
  if (recent.error) throw recent.error;
  if (older.error) throw older.error;

  const posts: FeedPost[] = [];
  for (const row of recent.data) {
    const person = byId.get(row.user_id);
    const feeling = feelingFromRow(row);
    if (person && feeling) {
      posts.push({ person, date: row.mood_date, feeling });
    }
  }
  return { posts, hasOlder: older.data.length > 0 };
}

// Friends' current streaks (2 days or more, only friends who share them),
// by user id. friend_streaks() returns nothing else.
export async function getFriendStreaks(
  supabase: SupabaseClient,
): Promise<Map<string, number>> {
  const { data, error } = await supabase.rpc("friend_streaks");
  if (error) throw error;
  const rows = (data ?? []) as { user_id: string; streak: number }[];
  return new Map(rows.map((row) => [row.user_id, row.streak]));
}
