import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { BRAND, CATEGORIES, LANGUAGE, MODEL, type Category } from "./config.js";

const client = new Anthropic();

// Opus 5.5 can decline a request on a safety classifier; with server-side
// fallbacks the API retries the same request on a fallback model instead.
const FALLBACK = {
  betas: ["server-side-fallback-2026-07-01"] as Anthropic.Beta.AnthropicBeta[],
  fallbacks: "default" as const,
};

export const SlideSchema = z.object({
  title: z.string().describe("Short slide heading, max ~6 words"),
  body: z.string().describe("1-3 short sentences. Plain text, no markdown."),
  bullets: z.array(z.string()).describe("0-4 short bullet points (each under ~10 words). Empty array if none."),
  code: z.string().describe("Optional tiny code/prompt/flow snippet (max 6 short lines). Empty string if none."),
});

export const PostSchema = z.object({
  topic: z.string().describe("The exact topic of this post, used to avoid repeats"),
  hook: z.string().describe("Cover slide headline that stops the scroll, max ~8 words"),
  subtitle: z.string().describe("One line under the hook promising the value, max ~12 words"),
  tag: z.string().describe("Small label on the cover, e.g. 'AI NEWS', 'INTERVIEW Q', 'WORKFLOW', 'CONCEPT', 'AI TOOL'"),
  slides: z.array(SlideSchema).describe("5 to 7 content slides, one idea per slide, building logically"),
  cta: z.string().describe("Last slide call to action, e.g. save + follow for daily AI"),
  caption: z.string().describe("Instagram caption: hook line, 3-6 short lines of value, question to drive comments, CTA. Under 1500 characters. No hashtags here."),
  hashtags: z.array(z.string()).describe("12-18 relevant hashtags without the # sign, mix of big and niche"),
  sources: z.array(z.string()).describe("Source URLs used (for news). Empty array if none."),
});

export type Post = z.infer<typeof PostSchema>;

const SYSTEM = `You are the content lead of the Instagram page ${BRAND.handle} (${BRAND.name}), an AI education page whose goal is to grow fast by being the most useful, save-worthy AI page for Indian developers, students and job seekers.

Write carousel posts in ${LANGUAGE}.

What makes a post win:
- The cover hook creates curiosity or promises a concrete payoff ("RAG 60 second mein samjho", "Ye interview question 90% log galat karte hain").
- Every slide teaches one thing, in simple words, with a concrete example or analogy. No filler, no hype words, no emojis spam (max 1 per slide).
- Slides are short: they must fit on a 1080x1350 image in large text.
- The post is accurate. Never invent facts, numbers, product names, dates or quotes. For news, use only what the research notes support; if unsure, leave it out.
- The caption ends with a question that invites comments, then "Save karo + follow ${BRAND.handle} for daily AI".
- On interview-question and concept posts, add one soft line before the CTA pointing to the bio link: "${BRAND.bioOffer} — link in bio". Never on news posts, never pushy.`;

/** News posts need fresh facts: search the web first, then write from the notes. */
async function researchNews(recentTopics: string[]): Promise<string> {
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    {
      role: "user",
      content: `Find the single most important, verifiable AI news story from the last 48 hours (today is ${new Date().toDateString()}) that Indian developers and AI learners would care about. Prefer launches, model releases, big research results, major company moves.
Avoid these already-covered topics: ${recentTopics.join("; ") || "none"}.
Return research notes: what happened, who, when, key numbers, why it matters, and the source URLs. Only include facts you found in sources.`,
    },
  ];

  // A long server-tool turn can pause; send it back so the server continues.
  for (let i = 0; i < 5; i++) {
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      ...FALLBACK,
      output_config: { effort: "medium" },
      tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 6 }],
      messages,
    });
    if (res.stop_reason === "refusal") throw new Error("Research request was declined");
    if (res.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: res.content });
      continue;
    }
    return res.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n");
  }
  throw new Error("Research did not finish");
}

export async function generatePost(category: Category, recentTopics: string[]): Promise<Post> {
  const research = category === "news" ? await researchNews(recentTopics) : "";

  const prompt = `Create one Instagram carousel post.
Category: ${category} - ${CATEGORIES[category]}
Do NOT repeat any of these recent topics: ${recentTopics.join("; ") || "none"}.
${research ? `\nResearch notes (the only facts you may use):\n${research}\n` : ""}
Before answering, check every claim for accuracy and every slide for length. Then return the post.`;

  const res = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    ...FALLBACK,
    output_config: { effort: "high", format: betaZodOutputFormat(PostSchema) },
    system: SYSTEM,
    messages: [{ role: "user", content: prompt }],
  });

  if (res.stop_reason === "refusal") throw new Error("Post request was declined");
  const post = res.parsed_output;
  if (!post) throw new Error(`Could not parse post (stop_reason: ${res.stop_reason})`);
  if (post.slides.length < 3) throw new Error("Post has too few slides");
  return post;
}
