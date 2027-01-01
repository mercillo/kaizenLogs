import { quoteForDate } from "@/features/entries/quotes/quotes";

// The day's quote, the same for everyone that day. Server-rendered; nothing
// is stored.
export function QuoteOfTheDay({ date }: { date: string }) {
  const { text, author, book } = quoteForDate(date);
  return (
    <figure className="flex flex-col gap-3 rounded-2xl bg-card p-5 sm:p-6">
      <blockquote className="font-display text-lg leading-snug font-medium tracking-tight sm:text-xl">
        <p>“{text}”</p>
      </blockquote>
      <figcaption className="text-sm text-muted">
        {author}
        {book && (
          <>
            , {book.by ? "in " : ""}
            <cite>{book.title}</cite>
            {book.by && ` by ${book.by}`}
            {book.chapter && `, ${book.chapter}`}
          </>
        )}
      </figcaption>
    </figure>
  );
}
