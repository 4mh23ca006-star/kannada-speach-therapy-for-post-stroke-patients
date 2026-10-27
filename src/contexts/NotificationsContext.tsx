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
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { createNotification, NotificationKind } from "@/lib/notify";
import { DEFAULT_PREFS, inQuietHours, loadPrefs, type NotificationPrefs } from "@/lib/notificationPrefs";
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
      const { data: ps } = await supabase
        .from("patients")
        .select("id")
        .eq("assigned_therapist_id", user.id);
      const ids = (ps ?? []).map((p: { id: string }) => p.id);
      patientIdsRef.current = ids;
      if (ids.length === 0) {
        setUnreadMessages(0);
        return;
      }
      const { count } = await supabase
        .from("secure_messages")
        .select("id", { count: "exact", head: true })
        .in("patient_id", ids)
        .eq("sender_role", "patient")
        .is("read_at", null);
      setUnreadMessages(count ?? 0);
    } else {
      const { count } = await supabase
        .from("secure_messages")
        .select("id", { count: "exact", head: true })
        .eq("patient_id", user.id)
        .eq("sender_role", "therapist")
        .is("read_at", null);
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

    return () => {
      window.removeEventListener("notif-prefs-updated", onPrefs);
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, isTherapist, isKn]);

  /* ---------- daily progress nudge (patients), persisted once per day ---------- */
  useEffect(() => {
    if (!user || isTherapist || bootedRef.current) return;
    bootedRef.current = true;
    const run = async () => {
      const today = new Date().toDateString();
      const key = `nudge-${user.id}-${today}`;
      if (localStorage.getItem(key)) return;

      const since = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
      const { data } = await supabase
        .from("speech_attempts")
        .select("is_correct, category, created_at")
        .eq("patient_id", user.id)
        .gte("created_at", since);
      const rows = data ?? [];
      const total = rows.length;
      const correct = rows.filter((r: { is_correct: boolean }) => r.is_correct).length;
      const todayCount = rows.filter(
        (r: { created_at: string }) => new Date(r.created_at).toDateString() === today
      ).length;

      let title: string;
      let body: string;
      if (total === 0) {
        title = isKn ? "ಇಂದು ಅಭ್ಯಾಸ ಪ್ರಾರಂಭಿಸೋಣ" : "Let's start practising";
        body = isKn
          ? "ಸ್ವರಗಳಿಂದ 5 ನಿಮಿಷ ಪ್ರಾರಂಭಿಸಿ — ಸಣ್ಣ ಹೆಜ್ಜೆಗಳೇ ಮುಖ್ಯ."
          : "Begin with 5 minutes of Vowels — small steps matter most.";
      } else if (todayCount === 0) {
        title = isKn ? "ಇಂದಿನ ಅಭ್ಯಾಸ ಬಾಕಿ ಇದೆ" : "Today's practice is pending";
        body = isKn
          ? "ನೀವು ಈ ವಾರ ಚೆನ್ನಾಗಿ ಮಾಡಿದ್ದೀರಿ. ಇಂದು 10 ಪದಗಳನ್ನು ಪ್ರಯತ್ನಿಸಿ."
          : "You did well this week. Try 10 words today to keep the streak.";
      } else {
        const acc = Math.round((correct / total) * 100);
        if (acc < 55) {
          title = isKn ? "ನಿಧಾನವಾಗಿ ಅಭ್ಯಾಸ ಮಾಡಿ" : "Slow the pace a little";
          body = isKn
            ? `ಈ ವಾರದ ನಿಖರತೆ ${acc}%. ಮೊದಲು ಸ್ವರಗಳು ಮತ್ತು ಚಿತ್ರ ಸಂವಹನವನ್ನು ಪುನರಾವರ್ತಿಸಿ.`
            : `Weekly accuracy is ${acc}%. Repeat Vowels and Picture Naming before longer sentences.`;
        } else if (acc < 80) {
          title = isKn ? "ಒಳ್ಳೆಯ ಪ್ರಗತಿ" : "Good progress";
          body = isKn
            ? `ನಿಖರತೆ ${acc}%. ಇಂದು ಪದಗಳಿಂದ ವಾಕ್ಯಗಳಿಗೆ ಸಾಗಿ.`
            : `Accuracy is ${acc}%. Move from Words to Sentences today.`;
        } else {
          title = isKn ? "ಅದ್ಭುತ ಕೆಲಸ!" : "Excellent work!";
          body = isKn
            ? `ನಿಖರತೆ ${acc}%. ವಾಕ್ಯ ರಚನೆ ಮತ್ತು ಸಂಭಾಷಣೆ ಅಭ್ಯಾಸಕ್ಕೆ ಮುಂದುವರಿಯಿರಿ.`
            : `Accuracy is ${acc}%. Progress to Sentence Builder and conversation practice.`;
        }
      }

      localStorage.setItem(key, "1");
      await createNotification({
        userId: user.id,
        kind: "progress",
        title,
        body,
        link: "/progress",
      });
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
