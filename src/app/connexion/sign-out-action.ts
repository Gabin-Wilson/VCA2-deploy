"use server";

import { redirect } from "next/navigation";

import { endSession } from "@/lib/accounts/session";

/** Signs the account out on this browser, then goes back home. */
export async function signOutAction(): Promise<void> {
  try {
    await endSession();
  } catch (error) {
    // The cookie is gone either way; a leftover row simply expires.
    console.error("signOutAction failed", error);
  }
  redirect("/");
}
