import { supabase } from "@/integrations/supabase/client";
import type { NotificationKind } from "@/lib/notify";

export interface NotificationPrefs {
  messages_enabled: boolean;
  assessments_enabled: boolean;
  reminders_enabled: boolean;
  progress_enabled: boolean;
  in_app_enabled: boolean;
  toast_enabled: boolean;
  email_enabled: boolean;
  whatsapp_enabled: boolean;
  quiet_hours_start: number | null;
  quiet_hours_end: number | null;
}

export const DEFAULT_PREFS: NotificationPrefs = {
  messages_enabled: true,
  assessments_enabled: true,
  reminders_enabled: true,
  progress_enabled: true,
  in_app_enabled: true,
  toast_enabled: true,
  email_enabled: false,
  whatsapp_enabled: false,
  quiet_hours_start: null,
  quiet_hours_end: null,
};

const COLUMNS =
  "messages_enabled, assessments_enabled, reminders_enabled, progress_enabled, in_app_enabled, toast_enabled, email_enabled, whatsapp_enabled, quiet_hours_start, quiet_hours_end";

export async function loadPrefs(userId: string): Promise<NotificationPrefs> {
  const { data } = await supabase
    .from("notification_preferences")
    .select(COLUMNS)
    .eq("user_id", userId)
    .maybeSingle();
  return { ...DEFAULT_PREFS, ...((data as Partial<NotificationPrefs>) ?? {}) };
}

export async function savePrefs(userId: string, prefs: NotificationPrefs) {
  const { error } = await supabase
    .from("notification_preferences")
    .upsert({ user_id: userId, ...prefs }, { onConflict: "user_id" });
  if (error) throw error;
  window.dispatchEvent(new CustomEvent("notif-prefs-updated", { detail: prefs }));
}

/** Does this recipient want a notification of this kind delivered in-app? */
export function kindEnabled(prefs: NotificationPrefs, kind: NotificationKind) {
  if (!prefs.in_app_enabled) return false;
  if (kind === "message") return prefs.messages_enabled;
  if (kind === "assessment") return prefs.assessments_enabled;
  if (kind === "reminder" || kind === "appointment") return prefs.reminders_enabled;
  return prefs.progress_enabled;
}

/** True when the current local time falls inside the user's quiet hours. */
export function inQuietHours(prefs: NotificationPrefs, now = new Date()) {
  const { quiet_hours_start: s, quiet_hours_end: e } = prefs;
  if (s === null || e === null || s === e) return false;
  const h = now.getHours();
  return s < e ? h >= s && h < e : h >= s || h < e;
}
