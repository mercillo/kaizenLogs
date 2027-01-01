// The moods you can pick for a day, plus your own ("custom"): a short word
// and an emoji you choose.
//
// The ids must match the check in supabase/migrations/0010_more_moods.sql,
// with 'custom' added (a test checks). Adding one needs a migration too;
// never rename or remove one.
export const MOODS = [
  { id: "happy", label: "Happy", emoji: "😊" },
  { id: "calm", label: "Calm", emoji: "😌" },
  { id: "grateful", label: "Grateful", emoji: "🙏" },
  { id: "tired", label: "Tired", emoji: "😴" },
  { id: "stressed", label: "Stressed", emoji: "😣" },
  { id: "anxious", label: "Anxious", emoji: "😟" },
  { id: "sad", label: "Sad", emoji: "😢" },
  { id: "angry", label: "Angry", emoji: "😠" },
  { id: "sick", label: "Sick", emoji: "🤒" },
] as const;

export type MoodId = (typeof MOODS)[number]["id"];

export function isMood(value: unknown): value is MoodId {
  return MOODS.some((mood) => mood.id === value);
}

export const CUSTOM = "custom";

// A day's feeling: one from the list, or your own. Friends see a custom
// word like any mood you share, so it's kept to one short line.
export type Feeling =
  { mood: MoodId } | { mood: typeof CUSTOM; label: string; emoji: string };

export const CUSTOM_LABEL_MAX = 24;

// Emoji offered for a custom feeling (any other emoji can be typed too).
export const EMOJI_CHOICES = [
  "🥳", "😎", "🤩", "💪", "🥰", "😤", "😬", "🥺",
  "🤯", "😵‍💫", "🫠", "🤔", "😶", "🥱", "🌧️", "🔥",
] as const; // prettier-ignore

// The word for a custom feeling, cleaned up (trimmed, spaces collapsed), or
// null if it isn't one: 1-24 characters, one line, with at least a letter.
// Matches daily_moods_custom_label_check.
export function cleanCustomLabel(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const label = raw.replace(/\s+/g, " ").trim();
  if (label.length === 0 || [...label].length > CUSTOM_LABEL_MAX) return null;
  if (/\p{Cc}/u.test(label) || !/\p{L}/u.test(label)) return null;
  return label;
}

// One emoji, including skin tones, flags and joined ones like 👨‍👩‍👧. No
// letters, digits or spaces. Stricter than daily_moods_custom_emoji_check.
export function isEmoji(raw: unknown): raw is string {
  if (typeof raw !== "string" || raw.length === 0) return false;
  if ([...raw].length > 10 || /[\p{L}\p{N}\s]/u.test(raw)) return false;
  const segments = [...new Intl.Segmenter().segment(raw)];
  return (
    segments.length === 1 &&
    /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator})/u.test(raw)
  );
}

// A feeling from the browser or the database, checked; null if it isn't one.
export function toFeeling(
  mood: unknown,
  label?: unknown,
  emoji?: unknown,
): Feeling | null {
  if (isMood(mood)) return { mood };
  if (mood !== CUSTOM) return null;
  const word = cleanCustomLabel(label);
  return word !== null && isEmoji(emoji)
    ? { mood: CUSTOM, label: word, emoji }
    : null;
}

// What to show: the emoji and the word ("Happy", or your own word).
export function describeFeeling(feeling: Feeling): {
  emoji: string;
  label: string;
} {
  if (feeling.mood === CUSTOM) {
    return { emoji: feeling.emoji, label: feeling.label };
  }
  const { emoji, label } = MOODS.find((m) => m.id === feeling.mood)!;
  return { emoji, label };
}

// For a sentence: "feels happy", "feels homesick". A listed mood is
// lowercased; your own word is shown as you typed it.
export function feelingWord(feeling: Feeling): string {
  const { label } = describeFeeling(feeling);
  return feeling.mood === CUSTOM ? label : label.toLowerCase();
}

// Database columns for a feeling.
export function feelingColumns(feeling: Feeling): {
  mood: string;
  custom_label: string | null;
  custom_emoji: string | null;
} {
  return feeling.mood === CUSTOM
    ? { mood: CUSTOM, custom_label: feeling.label, custom_emoji: feeling.emoji }
    : { mood: feeling.mood, custom_label: null, custom_emoji: null };
}

export function sameFeeling(a: Feeling | null, b: Feeling | null): boolean {
  if (a === null || b === null) return a === b;
  return (
    JSON.stringify(feelingColumns(a)) === JSON.stringify(feelingColumns(b))
  );
}
