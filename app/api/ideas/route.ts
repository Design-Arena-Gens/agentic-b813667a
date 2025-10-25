import { NextResponse } from "next/server";
import { z } from "zod";
import { getOpenAI } from "@/lib/openai";

export const runtime = "nodejs";

const Body = z.object({ niche: z.string(), style: z.string(), lengthSeconds: z.number() });

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { niche, style, lengthSeconds } = Body.parse(body);

    const openai = getOpenAI();
    const prompt = `You are an expert YouTube script ideator for faceless channels. Generate 5 concise, catchy short-video ideas (titles) for the niche: ${niche}. Tone/style: ${style}. Target length: ~${lengthSeconds}s. Avoid clickbait, avoid quotes, number the list 1-5.`;

    const chat = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "You generate short, viral, faceless YouTube ideas only." },
        { role: "user", content: prompt }
      ],
      temperature: 0.8,
      max_tokens: 220
    });

    const text = chat.choices[0]?.message?.content || "1) Idea\n2) Idea\n3) Idea\n4) Idea\n5) Idea";
    const ideas = text
      .split(/\n+/)
      .map((l) => l.replace(/^\s*\d+[\).:-]\s*/, "").trim())
      .filter(Boolean);

    return NextResponse.json({ ideas });
  } catch (e: any) {
    return new NextResponse(e.message || "Bad Request", { status: 400 });
  }
}
