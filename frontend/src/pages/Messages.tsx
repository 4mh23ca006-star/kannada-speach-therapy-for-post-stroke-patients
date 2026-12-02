import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { format, isToday } from "date-fns";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { NavHeader } from "@/components/NavHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Loader2, Send, Lock, MessageSquare } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Msg {
  id: string;
  patient_id: string;
  sender_id: string;
  sender_role: "patient" | "therapist";
  content: string;
  read_at: string | null;
  created_at: string;
}
interface Patient {
  id: string;
  name: string;
  avatar_url: string | null;
}

/** Patients use /messages → talks to their therapist (no patientId param) */
/** Therapists: /messages = patient list, /messages/:patientId = thread */
export default function Messages() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const { patientId: routePatientId } = useParams<{ patientId: string }>();
  const isTherapist = user?.role === "therapist";

  // Patient list (therapist view only)
  const [patients, setPatients] = useState<
    (Patient & { lastMsg: string | null; unread: number; lastTime: string | null })[]
  >([]);
  const [loadingList, setLoadingList] = useState(true);

  // Thread state
  const targetPatientId = isTherapist ? routePatientId : user?.id;
  const [thread, setThread] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingThread, setLoadingThread] = useState(true);
  const [threadPatient, setThreadPatient] = useState<Patient | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // ----- Load patient list (therapist) -----
  useEffect(() => {
    if (!isTherapist || routePatientId) return;
    const load = async () => {
      setLoadingList(true);
      const { data: ps } = await supabase
        .from("patients")
        .select("id, name, avatar_url")
        .order("name");
      const { data: ms } = await supabase
        .from("secure_messages")
        .select("patient_id, content, created_at, read_at, sender_role")
        .order("created_at", { ascending: false });
      const map = new Map<
        string,
        { lastMsg: string | null; unread: number; lastTime: string | null }
      >();
      ms?.forEach((m: any) => {
        const cur = map.get(m.patient_id) ?? { lastMsg: null, unread: 0, lastTime: null };
        if (!cur.lastMsg) {
          cur.lastMsg = m.content;
          cur.lastTime = m.created_at;
        }
        if (m.sender_role === "patient" && !m.read_at) cur.unread += 1;
        map.set(m.patient_id, cur);
      });
      setPatients(
        ((ps as Patient[]) || []).map((p) => ({
          ...p,
          ...(map.get(p.id) ?? { lastMsg: null, unread: 0, lastTime: null }),
        }))
      );
      setLoadingList(false);
    };
    load();
    const ch = supabase
      .channel("msgs-list")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "secure_messages" },
        load
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [isTherapist, routePatientId]);

  // ----- Load thread -----
  useEffect(() => {
    if (!targetPatientId) return;
    const load = async () => {
      setLoadingThread(true);
      const [{ data: m, error: messagesError }, { data: p }] = await Promise.all([
        supabase
          .from("secure_messages")
          .select("*")
          .eq("patient_id", targetPatientId)
          .order("created_at"),
        isTherapist
          ? supabase
              .from("patients")
              .select("id, name, avatar_url")
              .eq("id", targetPatientId)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);
      if (messagesError) {
        toast.error(messagesError.message);
        setLoadingThread(false);
        return;
      }
      setThread((m as Msg[]) || []);
      if (isTherapist) setThreadPatient(p as Patient | null);

      // Mark unread as read (only the recipient marks)
      const unread = (m as Msg[] | null)?.filter(
        (msg) =>
          !msg.read_at &&
          ((isTherapist && msg.sender_role === "patient") ||
            (!isTherapist && msg.sender_role === "therapist"))
      );
      if (unread?.length) {
        const ids = unread.map((u) => u.id);
        const readAt = new Date().toISOString();
        const { error } = await supabase
          .from("secure_messages")
          .update({ read_at: readAt })
          .in("id", ids);
        if (error) {
          toast.error(error.message);
        } else {
          setThread((prev) =>
            prev.map((msg) =>
              ids.includes(msg.id) ? { ...msg, read_at: readAt } : msg
            )
          );
        }
      }
      setLoadingThread(false);
    };
    load();
    const ch = supabase
      .channel(`thread-${targetPatientId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "secure_messages",
          filter: `patient_id=eq.${targetPatientId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setThread((prev) => [...prev, payload.new as Msg]);
          } else if (payload.eventType === "UPDATE") {
            setThread((prev) =>
              prev.map((msg) => (msg.id === (payload.new as Msg).id ? (payload.new as Msg) : msg))
            );
          }
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [targetPatientId, isTherapist]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [thread]);

  const send = async () => {
    if (!draft.trim() || !user || !targetPatientId) return;
    setSending(true);
    const { error } = await supabase.from("secure_messages").insert({
      patient_id: targetPatientId,
      sender_id: user.id,
      sender_role: isTherapist ? "therapist" : "patient",
      content: draft.trim(),
    });
    setSending(false);
    if (error) toast.error(error.message);
    else setDraft("");
  };

  // ====== Render: patient list (therapist, no thread selected) ======
  if (isTherapist && !routePatientId) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20">
        <NavHeader title="Messages" showBack backTo="/therapist" />
        <main className="container mx-auto px-4 py-6 max-w-2xl">
          {loadingList ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : patients.length === 0 ? (
            <Card className="border-dashed border-2">
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No patient threads yet
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {patients.map((p) => {
                const initials = p.name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((s) => s[0])
                  .join("")
                  .toUpperCase();
                return (
                  <Card
                    key={p.id}
                    className="card-hover border-2 cursor-pointer"
                    onClick={() => navigate(`/messages/${p.id}`)}
                  >
                    <CardContent className="p-4 flex items-center gap-3">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-primary-foreground font-bold">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold truncate">{p.name}</p>
                          {p.lastTime && (
                            <span className="text-[10px] text-muted-foreground shrink-0">
                              {isToday(new Date(p.lastTime))
                                ? format(new Date(p.lastTime), "HH:mm")
                                : format(new Date(p.lastTime), "MMM d")}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground truncate">
                          {p.lastMsg ?? (
                            <span className="italic">No messages yet</span>
                          )}
                        </p>
                      </div>
                      {p.unread > 0 && (
                        <Badge className="bg-primary shrink-0">{p.unread}</Badge>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </main>
      </div>
    );
  }

  // ====== Render: thread view ======
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background to-secondary/20">
      <NavHeader
        title={
          isTherapist
            ? threadPatient?.name ?? "Patient"
            : language === "kn"
            ? "ಚಿಕಿತ್ಸಕರಿಗೆ ಸಂದೇಶ"
            : "Message Therapist"
        }
        showBack
        backTo={isTherapist ? "/messages" : "/patient"}
      />
      <div className="container mx-auto px-3 py-2 max-w-2xl text-[10px] text-muted-foreground flex items-center justify-center gap-1.5">
        <Lock className="h-3 w-3" />
        {language === "kn"
          ? "ಎನ್‌ಕ್ರಿಪ್ಟ್ ಮಾಡಲಾದ ಖಾಸಗಿ ಸಂಭಾಷಣೆ"
          : "Encrypted private conversation"}
      </div>

      <main
        ref={scrollRef}
        className="flex-1 overflow-y-auto container mx-auto px-3 py-2 max-w-2xl space-y-2"
      >
        {loadingThread ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : thread.length === 0 ? (
          <div className="text-center py-16 text-sm text-muted-foreground space-y-2">
            <MessageSquare className="h-10 w-10 mx-auto opacity-40" />
            <p>
              {language === "kn"
                ? "ಸಂಭಾಷಣೆ ಪ್ರಾರಂಭಿಸಿ"
                : "Start the conversation"}
            </p>
          </div>
        ) : (
          thread.map((m) => {
            const mine =
              (isTherapist && m.sender_role === "therapist") ||
              (!isTherapist && m.sender_role === "patient");
            return (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn("flex", mine ? "justify-end" : "justify-start")}
              >
                <div
                  className={cn(
                    "max-w-[80%] rounded-2xl px-3.5 py-2 shadow-sm",
                    mine
                      ? "bg-primary text-primary-foreground rounded-br-md"
                      : "bg-card border border-border rounded-bl-md"
                  )}
                >
                  <p className="text-sm whitespace-pre-wrap break-words">
                    {m.content}
                  </p>
                  <p
                    className={cn(
                      "text-[9px] mt-1 opacity-60",
                      mine ? "text-right" : "text-left"
                    )}
                  >
                    {format(new Date(m.created_at), "HH:mm")}
                  </p>
                </div>
              </motion.div>
            );
          })
        )}
      </main>

      <div className="border-t border-border bg-card/95 backdrop-blur sticky bottom-0">
        <div className="container mx-auto px-3 py-2 max-w-2xl flex gap-2">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              language === "kn" ? "ಸಂದೇಶ ಬರೆಯಿರಿ..." : "Type a message..."
            }
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            disabled={sending}
          />
          <Button
            onClick={send}
            disabled={!draft.trim() || sending}
            size="icon"
            className="shrink-0"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
