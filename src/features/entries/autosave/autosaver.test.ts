import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type AutosaveStatus,
  type SaveResult,
  OFFLINE_MESSAGE,
  createAutosaver,
} from "./autosaver";

const DELAY = 800;

// A save function whose requests finish only when the test says so.
function controlledSave() {
  const calls: { data: string; finish: (result: SaveResult) => void }[] = [];
  const save = vi.fn(
    (data: string) =>
      new Promise<SaveResult>((resolve) => {
        calls.push({ data, finish: resolve });
      }),
  );
  return { save, calls };
}

function setup(save: (data: string) => Promise<SaveResult>) {
  const statuses: AutosaveStatus["kind"][] = [];
  let last: AutosaveStatus = { kind: "idle" };
  const saver = createAutosaver({
    initial: "start",
    save,
    delayMs: DELAY,
    onStatus: (status) => {
      statuses.push(status.kind);
      last = status;
    },
  });
  return { saver, statuses, status: () => last };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("createAutosaver", () => {
  it("waits for typing to stop, then saves once with the latest value", async () => {
    const save = vi.fn(async () => ({ ok: true }) as const);
    const { saver, status } = setup(save);

    saver.change("a");
    await vi.advanceTimersByTimeAsync(DELAY - 100);
    saver.change("ab");
    await vi.advanceTimersByTimeAsync(DELAY - 100);
    saver.change("abc");
    expect(save).not.toHaveBeenCalled();
    expect(status().kind).toBe("pending");

    await vi.advanceTimersByTimeAsync(DELAY);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith("abc");
    expect(status().kind).toBe("saved");
  });

  it("saves right away with now (e.g. ticking a box)", async () => {
    const save = vi.fn(async () => ({ ok: true }) as const);
    const { saver } = setup(save);

    saver.change("ticked", { now: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(save).toHaveBeenCalledWith("ticked");
  });

  it("flush saves pending changes without waiting", async () => {
    const save = vi.fn(async () => ({ ok: true }) as const);
    const { saver } = setup(save);

    saver.change("typed");
    await saver.flush();
    expect(save).toHaveBeenCalledWith("typed");

    // Nothing left: the timer doesn't save it a second time.
    await vi.advanceTimersByTimeAsync(DELAY * 2);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("doesn't save when the value is back to what's saved", async () => {
    const save = vi.fn(async () => ({ ok: true }) as const);
    const { saver, status } = setup(save);

    saver.change("x");
    saver.change("start");
    await vi.advanceTimersByTimeAsync(DELAY * 2);
    await saver.flush();
    expect(save).not.toHaveBeenCalled();
    expect(status().kind).toBe("idle");
  });

  it("runs one save at a time and sends newer changes after", async () => {
    const { save, calls } = controlledSave();
    const { saver, status } = setup(save);

    saver.change("first", { now: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(calls).toHaveLength(1);

    // Typing while the first save is running.
    saver.change("second");
    await vi.advanceTimersByTimeAsync(DELAY);
    expect(calls).toHaveLength(1);
    expect(status().kind).toBe("saving");

    calls[0].finish({ ok: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(calls).toHaveLength(2);
    expect(calls[1].data).toBe("second");

    calls[1].finish({ ok: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(status().kind).toBe("saved");
  });

  it("resends a value that went back to the old one while saving", async () => {
    const { save, calls } = controlledSave();
    const { saver } = setup(save);

    saver.change("changed", { now: true });
    await vi.advanceTimersByTimeAsync(0);
    saver.change("start", { now: true });

    calls[0].finish({ ok: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(calls.map((call) => call.data)).toEqual(["changed", "start"]);
  });

  it("shows the server's error and retry sends the data again", async () => {
    const save = vi
      .fn<(data: string) => Promise<SaveResult>>()
      .mockResolvedValueOnce({ ok: false, error: "Keep it short." })
      .mockResolvedValueOnce({ ok: true });
    const { saver, status } = setup(save);

    saver.change("long", { now: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(status()).toEqual({ kind: "error", message: "Keep it short." });
    expect(saver.hasUnsaved()).toBe(true);

    await saver.retry();
    expect(save).toHaveBeenLastCalledWith("long");
    expect(status().kind).toBe("saved");
    expect(saver.hasUnsaved()).toBe(false);
  });

  it("treats a failed request (offline) as an error, not a crash", async () => {
    const save = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    const { saver, status } = setup(save);

    saver.change("offline", { now: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(status()).toEqual({ kind: "error", message: OFFLINE_MESSAGE });
  });

  it("reports unsaved work while waiting or saving", async () => {
    const { save, calls } = controlledSave();
    const { saver } = setup(save);

    expect(saver.hasUnsaved()).toBe(false);
    saver.change("typing");
    expect(saver.hasUnsaved()).toBe(true);
    void saver.flush();
    expect(saver.hasUnsaved()).toBe(true);
    calls[0].finish({ ok: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(saver.hasUnsaved()).toBe(false);
  });

  it("dispose stops a waiting save", async () => {
    const save = vi.fn(async () => ({ ok: true }) as const);
    const { saver } = setup(save);

    saver.change("typing");
    saver.dispose();
    await vi.advanceTimersByTimeAsync(DELAY * 2);
    expect(save).not.toHaveBeenCalled();
  });
});
