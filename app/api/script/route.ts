import { NextResponse } from "next/server";
import { z } from "zod";
import { getOpenAI } from "@/lib/openai";

export const runtime = "nodejs";

const Body = z.object({ idea: z.string(), lengthSeconds: z.number(), voice: z.string().optional() });

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { idea, lengthSeconds } = Body.parse(body);

    const openai = getOpenAI();
    const sys = `You write tight, high-retention scripts for faceless YouTube shorts. Use 2-4 sentence hooks, punchy lines, and clean structure. Include natural pauses and line breaks. Avoid scene directions.`;
    const user = `Write a script for a faceless short video about: ${idea}. Target length: ~${lengthSeconds}s of speech at ~160 wpm. Output only the narration lines.`;

    const chat = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [ { role: "system", content: sys }, { role: "user", content: user } ],
      temperature: 0.7,
      max_tokens: 700
    });

    const script = chat.choices[0]?.message?.content?.trim() || "";
    return NextResponse.json({ script });
  } catch (e: any) {
    return new NextResponse(e.message || "Bad Request", { status: 400 });
  }
}
