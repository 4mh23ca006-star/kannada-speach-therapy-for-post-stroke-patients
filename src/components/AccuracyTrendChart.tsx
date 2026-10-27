import React, { useEffect, useState } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

interface Props {
  patientId: string;
}

export function AccuracyTrendChart({ patientId }: Props) {
  const [range, setRange] = useState<7 | 30>(7);
  const [data, setData] = useState<{ day: string; score: number; attempts: number }[]>([]);

  useEffect(() => {
    (async () => {
      const since = new Date(Date.now() - range * 86400000).toISOString();
      const { data: rows } = await supabase
        .from("speech_attempts")
        .select("accuracy_score, created_at")
        .eq("patient_id", patientId)
        .gte("created_at", since)
        .order("created_at", { ascending: true });

      const buckets: Record<string, { sum: number; n: number }> = {};
      for (let i = range - 1; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86400000);
        buckets[d.toISOString().slice(0, 10)] = { sum: 0, n: 0 };
      }
      (rows ?? []).forEach((r) => {
        const key = new Date(r.created_at).toISOString().slice(0, 10);
        if (buckets[key]) {
          buckets[key].sum += r.accuracy_score ?? 0;
          buckets[key].n++;
        }
      });
      setData(
        Object.entries(buckets).map(([day, b]) => ({
          day: day.slice(5),
          score: b.n ? Math.round(b.sum / b.n) : 0,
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
