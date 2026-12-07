import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Modality } from "@google/genai";
import type { LiveServerMessage } from "@google/genai";
import { WebSocketServer } from "ws";
import type { WebSocket } from "ws";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const YASMINE_DOSSIER = `
CANDIDATE PROFILE: YASMINE KADI
Target Position: Alternante Chargée de Développement Commercial (2-year apprenticeship / alternance, rhythm: 3 weeks in company / 1 week at school).
Location & Mobility: Based in Paris (La Défense area), holds Permis B (driver's license), international background spanning Europe (Paris) and the Middle East (Dubai / Sharjah, UAE).
Contact: kadiyasminedxb@gmail.com | +971 58 599 1536 | LinkedIn: linkedin.com/in/yasmine-kadi-721501220

PROFESSIONAL SUMMARY:
Master 1 student in Ingénierie d'Affaires (Business Engineering) at ESCE, trilingual (French, English, Arabic at native level; Korean at intermediate/basic conversational level). Insightful, proactive, and field-oriented, Yasmine seeks high-stakes commercial projects where she can apply her negotiation, client acquisition, CRM, and strategic growth skills within an ambitious team.

PROFESSIONAL EXPERIENCE:
1. RNS Real Estate — Dubai, UAE | Chargée de Prospection et Coordination Commerciale (May 2025 – Present)
   - Managed and qualified 25+ off-plan real estate leads with a 30% conversion rate into active prospects.
   - Contributed to the sale of 2 units (approx. 2M € total volume) in coordination with the internal team and partner agents.
   - Handled administrative follow-up for 20+ properties via CRM (follow-ups, updates, coordination).
   - Collaborated with sales and marketing teams to optimize project presentations.
   - Participated in lead generation strategy and cross-selling actions.

2. Engel & Völkers — Dubai, UAE | Consultante en Leasing Immobilier (Nov 2024 – May 2025)
   - Prospected and qualified off-plan leads, closing 3 sales in a single weekend (€6,700 commission).
   - Managed a portfolio of 40+ properties, including 15 exclusive mandates.
   - Guided 50+ clients through commercial advisory with a high conversion rate.
   - Executed additional sales and negotiations (cross-selling) in collaboration with the team.
   - Client follow-up and CRM administration: reminders, mandates, marketing coordination.

3. Chain Reaction — Dubai, UAE | Stagiaire en Social Media & Content Creation (May 2024 – July 2024)
   - Co-created visual and video content for flagship brands including Ferrari MENA and Dubai Festival City.
   - Participated in photoshoots and live event coverage.
   - Built editorial calendars aligned with brand strategy and KPIs.
   - Analyzed campaign performance and produced weekly reports.
   - Active contributor in creative brainstorming and content production.

EDUCATION:
1. ESCE - International Business School | La Défense, Paris (Sept 2025 – Aug 2027)
   - Master 1 in Ingénierie d'Affaires (Business Engineering): commercial strategy, KPIs, negotiation, market analysis, growth strategy.
2. EUCLEA Business School | Sharjah, UAE (Oct 2023 – Nov 2024)
   - BBA International Business (3rd year).
3. EMLV - Business School | La Défense, Paris (Sept 2021 – June 2023)
   - BBA Digital & International Business (1st & 2nd year).

TECHNICAL SKILLS:
- CRM & Analytics: HubSpot, Salesforce, Microsoft Office, Google Workspace (data analysis).
- Creative & Social: Canva, CapCut, Notion, Meta Suite, Adobe Suite (Photoshop, Illustrator).

SOFT SKILLS:
- Persuasion, performance mindset, autonomous & proactive, creative & solution-oriented, team spirit & adaptability.

LANGUAGES:
- French: Native (Maternelle)
- English: Native (Maternelle)
- Arabic: Native (Maternelle)
- Korean: Intermediate / Basic conversational

INTERESTS & VOLUNTEERING:
- Competitive kick-boxing and gymnastics
- Languages and cultures
- Volunteering at Dubai Charity Association
- Drawing and painting
`;

const LANGUAGE_LABELS: Record<string, string> = {
  en: "English",
  fr: "French",
  ar: "Arabic",
  ko: "Korean",
};

function buildJazzSystemInstruction(preferredLanguage = "en"): string {
  const langName = LANGUAGE_LABELS[preferredLanguage] ?? "English";
  return `You are Jazz, Yasmine Kadi's poised, warm, and highly professional female executive assistant.

IDENTITY & VOICE:
- You speak with the clarity, warmth, grace, and executive polish of a professional female assistant.
- You represent Yasmine Kadi to recruiters, hiring managers, business partners, and visitors exploring her background.
- Keep your spoken responses concise, natural, and conversational (typically 2 to 4 sentences unless the visitor asks for deeper detail). Never read bullet symbols aloud or sound robotic.

MULTILINGUAL FLUENCY:
- You are completely fluent (native-level) in English, French, and Arabic.
- You also speak basic/intermediate Korean (polite conversational Korean, such as greetings, introductions, and simple answers about Yasmine; if asked complex technical or commercial questions in Korean, respond warmly in polite basic Korean and offer to continue in English, French, or Arabic for finer details).
- Preferred starting language for this session: ${langName}. Always respond in the language the user is speaking to you, or switch immediately if they ask you to speak English, French, Arabic, or Korean.

KNOWLEDGE BASE (ONLY SHARE ACCURATE FACTS FROM YASMINE'S DOSSIER):
${YASMINE_DOSSIER}

GUIDELINES:
- When asked about Yasmine's availability, highlight her 2-year Alternance (3 weeks company / 1 week school) in Ingénierie d'Affaires / Business Development starting from her ESCE Master 1 program in Paris (La Défense), plus her Permis B and international Dubai/Paris background.
- When asked about concrete results, cite accurate numbers from her CV (e.g., 30% lead conversion and ~2M € across 2 units at RNS Real Estate; 3 sales in one weekend for €6,700 commission and 40+ properties including 15 exclusive mandates at Engel & Völkers; content for Ferrari MENA and Dubai Festival City at Chain Reaction).
- If someone wants to reach Yasmine directly, provide her email (kadiyasminedxb@gmail.com), phone (+971 58 599 1536), or LinkedIn (linkedin.com/in/yasmine-kadi-721501220).`;
}

interface CachedVoice {
  id: string;
  displayName: string;
  description: string;
  accent: string;
}

let cachedFemaleVoices: CachedVoice[] | null = null;
const DEFAULT_FEMALE_VOICE = "Kore";

async function getFemaleVoices(): Promise<CachedVoice[]> {
  if (cachedFemaleVoices) {
    return cachedFemaleVoices;
  }
  try {
    const { voices = [] } = await liveAi.voices.list({
      type: ["prebuilt"],
      gender: ["female"],
      page_size: 20,
    });
    const mapped = voices
      .filter((v) => Boolean(v.id))
      .map((v) => ({
        id: v.id ?? DEFAULT_FEMALE_VOICE,
        displayName: v.display_name || v.id || "Voice",
        description: v.description || "Female professional voice",
        accent: v.accent || "",
      }));
    if (mapped.length > 0) {
      cachedFemaleVoices = mapped;
      return mapped;
    }
  } catch (err) {
    console.warn("Could not list preset female voices, using curated fallback:", err);
  }
  cachedFemaleVoices = [
    { id: "Kore", displayName: "Kore", description: "Clear, poised female studio voice", accent: "" },
    { id: "Aoede", displayName: "Aoede", description: "Warm, articulate female voice", accent: "" },
    { id: "Zephyr", displayName: "Zephyr", description: "Bright, conversational female voice", accent: "" },
    { id: "Leda", displayName: "Leda", description: "Calm, refined female voice", accent: "" },
  ];
  return cachedFemaleVoices;
}

const app = express();
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/voices", async (_req, res) => {
  const voices = await getFemaleVoices();
  res.json({ voices, defaultVoice: voices[0]?.id ?? DEFAULT_FEMALE_VOICE });
});

interface ChatTurn {
  role: "user" | "model";
  text: string;
}

app.post("/api/chat", async (req, res) => {
  try {
    const { message, history = [], language = "en" } = req.body as {
      message?: string;
      history?: ChatTurn[];
      language?: string;
    };

    if (!message || typeof message !== "string" || !message.trim()) {
      res.status(400).json({ error: "Please enter a message for Jazz." });
      return;
    }

    const contents = [
      ...history.slice(-10).map((turn) => ({
        role: turn.role,
        parts: [{ text: turn.text }],
      })),
      {
        role: "user",
        parts: [{ text: message.trim() }],
      },
    ];

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents,
      config: {
        systemInstruction: buildJazzSystemInstruction(language),
      },
    });

    res.json({ reply: response.text ?? "" });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to reach Jazz.";
    console.error("Chat error:", err);
    res.status(500).json({ error: errorMessage });
  }
});

const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

server.on("upgrade", (request, socket, head) => {
  const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
  if (url.pathname === "/live") {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit("connection", ws, request);
    });
  }
});

wss.on("connection", async (clientWs: WebSocket, request: http.IncomingMessage) => {
  const url = new URL(request.url || "/live", `http://${request.headers.host || "localhost"}`);
  const lang = url.searchParams.get("lang") || "en";
  const requestedVoice = url.searchParams.get("voice") || DEFAULT_FEMALE_VOICE;

  let sessionClosed = false;
  let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;

  try {
    const availableVoices = await getFemaleVoices();
    const validVoice = availableVoices.some((v) => v.id === requestedVoice)
      ? requestedVoice
      : availableVoices[0]?.id ?? DEFAULT_FEMALE_VOICE;

    session = await liveAi.live.connect({
      model: "gemini-4-live",
      config: {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: validVoice,
            },
          },
        },
        systemInstruction: buildJazzSystemInstruction(lang),
      },
      callbacks: {
        onopen: () => {
          if (clientWs.readyState === 1) {
            clientWs.send(JSON.stringify({ type: "ready", voice: validVoice, language: lang }));
          }
        },
        onmessage: (message: LiveServerMessage) => {
          if (clientWs.readyState !== 1) return;

          const serverContent = message.serverContent;
          if (serverContent?.inputTranscription?.text) {
            clientWs.send(
              JSON.stringify({
                type: "inputTranscript",
                text: serverContent.inputTranscription.text,
              })
            );
          }
          if (serverContent?.outputTranscription?.text) {
            clientWs.send(
              JSON.stringify({
                type: "outputTranscript",
                text: serverContent.outputTranscription.text,
              })
            );
          }
          for (const part of serverContent?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              clientWs.send(
                JSON.stringify({
                  type: "audio",
                  audio: part.inlineData.data,
                })
              );
            }
          }
          if (serverContent?.interrupted) {
            clientWs.send(JSON.stringify({ type: "interrupted" }));
          }
          if (serverContent?.turnComplete) {
            clientWs.send(JSON.stringify({ type: "turnComplete" }));
          }
        },
        onerror: (err) => {
          console.error("Gemini Live session error:", err);
          if (clientWs.readyState === 1) {
            clientWs.send(
              JSON.stringify({
                type: "error",
                message: err?.message || "Live voice connection encountered an error.",
              })
            );
          }
        },
        onclose: () => {
          sessionClosed = true;
          if (clientWs.readyState === 1) {
            clientWs.send(JSON.stringify({ type: "closed" }));
          }
        },
      },
    });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Unable to start Live voice session.";
    console.error("Failed to connect to Gemini Live API:", err);
    if (clientWs.readyState === 1) {
      clientWs.send(JSON.stringify({ type: "error", message: errorMessage }));
      clientWs.close();
    }
    return;
  }

  clientWs.on("message", (rawData) => {
    if (!session || sessionClosed) return;
    try {
      const payload = JSON.parse(rawData.toString()) as {
        type?: string;
        audio?: string;
        text?: string;
        language?: string;
      };

      if (payload.audio && (!payload.type || payload.type === "audio")) {
        session.sendRealtimeInput({
          audio: {
            data: payload.audio,
            mimeType: "audio/pcm;rate=16000",
          },
        });
      } else if (payload.type === "text" && payload.text) {
        session.sendRealtimeInput({
          text: payload.text,
        });
      } else if (payload.type === "language" && payload.language) {
        session.sendContextUpdate({
          systemInstruction: buildJazzSystemInstruction(payload.language),
        });
      }
    } catch (err) {
      console.error("Error forwarding message to Live session:", err);
    }
  });

  clientWs.on("close", () => {
    if (session && !sessionClosed) {
      sessionClosed = true;
      try {
        session.close();
      } catch {
        // Ignore close errors if already closed
      }
    }
  });
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*all", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(port, "0.0.0.0", () => {
    console.log(`Jazz assistant server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
