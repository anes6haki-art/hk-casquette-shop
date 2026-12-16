"use server";

import { revalidatePath } from "next/cache";
import { updateStopDeskCommunes } from "@/lib/storefront-settings";

export async function saveStopDeskCommunesAction(communeKeys: string[]) {
  try {
    await updateStopDeskCommunes(communeKeys);
    revalidatePath("/admin/stop-desk");
    revalidatePath("/");
    revalidatePath("/products/[id]", "page");
    return { error: null };
  } catch (error) {
    console.error("Unable to save Stop Desk communes:", error);
    return {
      error: error instanceof Error ? error.message : "تعذر حفظ بلديات Stop Desk.",
    };
  }
}