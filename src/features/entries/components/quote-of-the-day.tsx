import { quoteForDate } from "@/features/entries/quotes/quotes";

// The day's quote, the same for everyone that day. Server-rendered; nothing
// is stored.
export function QuoteOfTheDay({ date }: { date: string }) {
  const { text, author, book } = quoteForDate(date);
  return (
    <figure className="flex flex-col gap-2 border-l-2 border-foreground/20 pl-4">
      <blockquote className="text-base italic text-foreground/85">
        <p>“{text}”</p>
      </blockquote>
      <figcaption className="text-sm text-foreground/60">
        — {author}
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
