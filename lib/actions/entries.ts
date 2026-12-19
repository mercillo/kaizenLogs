"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/user";
import { todayISO } from "@/lib/entries/dates";
import { saveEntry } from "@/lib/entries/queries";
import { entrySchema } from "@/lib/entries/schema";

export type SaveState =
  | { status: "idle" }
  | { status: "saved" }
  | { status: "error"; message: string };

// Saves today's entry. The date comes from the server, not the form, so a
// user can't write into another day by editing the request.
export async function saveTodayEntry(
  _prev: SaveState,
  formData: FormData,
): Promise<SaveState> {
  const user = await requireUser();

  const parsed = entrySchema.safeParse({ body: formData.get("body") ?? "" });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0].message };
  }

  try {
    await saveEntry(user.id, todayISO(), parsed.data.body);
  } catch {
    return { status: "error", message: "Couldn't save. Please try again." };
  }

  revalidatePath("/today");
  revalidatePath("/history");
  return { status: "saved" };
}
