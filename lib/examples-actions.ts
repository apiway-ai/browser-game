"use server";

import { revalidatePath } from "next/cache";

import { deleteExampleRows } from "@/lib/examples";
import { requireOwner } from "@/lib/viewer";

/** «Remove examples»: the app's owner only; the person's own rows stay. */
export async function removeExamples(): Promise<void> {
  await requireOwner();
  await deleteExampleRows();
  revalidatePath("/", "layout");
}
