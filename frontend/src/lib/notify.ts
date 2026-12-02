import { supabase } from "@/integrations/supabase/client";
import { kindEnabled, loadPrefs } from "@/lib/notificationPrefs";

export type NotificationKind = "message" | "assessment" | "reminder" | "progress" | "appointment";

export interface NewNotification {
  userId: string;
  kind: NotificationKind;
  title: string;
  body?: string;
  link?: string;
  meta?: Record<string, unknown>;
}

/**
 * Inserts a notification, honouring the recipient's notification preferences.
 * Returns false when the recipient has opted out of this kind of update.
 */
export async function createNotification(n: NewNotification) {
  try {
    const prefs = await loadPrefs(n.userId);
    if (!kindEnabled(prefs, n.kind)) return false;
  } catch {
    /* preferences unreadable — fall back to delivering */
  }

  const { error } = await supabase.from("notifications").insert({
    user_id: n.userId,
    kind: n.kind,
    title: n.title,
    body: n.body ?? null,
    link: n.link ?? null,
    meta: (n.meta ?? {}) as never,
  });
  if (error) console.error("createNotification", error.message);
  return !error;
}
