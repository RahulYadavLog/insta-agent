import "dotenv/config";

/** Your brand. Change these and every slide changes with them. */
export const BRAND = {
  handle: process.env.IG_HANDLE || "@nexo_ra1111",
  name: process.env.BRAND_NAME || "Nexora",
  // Mentioned in captions as "link in bio" (your premium AI resources)
  bioOffer: process.env.BIO_OFFER || "AI Engineering Mastery: 48 PDFs + 500 interview Q&A",
  // Slide colours
  bg: "#0B0F1A",
  card: "#131A2B",
  accent: "#7C5CFF",
  accent2: "#22D3EE",
  text: "#F5F7FF",
  muted: "#9AA4BF",
};

/**
 * What gets posted in each daily slot. The GitHub workflow runs once per slot
 * (5 times a day); the slot number picks the category, so every day has a mix.
 */
export const CATEGORIES = {
  news: "Latest AI news of the last 24-48 hours, explained simply: what happened and why it matters to developers / job seekers",
  concept: "Explain one core AI/LLM concept clearly (e.g. RAG, embeddings, vector databases, fine-tuning vs RAG, tokens, context window, agents, MCP, evals, hallucination, quantization)",
  interview: "One AI/ML/GenAI interview question with a crisp model answer, common mistakes, and a follow-up question interviewers ask",
  workflow: "A practical, step-by-step AI workflow or automation people can build today (e.g. RAG chatbot pipeline, AI agent for email, n8n + LLM flow), with the tools at each step",
  tools: "A practical AI tool, prompt technique or productivity tip, with a concrete before/after example",
} as const;

export type Category = keyof typeof CATEGORIES;

export const SLOT_PLAN: Category[] = ["news", "concept", "interview", "workflow", "tools"];

export const LANGUAGE =
  process.env.POST_LANGUAGE ||
  "Hinglish (Hindi written in Roman script mixed with English technical terms), the way Indian tech creators talk";

export const MODEL = process.env.CLAUDE_MODEL || "claude-sonnet-5-5";

export const IG = {
  apiVersion: process.env.IG_API_VERSION || "v25.0",
  userId: process.env.IG_USER_ID || "",
  token: process.env.IG_ACCESS_TOKEN || "",
};

/** Where rendered PNGs are publicly reachable (Instagram downloads them from here). */
export const PUBLIC_IMAGE_BASE_URL = process.env.PUBLIC_IMAGE_BASE_URL || "";
