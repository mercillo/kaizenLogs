import { pickForDate } from "@/features/entries/dates";

// Quote of the day, shown at the top of each day. Nothing is stored.
//
// Rules for adding a quote:
// - Two sentences at most, and only a handful per book.
// - Copy the wording exactly, and only from the book itself, the author's or
//   estate's own site, or two independent sources that agree word for word.
//   Note the sources in a comment. Popular quotes are often misworded or
//   credited to the wrong person.
// - `author` is who said it; `book` is where it's published, with `by` when
//   that's someone else (e.g. Bruce Lee quoted in his daughter's book).
// - Fill in `chapter` only from the book itself.

export type Quote = {
  text: string;
  author: string;
  book?: { title: string; by?: string; chapter?: string };
};

const ATOMIC_HABITS = { title: "Atomic Habits" };
const COURAGE = { title: "The Courage to Be Disliked" };
const BE_WATER = { title: "Be Water, My Friend", by: "Shannon Lee" };
const STRIKING_THOUGHTS = { title: "Striking Thoughts" };
const CHOP_WOOD = { title: "Chop Wood Carry Water" };
const KISHIMI_KOGA = "Ichiro Kishimi and Fumitake Koga";

// prettier-ignore
export const QUOTES: readonly Quote[] = [
  // Checked: jamesclear.com/atomic-habits-quotes (the author's own site).
  { author: "James Clear", book: ATOMIC_HABITS, text: "Every action you take is a vote for the type of person you wish to become." },
  { author: "James Clear", book: ATOMIC_HABITS, text: "Habits are the compound interest of self-improvement." },
  { author: "James Clear", book: ATOMIC_HABITS, text: "You do not rise to the level of your goals. You fall to the level of your systems." },
  { author: "James Clear", book: ATOMIC_HABITS, text: "Missing once is an accident. Missing twice is the start of a new habit." },
  { author: "James Clear", book: ATOMIC_HABITS, text: "Success is the product of daily habits—not once-in-a-lifetime transformations." },
  { author: "James Clear", book: ATOMIC_HABITS, text: "Be the designer of your world and not merely the consumer of it." },

  // Checked: shortform.com and graciousquotes.com agree word for word.
  { author: KISHIMI_KOGA, book: COURAGE, text: "The courage to be happy also includes the courage to be disliked. When you have gained that courage, your interpersonal relationships will all at once change into things of lightness." },
  { author: KISHIMI_KOGA, book: COURAGE, text: "Your unhappiness cannot be blamed on your past or your environment." },

  // Checked: brucelee.com (the Bruce Lee family's site) and artofmanliness.com
  // (an interview about Shannon Lee's book). From his 1971 "be water" lines.
  { author: "Bruce Lee", book: BE_WATER, text: "Empty your mind. Be formless, shapeless, like water." },
  // Checked: brucelee.com.
  { author: "Bruce Lee", book: BE_WATER, text: "You put water into a cup; it becomes the cup." },
  // Checked: artofmanliness.com, quoted by Shannon Lee from his writing.
  { author: "Bruce Lee", book: BE_WATER, text: "The usefulness of a cup is in its emptiness." },
  // Checked: USA Today's review of the book (7 Oct 2020) quotes it as her own words.
  { author: "Shannon Lee", book: { title: "Be Water, My Friend" }, text: "To be like water is to adapt in response to your environment." },
  // Checked: a reader's highlight from the book on Goodreads; the same line
  // (with a semicolon) on IMDb and BrainyQuote.
  { author: "Bruce Lee", book: STRIKING_THOUGHTS, text: "A goal is not always meant to be reached. It often serves simply as something to aim at." },

  // Checked: Goodreads and bengreenfieldlife.com.
  { author: "Joshua Medcalf", book: CHOP_WOOD, text: "Everyone wants to be great, until it's time to do what greatness requires." },
  // The traditional Zen saying the book is named after (public domain).
  { author: "Zen saying", text: "Before enlightenment, chop wood, carry water. After enlightenment, chop wood, carry water." },
];

// Steps 4 places a day, so neighbouring days usually land on different
// books. Must share no factor with the list's length (a test checks).
export const STEP = 4;

export function quoteForDate(isoDate: string): Quote {
  return pickForDate(isoDate, QUOTES, STEP);
}
