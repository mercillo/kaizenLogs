"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { SaveStatus } from "@/features/entries/autosave/save-status";
import { useAutosave } from "@/features/entries/autosave/use-autosave";
import { saveMood } from "@/features/moods/actions";
import {
  CUSTOM,
  CUSTOM_LABEL_MAX,
  EMOJI_CHOICES,
  type Feeling,
  MOODS,
  cleanCustomLabel,
  isEmoji,
  sameFeeling,
} from "@/features/moods/moods";
import type { DayMood } from "@/features/moods/queries";

type Props = {
  date: string;
  initial: DayMood;
  // From Settings: ask before sharing each day, or always share.
  sharing: "ask" | "always";
};

const link =
  "cursor-pointer text-sm font-semibold text-accent underline-offset-4 hover:underline";
const chip =
  "flex min-h-16 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 text-xs font-medium transition-colors";
const chipOn = "border-accent bg-accent text-accent-ink";
const chipOff = "border-line bg-field hover:border-muted";

// "How are you feeling?" Tap a mood to save it; tap it again to clear it.
// "Other" opens a box for a word and an emoji. Then share it with friends
// or keep it to yourself, for this day only. Uses the same autosave as
// sections: one save at a time, newest wins.
export function MoodPicker({ date, initial, sharing }: Props) {
  const [value, setValue] = useState<DayMood>(initial);
  // "Share with friends?" is asked once per pick; a mood saved earlier has
  // already been answered.
  const [answered, setAnswered] = useState(initial.feeling !== null);
  const [editing, setEditing] = useState(false);
  const { status, change, retry } = useAutosave(initial, (next) =>
    saveMood(date, next),
  );
  const headingId = `mood-${useId()}`;
  const custom = value.feeling?.mood === CUSTOM ? value.feeling : null;

  function save(next: DayMood) {
    setValue(next);
    change(next, { now: true });
  }

  function pick(feeling: Feeling) {
    setEditing(false);
    if (sameFeeling(value.feeling, feeling)) {
      // Tapping the chosen mood again clears it; saving the same custom
      // feeling changes nothing.
      if (feeling.mood !== CUSTOM) save({ feeling: null, shared: false });
      return;
    }
    // Changing today's mood keeps today's choice; a first pick follows the
    // setting.
    const had = value.feeling !== null;
    const shared = had ? value.shared : sharing === "always";
    setAnswered(had || sharing === "always");
    save({ feeling, shared });
  }

  function share(shared: boolean) {
    setAnswered(true);
    save({ ...value, shared });
  }

  return (
    <Card aria-labelledby={headingId}>
      <CardHeader>
        <h2 id={headingId} className="text-lg font-semibold">
          How are you feeling?
        </h2>
        <SaveStatus status={status} onRetry={retry} />
      </CardHeader>

      <div
        role="group"
        aria-labelledby={headingId}
        className="grid grid-cols-4 gap-2 sm:grid-cols-5 xl:grid-cols-10"
      >
        {MOODS.map((mood) => {
          const isSelected = value.feeling?.mood === mood.id;
          return (
            <button
              key={mood.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => pick({ mood: mood.id })}
              className={`${chip} ${isSelected ? chipOn : chipOff}`}
            >
              <span aria-hidden="true" className="text-2xl leading-none">
                {mood.emoji}
              </span>
              {mood.label}
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={custom !== null}
          aria-expanded={editing}
          aria-label={
            custom
              ? `Your own: ${custom.label}. Change it`
              : "Other: your own feeling"
          }
          onClick={() => setEditing(!editing)}
          className={`${chip} ${custom ? chipOn : chipOff}`}
        >
          <span aria-hidden="true" className="text-2xl leading-none">
            {custom ? custom.emoji : "✏️"}
          </span>
          <span aria-hidden="true" className="max-w-full truncate px-1">
            {custom ? custom.label : "Other"}
          </span>
        </button>
      </div>

      {editing && (
        <CustomFeelingForm
          // A fresh form each time it opens, starting from today's feeling.
          key={custom ? `${custom.label}${custom.emoji}` : "new"}
          initial={custom}
          onSave={pick}
          onRemove={
            custom
              ? () => {
                  setEditing(false);
                  save({ feeling: null, shared: false });
                }
              : undefined
          }
          onCancel={() => setEditing(false)}
        />
      )}

      {value.feeling !== null &&
        (!answered && !value.shared ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-accent-soft px-3 py-2">
            <span className="text-sm">Share with friends?</span>
            <button type="button" className={link} onClick={() => share(true)}>
              Share
            </button>
            <button
              type="button"
              className={`${link} text-muted`}
              onClick={() => share(false)}
            >
              Not today
            </button>
          </div>
        ) : (
          <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
            {value.shared ? "Shared with friends" : "Only you can see this"}
            <button
              type="button"
              className={link}
              onClick={() => share(!value.shared)}
            >
              {value.shared ? "Unshare" : "Share with friends"}
            </button>
          </p>
        ))}

      {status.kind === "error" && (
        <p role="alert" className="text-sm text-danger">
          {status.message}
        </p>
      )}
    </Card>
  );
}

// Your own feeling: a short word, and an emoji from the row or typed.
function CustomFeelingForm({
  initial,
  onSave,
  onRemove,
  onCancel,
}: {
  initial: Extract<Feeling, { mood: "custom" }> | null;
  onSave: (feeling: Feeling) => void;
  onRemove?: () => void;
  onCancel: () => void;
}) {
  const id = useId();
  const [word, setWord] = useState(initial?.label ?? "");
  const [emoji, setEmoji] = useState<string>(initial?.emoji ?? "");
  const [typed, setTyped] = useState(
    initial && !EMOJI_CHOICES.includes(initial.emoji as never)
      ? initial.emoji
      : "",
  );
  const label = cleanCustomLabel(word);
  const chosen = typed !== "" ? typed : emoji;
  const emojiOk = isEmoji(chosen);
  const ready = label !== null && emojiOk;

  return (
    <form
      className="flex flex-col gap-4 rounded-xl border border-line bg-background p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) onSave({ mood: CUSTOM, label, emoji: chosen });
      }}
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-word`} className="text-sm font-semibold">
          How do you feel, in a word or two?
        </label>
        <input
          id={`${id}-word`}
          value={word}
          maxLength={CUSTOM_LABEL_MAX}
          placeholder="e.g. proud, homesick, hopeful"
          autoComplete="off"
          autoFocus
          onChange={(event) => setWord(event.target.value)}
          className="h-12 rounded-xl border border-line bg-field px-4 text-base"
        />
        <p className="text-xs text-muted">
          Friends see this word if you share today&apos;s mood.
        </p>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold">Pick an emoji</legend>
        <div className="grid max-w-md grid-cols-8 gap-1.5">
          {EMOJI_CHOICES.map((choice) => {
            const on = typed === "" && emoji === choice;
            return (
              <button
                key={choice}
                type="button"
                aria-pressed={on}
                aria-label={choice}
                onClick={() => {
                  setEmoji(choice);
                  setTyped("");
                }}
                className={`flex aspect-square cursor-pointer items-center justify-center rounded-lg border text-xl transition-colors ${
                  on ? chipOn : chipOff
                }`}
              >
                {choice}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor={`${id}-emoji`} className="text-sm text-muted">
            or type one:
          </label>
          <input
            id={`${id}-emoji`}
            value={typed}
            maxLength={16}
            autoComplete="off"
            aria-invalid={typed !== "" && !emojiOk ? true : undefined}
            aria-describedby={`${id}-emoji-hint`}
            onChange={(event) => setTyped(event.target.value.trim())}
            className="h-10 w-16 rounded-lg border border-line bg-field text-center text-xl aria-invalid:border-danger"
          />
          <span id={`${id}-emoji-hint`} className="text-xs text-danger">
            {typed !== "" && !emojiOk ? "Just one emoji." : ""}
          </span>
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={!ready}>
          Save feeling
        </Button>
        <button
          type="button"
          className={`${link} text-muted`}
          onClick={onCancel}
        >
          Cancel
        </button>
        {onRemove && (
          <button
            type="button"
            className={`${link} ml-auto text-danger`}
            onClick={onRemove}
          >
            Remove
          </button>
        )}
      </div>
    </form>
  );
}
