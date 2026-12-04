import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { GoogleGenAI } from "@google/genai";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const world = searchParams.get("world") || "lanterns";

  const { data, error } = await supabase
    .from("lanterns")
    .select("*")
    .eq("world", world)
    .order("created_at", { ascending: false })
    .limit(45);

  if (error) {
    console.error("Supabase GET error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ lanterns: data });
}

export async function POST(req: Request) {
  try {
    const { recipient, message, hasFreeReflection, keepInSky, world } = await req.json();

    if (!message || message.trim().length < 2) {
      return NextResponse.json({ error: "Message is too short." }, { status: 400 });
    }

    const prompt = `You are the Keeper of a quiet, respectful digital sanctuary where people release unsent words of gratitude, grief, forgiveness, apology, hope, or longing.

Analyze this submission and respond ONLY with valid JSON:
{
  "is_safe": boolean,
  "reason": "short explanation if unsafe",
  "reflection": "2-sentence poetic, warm, comforting reflection"
}

MODERATION RULES:
Set "is_safe" to false ONLY if the text clearly contains:
- Profanity, slurs, hate speech, or sexually explicit content.
- Backbiting, slander, defamation, or full real names / @handles / phone numbers.
- Threats of violence, self-harm, or harassment.
- Links, ads, or malicious gibberish.
Allow short, casual, or hopeful messages.

Recipient: "${recipient || "To the night sky"}"
Message: "${message}"`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });

    const result = JSON.parse(response.text || "{}");

    if (!result.is_safe) {
      return NextResponse.json(
        {
          blocked: true,
          reason:
            "To keep this sanctuary peaceful and respectful, please avoid real names, harsh language, or anything harmful.",
        },
        { status: 400 }
      );
    }

    const finalReflection = hasFreeReflection
      ? result.reflection
      : "Your words have been released into the quiet sky. Unlock Sanctuary Pass for custom Keeper reflections and serene environments.";

    const newLanternData = {
      recipient: (recipient || "To the night sky").trim().slice(0, 40),
      message: message.trim().slice(0, 280),
      reflection: finalReflection,
      resonance: 1,
      x: Math.floor(Math.random() * 76) + 12,
      y: Math.floor(Math.random() * 62) + 14,
      world: world || "lanterns",
    };

    if (!keepInSky) {
      return NextResponse.json({
        lantern: { id: Date.now().toString(), ...newLanternData },
      });
    }

    const { data, error } = await supabase
      .from("lanterns")
      .insert([newLanternData])
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ lantern: data });
  } catch (err) {
    console.error("POST /api/lantern error:", err);
    return NextResponse.json(
      { error: "Something went wrong releasing your lantern." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const { id, currentResonance } = await req.json();
  const { error } = await supabase
    .from("lanterns")
    .update({ resonance: currentResonance + 1 })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}