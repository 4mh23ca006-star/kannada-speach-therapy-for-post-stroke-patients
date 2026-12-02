import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

/**
 * Therapy-tool categories (in addition to vowels/consonants/words/sentences).
 * These are stored in the speech_attempts table so progress + therapist views
 * can show *every* practice action a patient performs.
 */
export type ToolCategory =
  | "picture_naming"
  | "oral_motor"
  | "breathing"
  | "matching";

interface LogParams {
  patientId: string;
  category: ToolCategory;
  exerciseId: string;
  exerciseText: string;
  accuracyScore: number | null;
  isCorrect: boolean | null;
  feedbackText?: string | null;
  spokenText?: string | null;
  tips?: string[] | null;
}

let cachedSessionId: string | null = null;
let cachedSessionPatient: string | null = null;

async function ensureSession(patientId: string): Promise<string | null> {
  if (cachedSessionId && cachedSessionPatient === patientId) return cachedSessionId;
  const { data, error } = await supabase
    .from("therapy_sessions")
    .insert({ patient_id: patientId, status: "active" })
    .select("id")
    .single();
  if (error || !data) {
    console.warn("Could not create a therapy session for progress tracking", error);
    return null;
  }
  cachedSessionId = data.id;
  cachedSessionPatient = patientId;
  return cachedSessionId;
}

/**
 * Records a single practice attempt to speech_attempts so it shows up in the
 * patient's Progress page and in the therapist dashboard.
 * A logging failure is reported without blocking the practice activity.
 */
export async function logAttempt(p: LogParams): Promise<void> {
  try {
    const sessionId = await ensureSession(p.patientId);
    if (!sessionId) {
      toast.error("Practice was completed, but could not be saved to Progress.");
      return;
    }
    const { error } = await supabase.from("speech_attempts").insert({
      session_id: sessionId,
      patient_id: p.patientId,
      exercise_id: p.exerciseId,
      exercise_text: p.exerciseText,
      category: p.category,
      accuracy_score: p.accuracyScore,
      is_correct: p.isCorrect,
      feedback_text: p.feedbackText ?? null,
      spoken_text: p.spokenText ?? null,
      tips: p.tips ?? null,
    });
    if (error) {
      console.warn("Could not save practice attempt for progress tracking", error);
      toast.error("Practice was completed, but could not be saved to Progress.");
    }
  } catch (err) {
    console.warn("logAttempt failed", err);
    toast.error("Practice was completed, but could not be saved to Progress.");
  }
}
