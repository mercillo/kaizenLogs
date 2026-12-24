// The moods you can pick for a day. A fixed list, never free text, so
// nothing private can leak when a mood is shared (Phase 6).
//
// The ids must match the check in supabase/migrations/0003_moods.sql (a test
// checks). Adding one needs a migration too; never rename or remove one.
export const MOODS = [
  { id: "happy", label: "Happy", emoji: "😊" },
  { id: "calm", label: "Calm", emoji: "😌" },
  { id: "grateful", label: "Grateful", emoji: "🙏" },
  { id: "tired", label: "Tired", emoji: "😴" },
  { id: "stressed", label: "Stressed", emoji: "😣" },
  { id: "anxious", label: "Anxious", emoji: "😟" },
  { id: "sad", label: "Sad", emoji: "😢" },
  { id: "angry", label: "Angry", emoji: "😠" },
] as const;

export type MoodId = (typeof MOODS)[number]["id"];

export function isMood(value: unknown): value is MoodId {
  return MOODS.some((mood) => mood.id === value);
}
