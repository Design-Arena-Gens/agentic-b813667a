"use client";

import { useMemo, useRef, useState } from "react";
import { z } from "zod";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";

const IdeaSchema = z.object({
  niche: z.string().min(2),
  lengthSeconds: z.number().min(10).max(600),
  style: z.string().min(2)
});

const ScriptSchema = z.object({
  idea: z.string().min(6),
  lengthSeconds: z.number().min(10).max(600),
  voice: z.string().default("alloy"),
});

async function postJSON<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export default function Creator() {
  const [niche, setNiche] = useState("Tech myths");
  const [style, setStyle] = useState("Educational, fast-paced");
  const [lengthSeconds, setLengthSeconds] = useState(60);

  const [idea, setIdea] = useState("");
  const [script, setScript] = useState("");
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  const [busy, setBusy] = useState<string | null>(null);

  const ffmpegRef = useRef<FFmpeg>();
  const [ffmpegReady, setFfmpegReady] = useState(false);

  async function ensureFFmpeg() {
    if (ffmpegRef.current) return;
    const ffmpeg = new FFmpeg();
    const baseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/";
    await ffmpeg.load({
      coreURL: await toBlobURL(baseURL + "ffmpeg-core.js", "text/javascript"),
      wasmURL: await toBlobURL(baseURL + "ffmpeg-core.wasm", "application/wasm")
    });
    ffmpegRef.current = ffmpeg as unknown as FFmpeg;
    setFfmpegReady(true);
  }

  async function handleGenerateIdeas() {
    try {
      setBusy("Generating ideas");
      const payload = IdeaSchema.parse({ niche, lengthSeconds, style });
      const data = await postJSON<{ ideas: string[] }>("/api/ideas", payload);
      setIdea(data.ideas[0] || "");
    } catch (e: any) {
      alert(e.message || "Failed to generate idea");
    } finally { setBusy(null); }
  }

  async function handleGenerateScript() {
    try {
      setBusy("Writing script");
      const payload = ScriptSchema.parse({ idea: idea || niche, lengthSeconds, voice: "alloy" });
      const data = await postJSON<{ script: string }>("/api/script", payload);
      setScript(data.script);
    } catch (e: any) {
      alert(e.message || "Failed to generate script");
    } finally { setBusy(null); }
  }

  async function handleTTS() {
    try {
      setBusy("Synthesizing speech");
      const res = await fetch("/api/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: script || idea || niche, voice: "alloy" }) });
      if (!res.ok) throw new Error(await res.text());
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);
    } catch (e: any) {
      alert(e.message || "Failed to synthesize");
    } finally { setBusy(null); }
  }

  function drawGradientToCanvas(width: number, height: number): Promise<Blob> {
    return new Promise((resolve) => {
      const canvas = document.createElement("canvas");
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext("2d")!;
      const g = ctx.createLinearGradient(0, 0, width, height);
      g.addColorStop(0, "#1b244a");
      g.addColorStop(0.5, "#5a46ff");
      g.addColorStop(1, "#19e3a6");
      ctx.fillStyle = g; ctx.fillRect(0, 0, width, height);

      // subtle vignette
      const rad = ctx.createRadialGradient(width/2, height/2, Math.min(width,height)/3, width/2, height/2, Math.max(width,height)/1.1);
      rad.addColorStop(0, "rgba(0,0,0,0)");
      rad.addColorStop(1, "rgba(0,0,0,0.35)");
      ctx.fillStyle = rad; ctx.fillRect(0,0,width,height);

      canvas.toBlob((b) => resolve(b!), "image/png");
    });
  }

  async function handleAssemble() {
    if (!audioUrl) { alert("Synthesize audio first"); return; }
    try {
      setBusy("Assembling video");
      await ensureFFmpeg();
      const ffmpeg = ffmpegRef.current!;

      const audioData = await fetchFile(audioUrl);
      await ffmpeg.writeFile("voice.mp3", audioData);

      const bgBlob = await drawGradientToCanvas(1280, 720);
      const bgData = new Uint8Array(await bgBlob.arrayBuffer());
      await ffmpeg.writeFile("bg.png", bgData);

      // Probe audio duration to set video length
      await ffmpeg.exec(["-i", "voice.mp3"]); // populate ffprobe-like logs

      // Build a simple still-image video with audio
      const args = [
        "-loop", "1", "-framerate", "30", "-t", "3600", "-i", "bg.png",
        "-i", "voice.mp3",
        "-c:v", "libx264", "-preset", "veryfast", "-tune", "stillimage",
        "-c:a", "aac", "-b:a", "192k",
        "-shortest", "-pix_fmt", "yuv420p",
        "output.mp4"
      ];

      await ffmpeg.exec(args);
      const data = await ffmpeg.readFile("output.mp4");
      const blob = new Blob([data as Uint8Array], { type: "video/mp4" });
      const url = URL.createObjectURL(blob);
      setVideoUrl(url);
    } catch (e: any) {
      alert(e.message || "Failed to assemble video");
    } finally { setBusy(null); }
  }

  const busyUI = useMemo(() => busy ? (<span className="row"><span className="spinner" />{busy}</span>) : null, [busy]);

  return (
    <div className="grid">
      <section className="card">
        <div className="row" style={{justifyContent:"space-between"}}>
          <span className="badge">Automation Flow</span>
          {busyUI}
        </div>
        <div style={{height:8}} />
        <label className="label">Niche / Topic</label>
        <input className="input" value={niche} onChange={(e)=>setNiche(e.target.value)} placeholder="e.g. Finance facts"/>
        <div style={{height:8}} />
        <label className="label">Style</label>
        <input className="input" value={style} onChange={(e)=>setStyle(e.target.value)} placeholder="e.g. Dramatic, listicle"/>
        <div style={{height:8}} />
        <div className="row">
          <div style={{flex:1}}>
            <label className="label">Length (seconds)</label>
            <input className="input" type="number" min={10} max={600} value={lengthSeconds} onChange={(e)=>setLengthSeconds(Number(e.target.value))} />
          </div>
          <button className="button" onClick={handleGenerateIdeas} disabled={!!busy}>Generate Idea</button>
        </div>
        <div style={{height:8}} />
        <label className="label">Selected Idea</label>
        <textarea rows={3} value={idea} onChange={(e)=>setIdea(e.target.value)} />
        <div style={{height:8}} />
        <div className="row">
          <button className="button" onClick={handleGenerateScript} disabled={!!busy}>Write Script</button>
          <button className="button secondary" onClick={handleTTS} disabled={!!busy || !script}>TTS</button>
          <button className="button" onClick={handleAssemble} disabled={!!busy || !audioUrl}>Assemble Video</button>
        </div>
      </section>

      <section className="card">
        <div className="row" style={{justifyContent:"space-between"}}>
          <span className="badge">Outputs</span>
          {!ffmpegReady ? <button className="button secondary" onClick={ensureFFmpeg}>Load FFmpeg</button> : <small className="muted">FFmpeg ready</small>}
        </div>
        <div style={{height:8}} />
        <label className="label">Script</label>
        <div className="code" style={{minHeight:120}}>{script || "(Your script will appear here)"}</div>
        <div style={{height:12}} />
        <div className="media">
          <div style={{flex:1}}>
            <label className="label">Voiceover</label>
            {audioUrl ? <audio controls src={audioUrl} /> : <small className="muted">No audio yet</small>}
          </div>
          <div style={{flex:1}}>
            <label className="label">Video</label>
            {videoUrl ? (
              <div>
                <video controls src={videoUrl} />
                <div style={{height:8}} />
                <a className="button secondary" href={videoUrl} download="video.mp4">Download MP4</a>
              </div>
            ) : <small className="muted">No video yet</small>}
          </div>
        </div>
      </section>
    </div>
  );
}
