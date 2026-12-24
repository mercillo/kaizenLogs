import { pickForDate } from "@/features/entries/dates";
import type { Prompt } from "./prompts";

// Steps 13 places a day, so neighbouring days land on different books. Must
// share no factor with the list's length (a test checks).
export const STEP = 13;

// The day's prompt: the same for everyone on that date.
export function promptForDate(isoDate: string, prompts: readonly Prompt[]) {
  return pickForDate(isoDate, prompts, STEP);
}

// Another prompt at random, never the one showing now.
export function differentPrompt(
  currentId: string | null,
  prompts: readonly Prompt[],
  random: () => number = Math.random,
) {
  const others = prompts.filter((prompt) => prompt.id !== currentId);
  return others[Math.floor(random() * others.length)];
}
