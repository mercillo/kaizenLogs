// Reflection prompts, one a day (see pick.ts). Written for KaizenLogs.
// The book-based ones put a book's idea into our own words; they never quote
// the book, and `source` credits where the idea comes from.
//
// Rules:
// - Never change or reuse an `id`: saved answers point at it.
// - Fixing a typo in `text` is fine: saved answers keep the text they were
//   written to.
// - To drop a prompt, delete the line; its id is then retired for good.
// - Keep prompts answerable in a few sentences, and don't assume someone's
//   situation (pets, kids, a job).

export type PromptSource = { title: string; author: string };

export type Prompt = {
  id: string;
  text: string;
  source?: PromptSource;
};

const ATOMIC_HABITS: PromptSource = {
  title: "Atomic Habits",
  author: "James Clear",
};
const COURAGE_TO_BE_DISLIKED: PromptSource = {
  title: "The Courage to Be Disliked",
  author: "Ichiro Kishimi and Fumitake Koga",
};
const CHOP_WOOD: PromptSource = {
  title: "Chop Wood Carry Water",
  author: "Joshua Medcalf",
};

// One prompt per line is easier to read and review than Prettier's layout.
// prettier-ignore
export const PROMPTS: readonly Prompt[] = [
  // Atomic Habits: identity, 1% better, systems over goals, surroundings.
  { id: "ah-01", source: ATOMIC_HABITS, text: "Who do you want to become? What did you do today that this person would do?" },
  { id: "ah-02", source: ATOMIC_HABITS, text: "What's one thing you could do 1% better tomorrow?" },
  { id: "ah-03", source: ATOMIC_HABITS, text: "What in your surroundings made a good choice easier today, or harder?" },
  { id: "ah-04", source: ATOMIC_HABITS, text: "Which small habit of yours quietly makes your days better?" },
  { id: "ah-05", source: ATOMIC_HABITS, text: "Which habit would you like to drop? What does it give you that you'd need to find another way?" },
  { id: "ah-06", source: ATOMIC_HABITS, text: "Forget the finish line for a moment: what daily routine would you be proud to keep, whatever the result?" },
  { id: "ah-07", source: ATOMIC_HABITS, text: "What's a habit you could make so small it would be hard to skip?" },
  { id: "ah-08", source: ATOMIC_HABITS, text: "What did you do on autopilot today? Was it helping you?" },
  { id: "ah-09", source: ATOMIC_HABITS, text: "What new habit could you attach to something you already do every day?" },
  { id: "ah-10", source: ATOMIC_HABITS, text: "When did you last keep a promise to yourself? How did it feel?" },
  { id: "ah-11", source: ATOMIC_HABITS, text: "What would make the thing you keep putting off a little more enjoyable?" },
  { id: "ah-12", source: ATOMIC_HABITS, text: "Which small choice from today might matter most a year from now?" },
  { id: "ah-13", source: ATOMIC_HABITS, text: "If you've missed a habit lately, what would help you get back to it tomorrow?" },
  { id: "ah-14", source: ATOMIC_HABITS, text: "Who around you makes good habits feel normal?" },

  // The Courage to Be Disliked: whose task is it, approval, contribution, now.
  { id: "cd-01", source: COURAGE_TO_BE_DISLIKED, text: "Are you worrying about something that's really someone else's decision?" },
  { id: "cd-02", source: COURAGE_TO_BE_DISLIKED, text: "Did you do anything today mainly to be liked? What would you have done instead?" },
  { id: "cd-03", source: COURAGE_TO_BE_DISLIKED, text: "How did you make someone's day a little better, even in a small way?" },
  { id: "cd-04", source: COURAGE_TO_BE_DISLIKED, text: "What would you do tomorrow if you weren't worried about what people think?" },
  { id: "cd-05", source: COURAGE_TO_BE_DISLIKED, text: "Is there a story about your past that you use as a reason not to change?" },
  { id: "cd-06", source: COURAGE_TO_BE_DISLIKED, text: "Where did you compare yourself to someone today? How do you compare to who you were a year ago?" },
  { id: "cd-07", source: COURAGE_TO_BE_DISLIKED, text: "Which relationship would feel lighter if you stopped trying to control how the other person reacts?" },
  { id: "cd-08", source: COURAGE_TO_BE_DISLIKED, text: "Is there something you're waiting for before you let yourself be happy?" },
  { id: "cd-09", source: COURAGE_TO_BE_DISLIKED, text: "When did you feel useful to someone today?" },
  { id: "cd-10", source: COURAGE_TO_BE_DISLIKED, text: "What would it mean to treat today as complete in itself, not just a step toward something else?" },
  { id: "cd-11", source: COURAGE_TO_BE_DISLIKED, text: "Is there a choice you've been avoiding because someone might be disappointed?" },
  { id: "cd-12", source: COURAGE_TO_BE_DISLIKED, text: "What do you value in yourself that no one has ever praised?" },
  { id: "cd-13", source: COURAGE_TO_BE_DISLIKED, text: "Is there someone you see as a rival? What changes if you see them as being on your side?" },

  // Chop Wood Carry Water: love the process, small work done well, control.
  { id: "cw-01", source: CHOP_WOOD, text: "What small, unglamorous task did you do well today?" },
  { id: "cw-02", source: CHOP_WOOD, text: "What part of today was in your control, and how did you handle it?" },
  { id: "cw-03", source: CHOP_WOOD, text: "Did you enjoy the work today, or only the thought of being done?" },
  { id: "cw-04", source: CHOP_WOOD, text: "What skill are you building slowly that nobody sees yet?" },
  { id: "cw-05", source: CHOP_WOOD, text: "What did you do today simply because it was the right thing to do?" },
  { id: "cw-06", source: CHOP_WOOD, text: "Where did you rush today? What would doing it with full attention have looked like?" },
  { id: "cw-07", source: CHOP_WOOD, text: "What recent setback taught you something you couldn't have learned another way?" },
  { id: "cw-08", source: CHOP_WOOD, text: "Given how you feel today, what does doing your best honestly look like?" },
  { id: "cw-09", source: CHOP_WOOD, text: "Who have you learned from just by watching how they work?" },
  { id: "cw-10", source: CHOP_WOOD, text: "Which result are you chasing that you can't control? What effort can you control instead?" },
  { id: "cw-11", source: CHOP_WOOD, text: "What's a boring part of your day you could learn to enjoy?" },
  { id: "cw-12", source: CHOP_WOOD, text: "If no one ever saw or rewarded it, which of today's efforts would you still be proud of?" },
  { id: "cw-13", source: CHOP_WOOD, text: "What would it look like to treat today's mistake as practice?" },

  // General: gratitude, memories, curiosity, everyday life.
  { id: "g-01", text: "Name a childhood memory you really enjoyed." },
  { id: "g-02", text: "What made you smile today?" },
  { id: "g-03", text: "Who are you grateful to have in your life? Have you told them lately?" },
  { id: "g-04", text: "What's something you're curious about right now?" },
  { id: "g-05", text: "Describe a place where you feel completely at ease." },
  { id: "g-06", text: "What small comfort are you grateful for today?" },
  { id: "g-07", text: "What did you learn about yourself this week?" },
  { id: "g-08", text: "Which moment from today would you like to remember a year from now?" },
  { id: "g-09", text: "What advice would you give your younger self?" },
  { id: "g-10", text: "When did you last lose track of time doing something? What were you doing?" },
  { id: "g-11", text: "What used to worry you that doesn't bother you anymore?" },
  { id: "g-12", text: "Who made a difference in your life without knowing it?" },
  { id: "g-13", text: "What's a simple pleasure you'd like more of?" },
  { id: "g-14", text: "What are you looking forward to?" },
  { id: "g-15", text: "What would a perfect ordinary day look like for you?" },
  { id: "g-16", text: "What's something kind someone did for you that you still remember?" },
  { id: "g-17", text: "Which of your strengths did you use today?" },
  { id: "g-18", text: "What drains your energy, and what gives it back?" },
  { id: "g-19", text: "What question do you wish people asked you more often? How would you answer it?" },
  { id: "g-20", text: "What's something you've changed your mind about?" },
];
