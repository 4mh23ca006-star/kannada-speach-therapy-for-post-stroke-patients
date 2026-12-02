// Creates a Daily.co room for a video appointment and stores the room name
// back on the appointment row. Therapists only.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const dailyKey = Deno.env.get("DAILY_API_KEY");
    if (!dailyKey) throw new Error("DAILY_API_KEY not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const userClient = createClient(supabaseUrl, anon, {
      global: { headers: { Authorization: authHeader } },
    });
    const admin = createClient(supabaseUrl, service);

    const token = authHeader.replace("Bearer ", "");
    const { data: claims } = await userClient.auth.getClaims(token);
    if (!claims?.claims?.sub) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: role } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", claims.claims.sub)
      .maybeSingle();
    if (role?.role !== "therapist") {
      return new Response(JSON.stringify({ error: "Therapist only" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { appointmentId } = await req.json();
    if (!appointmentId) throw new Error("Missing appointmentId");

    const { data: appt } = await admin
      .from("appointments")
      .select("id, meeting_room_id, end_time")
      .eq("id", appointmentId)
      .maybeSingle();
    if (!appt) throw new Error("Appointment not found");

    // Reuse existing room if present
    if (appt.meeting_room_id) {
      return new Response(
        JSON.stringify({ roomUrl: `https://kannada-slp.daily.co/${appt.meeting_room_id}`, roomName: appt.meeting_room_id }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const expSec = Math.floor(new Date(appt.end_time).getTime() / 1000) + 3600;
    const roomResp = await fetch("https://api.daily.co/v1/rooms", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${dailyKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        properties: {
          exp: expSec,
          enable_chat: true,
          enable_screenshare: true,
          start_video_off: false,
          start_audio_off: false,
        },
      }),
    });
    if (!roomResp.ok) {
      const t = await roomResp.text();
      throw new Error(`Daily.co ${roomResp.status}: ${t}`);
    }
    const room = await roomResp.json();
    await admin.from("appointments").update({ meeting_room_id: room.name }).eq("id", appointmentId);

    return new Response(
      JSON.stringify({ roomUrl: room.url, roomName: room.name }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("daily-create-room error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
