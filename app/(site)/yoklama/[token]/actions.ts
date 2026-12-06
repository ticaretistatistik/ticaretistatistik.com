"use server";

import { revalidateTag } from "next/cache";
import { EVENT_FORMS_TAG } from "@/lib/event-registration";
import { addWalkIn, admitWaitlisted, doorEntries, doorEvent, manualCheckIn, scan, type DoorEntry, type DoorResult } from "@/lib/event-door";

export interface DoorResponse {
  result: DoorResult;
  entries: DoorEntry[] | null;
}

/** Her işlem linkin kodunu yeniden doğrular: link panelden kapatılınca hemen çalışmaz. */
async function withEvent(token: string, run: (uid: string) => Promise<DoorResult>): Promise<DoorResponse> {
  const event = typeof token === "string" ? await doorEvent(token.toLowerCase()) : null;
  if (!event) return { result: { kind: "error", message: "Bu yoklama linki kapatılmış. Panelden yeni link iste." }, entries: null };
  const result = await run(event.uid);
  if (result.kind === "ok" || result.kind === "added") revalidateTag(EVENT_FORMS_TAG, "max");
  return { result, entries: await doorEntries(event.uid) };
}

export async function doorScan(token: string, text: string) {
  return withEvent(token, (uid) => scan(uid, String(text ?? "").slice(0, 500)));
}

export async function doorManual(token: string, id: string) {
  return withEvent(token, (uid) => manualCheckIn(uid, String(id)));
}

export async function doorAdmit(token: string, id: string) {
  return withEvent(token, (uid) => admitWaitlisted(uid, String(id)));
}

export async function doorWalkIn(token: string, input: { name?: string; memberCode?: string }) {
  return withEvent(token, (uid) => addWalkIn(uid, { name: typeof input?.name === "string" ? input.name : undefined, memberCode: typeof input?.memberCode === "string" ? input.memberCode : undefined }));
}

export async function doorRefresh(token: string) {
  return withEvent(token, async (): Promise<DoorResult> => ({ kind: "idle" }));
}
