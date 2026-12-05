"use server";

import { revalidatePath } from "next/cache";

import { setTuning } from "@/lib/game";
import { query } from "@/lib/db";
import { requireOwner } from "@/lib/viewer";

/** The owner's knobs: speed and difficulty multiply into the play scene on the next run. */
export async function saveTuning(form: FormData): Promise<void> {
  await requireOwner();
  await setTuning({ speed: Number(form.get("speed")), difficulty: Number(form.get("difficulty")) });
  revalidatePath("/admin");
}

/** A cheater or a rude nickname: the player stays able to play, but leaves the leaderboard. */
export async function setBlocked(guestId: string, blocked: boolean): Promise<void> {
  await requireOwner();
  await query("update game_players set blocked = $2 where guest_id = $1", [guestId, blocked]);
  revalidatePath("/admin");
}

export async function removeScore(id: number): Promise<void> {
  await requireOwner();
  await query("update game_scores set removed = true where id = $1", [id]);
  revalidatePath("/admin");
}

/** «Delete my data» or a player under 13: everything about the player goes — nickname, scores, runs. */
export async function deletePlayer(guestId: string): Promise<void> {
  await requireOwner();
  await query("delete from game_scores where guest_id = $1", [guestId]);
  await query("delete from game_runs where guest_id = $1", [guestId]);
  await query("delete from game_players where guest_id = $1", [guestId]);
  revalidatePath("/admin");
}
