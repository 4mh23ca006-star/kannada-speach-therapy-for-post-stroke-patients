import React, { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, PhoneOff, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

export default function VideoSession() {
  const { roomId } = useParams<{ roomId: string }>();
  const [params] = useSearchParams();
  const apptId = params.get("apt");
  const navigate = useNavigate();
  const { user } = useAuth();
  const [roomUrl, setRoomUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // If roomId looks like a Daily.co room name and we have an appointment,
        // ask the edge function to (re)issue / confirm the room.
        if (apptId) {
          const { data, error } = await supabase.functions.invoke(
            "daily-create-room",
            { body: { appointmentId: apptId } }
          );
          if (error) throw error;
          if (!cancelled) setRoomUrl((data as any).roomUrl);

          // Mark participant join
          const patch =
            user?.role === "therapist"
              ? { therapist_joined_at: new Date().toISOString() }
              : { patient_joined_at: new Date().toISOString() };
          await supabase.from("appointments").update(patch).eq("id", apptId);
        } else if (roomId) {
          // Fallback: direct room name
          setRoomUrl(`https://kannada-slp.daily.co/${roomId}`);
        }
      } catch (e) {
        console.error(e);
        toast.error(
          e instanceof Error
            ? `Could not start video: ${e.message}`
            : "Could not start video"
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apptId, roomId]);

  const handleEnd = async () => {
    if (apptId && user?.role === "therapist") {
      await supabase
        .from("appointments")
        .update({ status: "completed" })
        .eq("id", apptId);
    }
    navigate(-1);
  };

  return (
    <div className="fixed inset-0 bg-background flex flex-col">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-card">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-2">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <p className="text-sm font-bold font-heading">Therapy Session</p>
        <Button variant="destructive" size="sm" onClick={handleEnd} className="gap-2">
          <PhoneOff className="h-4 w-4" /> End
        </Button>
      </div>
      <div className="flex-1 bg-black flex items-center justify-center">
        {loading ? (
          <Loader2 className="h-10 w-10 text-primary animate-spin" />
        ) : roomUrl ? (
          <iframe
            src={`${roomUrl}?userName=${encodeURIComponent(user?.name ?? "Guest")}`}
            allow="camera; microphone; fullscreen; speaker; display-capture; autoplay"
            className="w-full h-full border-0"
            title="Daily.co video session"
          />
        ) : (
          <p className="text-sm text-muted-foreground">No room available.</p>
        )}
      </div>
    </div>
  );
}
