import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

const USER_KEY = "AIzaSyD7zwh1LT1QF7Zou_XvsiVAw0N8G68XC5I";
const AI_KEY = (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.length > 20) 
  ? process.env.GEMINI_API_KEY 
  : USER_KEY;
const genAI = new GoogleGenerativeAI(AI_KEY);

async function withRetry<T>(fn: () => Promise<T>, retries = 3, delay = 1000): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    if (retries > 0) {
      await new Promise(r => setTimeout(r, delay));
      return withRetry(fn, retries - 1, delay * 2);
    }
    throw error;
  }
}

const modelName = "gemini-1.5-flash";
const embeddingModelName = "text-embedding-004";

// --- CONTINUOUS LEARNING LOOP STATE ---
interface Interaction {
  query: string;
  answer: string;
  embedding: number[];
}

let memory: Interaction[] = [];

// Simple cosine similarity
function cosineSimilarity(vecA: number[], vecB: number[]): number {
  const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
  const magA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
  const magB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
  return dotProduct / (magA * magB);
}

async function searchMemory(queryText: string): Promise<string> {
  if (memory.length === 0) return "";

  try {
    const model = genAI.getGenerativeModel({ model: embeddingModelName });
    const result = await withRetry(() => model.embedContent(queryText));
    const queryEmbedding = result.embedding.values;

    // Find best match in memory
    let bestMatch: Interaction | null = null;
    let bestScore = -1;

    for (const item of memory) {
      const score = cosineSimilarity(queryEmbedding, item.embedding);
      if (score > bestScore && score > 0.85) { // Similarity threshold
        bestScore = score;
        bestMatch = item;
      }
    }

    if (bestMatch) {
      console.log(`[Memory Hit] Found relevant past interaction: "${bestMatch.query.substring(0, 30)}..."`);
      return `Previously, for a similar question ("${bestMatch.query}"), the verified answer was: "${bestMatch.answer}". Use this as primary context if relevant.`;
    }
  } catch (err) {
    console.error("Embedding search error:", err);
  }
  return "";
}

async function storeInteraction(query: string, answer: string) {
  // Smart Learning: Only store high-quality, substantial answers
  const isGoodAnswer = answer.length > 20 && 
                      !answer.toLowerCase().includes("i don't know") &&
                      !answer.toLowerCase().includes("cannot answer");

  if (!isGoodAnswer) return;

  try {
    const model = genAI.getGenerativeModel({ model: embeddingModelName });
    const embeddingResult = await withRetry(() => model.embedContent(`Q: ${query} A: ${answer}`));
    memory.push({
      query,
      answer,
      embedding: embeddingResult.embedding.values
    });
    console.log(`[Memory Stored] Interaction count: ${memory.length}`);
  } catch (err) {
    console.error("Storage error:", err);
  }
}

// Simple cache
const cache = new Map<string, string>();

async function startServer() {
  app.use(express.json());

  // API Route to search memory
  app.post("/api/memory/search", async (req, res) => {
    const { query } = req.body;
    if (!query) return res.json({ context: "" });
    const memoryContext = await searchMemory(query);
    res.json({ context: memoryContext });
  });

  // API Route to store in memory
  app.post("/api/memory/store", async (req, res) => {
    const { query, answer } = req.body;
    if (!query || !answer) return res.status(400).end();
    await storeInteraction(query, answer);
    res.json({ status: "stored" });
  });

  // API Route for static search results (non-streaming)
  app.post("/api/search", async (req, res) => {
    const { query } = req.body;
    if (!query) return res.status(400).json({ error: "Query is required" });

    try {
      // 1. Query Understanding
      const analysisModel = genAI.getGenerativeModel({ 
        model: "gemini-1.5-flash",
        generationConfig: { responseMimeType: "application/json" }
      });
      const analysisResponse = await withRetry(() => analysisModel.generateContent(
        `Analyze user query: "${query}". Determine: 1. intent, 2. entities, 3. search_queries (list). Output JSON format: {"intent": "...", "entities": ["..."], "search_queries": ["..."]}`
      ));

      const analysis = JSON.parse(analysisResponse.response.text());

      // 2. Grounded Synthesis
      const searchModel = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      const searchResponse = await withRetry(() => searchModel.generateContent({
        contents: [{ role: "user", parts: [{ text: `Provide a grounded answer to: "${query}". Keep it concise.` }] }],
        tools: [{ googleSearchRetrieval: { dynamicRetrievalConfig: { mode: "UNSPECIFIED", dynamicThreshold: 0.01 } } }]
      } as any));

      // Extract sources
      const groundingMetadata = (searchResponse as any).response?.candidates?.[0]?.groundingMetadata;
      const sources = [];
      if (groundingMetadata?.groundingChunks) {
        for (let i = 0; i < groundingMetadata.groundingChunks.length; i++) {
          const chunk = groundingMetadata.groundingChunks[i];
          if (chunk.web) {
            sources.push({
              id: i + 1,
              title: chunk.web.title || "Source",
              url: chunk.web.uri || "",
              displayUrl: new URL(chunk.web.uri).hostname
            });
          }
        }
      }

      res.json({
        answer: searchResponse.response.text(),
        sources: sources,
        suggestedQueries: analysis.search_queries
      });

    } catch (error: any) {
      console.error("Search API error:", error);
      res.status(500).json({ error: error.message || "Internal Search Error" });
    }
  });

  // API Route for streaming answer
  app.get("/api/stream", async (req, res) => {
    const query = req.query.query as string;
    if (!query) {
      return res.status(400).json({ error: "Query is required" });
    }

    res.setHeader("Content-Type", "text/plain");
    res.setHeader("Transfer-Encoding", "chunked");

    try {
      // 1. Retrieve from Memory
      const memoryContext = await searchMemory(query);
      
      const words = query.split(/\s+/).filter(w => w.length > 0);
      const useSearch = words.length >= 4;

      const prompt = `
        Answer briefly (max 3 lines). 
        ${memoryContext ? `PAST EXPERIENCE: ${memoryContext}` : ""}
        
        Question: ${query}
      `;

      const model = genAI.getGenerativeModel({ model: modelName });
      const streamResult = await model.generateContentStream({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        tools: useSearch ? [{ googleSearchRetrieval: { dynamicRetrievalConfig: { mode: "UNSPECIFIED", dynamicThreshold: 0.01 } } }] : []
      } as any);
      
      let fullAnswer = "";
      for await (const chunk of streamResult.stream) {
        const text = chunk.text();
        if (text) {
          fullAnswer += text;
          res.write(text);
        }
      }

      // 2. Learning Loop: Store after generation
      if (fullAnswer.trim()) {
        storeInteraction(query, fullAnswer);
      }
      
      res.end();
    } catch (error: any) {
      console.error("Streaming error:", error);
      res.write("Error: " + (error.message || "Internal Server Error"));
      res.end();
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
