import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { type LookBackDay, LookingBack } from "./looking-back";

// next/link needs the app's router; a plain <a> is enough to check output.
vi.mock("next/link", () => ({
  default: ({ href, ...props }: { href: string }) => (
    <a href={href} {...props} />
  ),
}));

const render = (days: LookBackDay[]) =>
  renderToStaticMarkup(<LookingBack days={days} />);

describe("LookingBack", () => {
  test("shows priorities with their ticks and highlights, linked to the day", () => {
    const html = render([
      {
        label: "1 week ago",
        date: "2027-06-08",
        priority: {
          items: [
            { text: "Ship the calendar", done: true },
            { text: "Call mum", done: false },
          ],
        },
        highlights: { items: ["Long walk"] },
      },
    ]);
    expect(html).toContain('href="/day/2027-06-08"');
    expect(html).toContain("1 week ago");
    expect(html).toContain("Done: </span>Ship the calendar");
    expect(html).toContain("Not done: </span>Call mum");
    expect(html).toContain("Long walk");
  });

  test("leaves out days with nothing to show, and empty rows", () => {
    const html = render([
      { label: "1 week ago", date: "2027-06-08" },
      {
        label: "1 month ago",
        date: "2027-05-15",
        priority: { items: [{ text: "", done: true }] },
        highlights: { items: ["", "Met Sam"] },
      },
    ]);
    expect(html).not.toContain("1 week ago");
    expect(html).toContain("1 month ago");
    expect(html).not.toContain("Priorities of the day");
    expect(html).toContain("Met Sam");
  });

  test("explains itself when there's nothing to look back on yet", () => {
    const html = render([{ label: "1 week ago", date: "2027-06-08" }]);
    expect(html).toContain("Looking back");
    expect(html).toContain("in a week");
    expect(html).not.toContain("<li");
  });
});
