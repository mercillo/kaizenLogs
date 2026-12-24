// The timing rules for autosave, kept free of React so they can be tested
// with fake timers. `use-autosave.ts` connects this to a component.
//
// - Changes wait `delayMs` after the last one, then save (no request per keystroke).
// - `flush()` saves right away (leaving a field, hiding the tab, ticking a box).
// - One save at a time: a change made while saving is sent after it finishes,
//   so an older request can never overwrite a newer one.
// - Data equal to what was last saved isn't sent again.

export type SaveResult = { ok: true } | { ok: false; error: string };

export type AutosaveStatus =
  | { kind: "idle" } // nothing changed yet
  | { kind: "pending" } // changed, waiting for typing to stop
  | { kind: "saving" }
  | { kind: "saved" }
  | { kind: "error"; message: string };

type Options<T> = {
  initial: T;
  save: (data: T) => Promise<SaveResult>;
  delayMs: number;
  onStatus: (status: AutosaveStatus) => void;
};

export const OFFLINE_MESSAGE =
  "Couldn't reach the server. Check your connection.";

export function createAutosaver<T>({
  initial,
  save,
  delayMs,
  onStatus,
}: Options<T>) {
  let lastSavedJson = JSON.stringify(initial);
  let pending: { data: T; json: string } | null = null;
  let inFlight = false;
  let hasSaved = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function clearTimer() {
    clearTimeout(timer);
    timer = undefined;
  }

  function settle() {
    onStatus(hasSaved ? { kind: "saved" } : { kind: "idle" });
  }

  function change(data: T, { now = false } = {}) {
    clearTimer();
    const json = JSON.stringify(data);
    if (!inFlight && json === lastSavedJson) {
      // Back to what's already saved: nothing to do.
      pending = null;
      settle();
      return;
    }
    pending = { data, json };
    onStatus({ kind: inFlight ? "saving" : "pending" });
    if (now) {
      void flush();
    } else {
      timer = setTimeout(() => {
        timer = undefined;
        void flush();
      }, delayMs);
    }
  }

  async function flush(): Promise<void> {
    clearTimer();
    // A save is running: it sends whatever is pending when it finishes.
    if (inFlight || !pending) return;
    if (pending.json === lastSavedJson) {
      pending = null;
      settle();
      return;
    }

    const sending = pending;
    pending = null;
    inFlight = true;
    onStatus({ kind: "saving" });

    let result: SaveResult;
    try {
      result = await save(sending.data);
    } catch {
      // The request itself failed, e.g. offline.
      result = { ok: false, error: OFFLINE_MESSAGE };
    }
    inFlight = false;

    if (result.ok) {
      lastSavedJson = sending.json;
      hasSaved = true;
    } else {
      // Keep the newest unsaved data so retry sends it.
      pending ??= sending;
      onStatus({ kind: "error", message: result.error });
      return;
    }

    if (!pending) {
      settle();
    } else if (timer === undefined) {
      // Changes came in while saving and their wait is already over.
      return flush();
    }
  }

  return {
    change,
    flush,
    retry: flush,
    hasUnsaved: () => inFlight || pending !== null,
    dispose: clearTimer,
  };
}

export type Autosaver<T> = ReturnType<typeof createAutosaver<T>>;
