import React, { useEffect, useState } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  fetchAllPages,
  hasAccuracyResult,
  localDayAtOffset,
  localDayKey,
  practiceDayKey,
} from "@/lib/practiceData";

interface Props {
  patientId: string;
}

export function AccuracyTrendChart({ patientId }: Props) {
  const [range, setRange] = useState<7 | 30>(7);
  const [data, setData] = useState<{ day: string; score: number | null; attempts: number }[]>([]);

  useEffect(() => {
    (async () => {
      const today = new Date();
      const startDay = localDayAtOffset(today, -(range - 1));
      const { data: rows, error } = await fetchAllPages((start, end) =>
        supabase
          .from("speech_attempts")
          .select("accuracy_score, is_correct, category, created_at")
          .eq("patient_id", patientId)
          .gte("created_at", startDay.toISOString())
          .order("created_at", { ascending: true })
          .order("id", { ascending: true })
          .range(start, end)
      );
      if (error || !rows) {
        console.error("Could not load accuracy history", error);
        return;
      }

      const buckets: Record<string, { sum: number; n: number }> = {};
      for (let i = 0; i < range; i++) {
        const d = localDayAtOffset(today, i - (range - 1));
        buckets[localDayKey(d)] = { sum: 0, n: 0 };
      }
      rows.forEach((r) => {
        const key = practiceDayKey(r.created_at);
        if (buckets[key] && hasAccuracyResult(r)) {
          buckets[key].sum += r.accuracy_score;
          buckets[key].n++;
        }
      });
      setData(
        Object.entries(buckets).map(([day, b]) => ({
          day: day.slice(5),
          score: b.n ? Math.round(b.sum / b.n) : null,
          attempts: b.n,
        }))
      );
    })();
  }, [patientId, range]);

  return (
    <div className="glass-card p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-heading font-bold text-sm">Accuracy trend</h3>
        <div className="flex gap-1 p-1 rounded-lg bg-background/40 border border-border/50">
          {[7, 30].map((r) => (
            <button
              key={r}
              onClick={() => setRange(r as 7 | 30)}
              className={`text-[11px] px-2.5 py-1 rounded-md font-semibold transition ${
                range === r ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {r}d
            </button>
          ))}
        </div>
      </div>
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="acc" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.5} />
              <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
          <XAxis dataKey="day" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
          <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
          <Tooltip
            contentStyle={{
              background: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: 8,
              fontSize: 12,
            }}
          />
          <Area type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={2.5} fill="url(#acc)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
