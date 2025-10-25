# Faceless YouTube Automation

Create ideas, scripts, synthesize voice with OpenAI, and assemble an MP4 client‑side using ffmpeg.wasm.

## Setup

1. Create `.env.local` with:

```
OPENAI_API_KEY=your_key_here
```

2. Install and run

```
npm i
npm run dev
```

## Build

```
npm run build
```

## Deploy (Vercel)

```
vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-b813667a
```

Then verify:

```
curl https://agentic-b813667a.vercel.app
```
