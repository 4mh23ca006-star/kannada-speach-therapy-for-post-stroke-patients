import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  fetchAllPages,
  isPracticeEvent,
  localDayAtOffset,
  localDayKey,
  practiceDayKey,
} from "@/lib/practiceData";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { createNotification, NotificationKind } from "@/lib/notify";
import { DEFAULT_PREFS, inQuietHours, loadPrefs, type NotificationPrefs } from "@/lib/notificationPrefs";
import { buildProgressNudge } from "@/lib/progressNotifications";
import { toast } from "sonner";

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  at: string;
  link?: string;
  readAt: string | null;
}

interface Ctx {
  notifications: AppNotification[];
  unreadMessages: number;
  unreadCount: number;
  /** kept for backwards compatibility with older callers */
  unseenCount: number;
  markAllSeen: () => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  remove: (id: string) => void;
  refresh: () => void;
}

const NotificationsContext = createContext<Ctx | undefined>(undefined);

interface Row {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

const toApp = (r: Row): AppNotification => ({
  id: r.id,
  kind: (r.kind as NotificationKind) ?? "message",
  title: r.title,
  body: r.body ?? "",
  at: r.created_at,
  link: r.link ?? undefined,
  readAt: r.read_at,
});

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { language } = useLanguage();
  const isKn = language === "kn";
  const isTherapist = user?.role === "therapist";
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const patientIdsRef = useRef<string[]>([]);
  const bootedRef = useRef(false);
  const prefsRef = useRef<NotificationPrefs>(DEFAULT_PREFS);

  /* ---------- persisted notifications ---------- */
  const loadNotifications = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("notifications")
      .select("id, kind, title, body, link, read_at, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(60);
    setNotifications(((data as Row[]) ?? []).map(toApp));
  }, [user]);

  /* ---------- unread secure-message count ---------- */
  const refreshUnread = useCallback(async () => {
    if (!user) return;
    if (isTherapist) {
      const { data: ps, error: patientsError } = await supabase
        .from("patients")
        .select("id")
        .eq("assigned_therapist_id", user.id);
      if (patientsError) {
        console.error("Could not load patients for unread message count", patientsError);
        return;
      }
      const ids = (ps ?? []).map((p: { id: string }) => p.id);
      patientIdsRef.current = ids;
      if (ids.length === 0) {
        setUnreadMessages(0);
        return;
      }
      const { count, error } = await supabase
        .from("secure_messages")
        .select("id", { count: "exact", head: true })
        .in("patient_id", ids)
        .eq("sender_role", "patient")
        .is("read_at", null);
      if (error) {
        console.error("Could not load unread patient message count", error);
        return;
      }
      setUnreadMessages(count ?? 0);
    } else {
      const { count, error } = await supabase
        .from("secure_messages")
        .select("id", { count: "exact", head: true })
        .eq("patient_id", user.id)
        .eq("sender_role", "therapist")
        .is("read_at", null);
      if (error) {
        console.error("Could not load unread therapist message count", error);
        return;
      }
      setUnreadMessages(count ?? 0);
    }
  }, [user, isTherapist]);

  /* ---------- realtime ---------- */
  useEffect(() => {
    if (!user) return;
    refreshUnread();
    loadNotifications();
    loadPrefs(user.id).then((p) => {
      prefsRef.current = p;
    });

    const channel = supabase
      .channel(`notify-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const old = payload.old as { id: string };
            setNotifications((prev) => prev.filter((n) => n.id !== old.id));
            return;
          }
          const row = toApp(payload.new as Row);
          setNotifications((prev) => {
            const rest = prev.filter((n) => n.id !== row.id);
            return [row, ...rest].slice(0, 60);
          });
          if (payload.eventType === "INSERT") {
            const prefs = prefsRef.current;
            if (prefs.toast_enabled && !inQuietHours(prefs)) {
              toast(row.title, { description: row.body });
            }
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "secure_messages" },
        (payload) => {
          const row = payload.new as {
            id: string;
            patient_id: string;
            sender_role: string;
            content: string;
          } | null;
          refreshUnread();
          if (payload.eventType !== "INSERT" || !row) return;

          const relevant = isTherapist
            ? patientIdsRef.current.includes(row.patient_id) && row.sender_role === "patient"
            : row.patient_id === user.id && row.sender_role === "therapist";
          if (!relevant) return;

          const title = isTherapist
            ? isKn
              ? "ರೋಗಿಯಿಂದ ಹೊಸ ಸಂದೇಶ"
              : "New message from patient"
            : isKn
            ? "ನಿಮ್ಮ ಚಿಕಿತ್ಸಕರಿಂದ ಸಂದೇಶ"
            : "Message from your therapist";
          const link = isTherapist ? `/messages/${row.patient_id}` : "/messages";
          // persist so it survives reloads
          createNotification({
            userId: user.id,
            kind: "message",
            title,
            body: row.content,
            link,
            meta: { message_id: row.id, patient_id: row.patient_id },
          });
        }
      )
      .subscribe();

    const onPrefs = (e: Event) => {
      prefsRef.current = (e as CustomEvent<NotificationPrefs>).detail;
    };
    window.addEventListener("notif-prefs-updated", onPrefs);
    const refreshOnFocus = () => {
      if (document.visibilityState === "visible") refreshUnread();
    };
    const refreshInterval = window.setInterval(refreshUnread, 10000);
    window.addEventListener("focus", refreshOnFocus);

    return () => {
      window.removeEventListener("notif-prefs-updated", onPrefs);
      window.removeEventListener("focus", refreshOnFocus);
      window.clearInterval(refreshInterval);
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, isTherapist, isKn]);

  /* ---------- daily progress nudge (patients), persisted once per day ---------- */
  useEffect(() => {
    if (!user || isTherapist || bootedRef.current) return;
    bootedRef.current = true;
    const run = async () => {
      const now = new Date();
      const today = localDayKey(now);
      const key = `nudge-${user.id}-${today}`;
      if (localStorage.getItem(key)) return;

      const previousWeekStart = localDayAtOffset(now, -13);
      const currentWeekStart = localDayAtOffset(now, -6);
      const { data, error } = await fetchAllPages((start, end) =>
        supabase
          .from("speech_attempts")
          .select("is_correct, accuracy_score, category, created_at")
          .eq("patient_id", user.id)
          .gte("created_at", previousWeekStart.toISOString())
          .order("created_at", { ascending: true })
          .order("id", { ascending: true })
          .range(start, end)
      );
      if (error || !data) {
        console.error("Could not load weekly practice for notification", error);
        return;
      }
      const rows = data.filter(isPracticeEvent);
      const currentWeekKey = localDayKey(currentWeekStart);
      const previousWeekKey = localDayKey(previousWeekStart);
      const currentWeek = rows.filter((row) => practiceDayKey(row.created_at) >= currentWeekKey);
      const previousWeek = rows.filter((row) => {
        const day = practiceDayKey(row.created_at);
        return day >= previousWeekKey && day < currentWeekKey;
      });
      const { title, body } = buildProgressNudge(currentWeek, previousWeek, isKn);
      await createNotification({
        userId: user.id,
        kind: "progress",
        title,
        body,
        link: "/progress",
      });
      localStorage.setItem(key, "1");
    };
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, isTherapist]);

  const markRead = useCallback(async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n))
    );
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id);
  }, []);

  const markAllRead = useCallback(async () => {
    if (!user) return;
    const now = new Date().toISOString();
    setNotifications((prev) => prev.map((n) => (n.readAt ? n : { ...n, readAt: now })));
    await supabase
      .from("notifications")
      .update({ read_at: now })
      .eq("user_id", user.id)
      .is("read_at", null);
  }, [user]);

  const remove = useCallback(async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    await supabase.from("notifications").delete().eq("id", id);
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.readAt).length,
    [notifications]
  );

  const value: Ctx = {
    notifications,
    unreadMessages,
    unreadCount,
    unseenCount: unreadCount,
    markAllSeen: markAllRead,
    markRead,
    markAllRead,
    remove,
    refresh: () => {
      refreshUnread();
      loadNotifications();
    },
  };

  return (
    <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  return (
    ctx ?? {
      notifications: [],
      unreadMessages: 0,
      unreadCount: 0,
      unseenCount: 0,
      markAllSeen: () => {},
      markRead: () => {},
      markAllRead: () => {},
      remove: () => {},
      refresh: () => {},
    }
  );
}
