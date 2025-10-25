import { NextResponse } from "next/server";
import { z } from "zod";
import { getOpenAI } from "@/lib/openai";

export const runtime = "nodejs";

const AllowedVoices = ["alloy", "echo", "fable", "onyx", "nova", "shimmer"] as const;
const Body = z.object({
  text: z.string().min(1),
  voice: z.enum(AllowedVoices).default("alloy")
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { text, voice } = Body.parse(body);

    const openai = getOpenAI();
    const tts = await openai.audio.speech.create({
      model: "gpt-4o-mini-tts",
      voice,
      input: text
    });

    const buf = Buffer.from(await tts.arrayBuffer());
    return new NextResponse(buf, { headers: { "Content-Type": "audio/mpeg" } });
  } catch (e: any) {
    return new NextResponse(e.message || "Bad Request", { status: 400 });
  }
}
