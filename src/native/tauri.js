import { invoke } from "@tauri-apps/api/core";

/**
 * Keep the web UI independent from the native runtime.
 * Browser/PWA preview continues to work without importing native commands.
 */
export function isTauriRuntime() {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

function requireTauriRuntime() {
  if (!isTauriRuntime()) {
    throw new Error("This operation is available only in the installed Tauri app.");
  }
}

export async function getNativeAppInfo() {
  requireTauriRuntime();
  return invoke("app_info");
}

/**
 * Payload contract:
 * {
 *   weekStart: "YYYY-MM-DD", // Monday in the circle's local timezone
 *   memberIds: string[],
 *   entries: [{ memberId, date: "YYYY-MM-DD", status: "available" | "maybe" | "unavailable" }]
 * }
 *
 * Missing member/day entries are returned as notUpdated by the Rust core.
 * Event RSVP is a different feature and must not be mixed into this model.
 */
export async function summarizeWeeklyAvailability({ weekStart, memberIds, entries }) {
  requireTauriRuntime();
  return invoke("summarize_weekly_availability", {
    weekStart,
    memberIds,
    entries,
  });
}
