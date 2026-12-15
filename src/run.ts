/**
 * Usage:
 *   tsx src/run.ts prepare [--slot N]   research + write + render one post into posts/<id>/
 *   tsx src/run.ts publish <posts/id>   post that folder's slides to Instagram
 *   tsx src/run.ts --dry-run [--slot N] prepare only, to preview locally
 *
 * The GitHub workflow runs `prepare`, pushes the PNGs so they get a public URL,
 * then runs `publish`.
 */
import { readFile, writeFile, appendFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { SLOT_PLAN, PUBLIC_IMAGE_BASE_URL, type Category } from "./config.js";
import { generatePost, type Post } from "./generate.js";
import { renderPost } from "./render.js";
import { publishCarousel } from "./publish.js";

const HISTORY = "data/history.json";
type HistoryItem = { date: string; category: Category; topic: string; id: string; mediaId?: string };

async function loadHistory(): Promise<HistoryItem[]> {
  if (!existsSync(HISTORY)) return [];
  return JSON.parse(await readFile(HISTORY, "utf8"));
}
async function saveHistory(h: HistoryItem[]) {
  await mkdir("data", { recursive: true });
  await writeFile(HISTORY, JSON.stringify(h, null, 2));
}

/** Slot from the flag, else from the current hour in India (5 slots across the day). */
function pickSlot(args: string[]): number {
  const i = args.indexOf("--slot");
  if (i >= 0) return Number(args[i + 1]) % SLOT_PLAN.length;
  const istHour = (new Date().getUTCHours() + 5.5) % 24;
  const bounds = [11, 14, 17, 20]; // before 11 -> 0, before 14 -> 1, ...
  const slot = bounds.findIndex((b) => istHour < b);
  return slot === -1 ? 4 : slot;
}

function buildCaption(post: Post) {
  const tags = post.hashtags
    .slice(0, 25)
    .map((t) => "#" + t.replace(/^#/, "").replace(/\s+/g, ""))
    .join(" ");
  const sources = post.sources.length ? `\n\nSources: ${post.sources.slice(0, 3).join(" ")}` : "";
  return `${post.caption}${sources}\n\n${tags}`.slice(0, 2200);
}

async function prepare(args: string[]) {
  const slot = pickSlot(args);
  const category = SLOT_PLAN[slot];
  const history = await loadHistory();
  const recent = history.slice(-80).map((h) => h.topic);

  let post: Post | undefined;
  for (let attempt = 1; attempt <= 2 && !post; attempt++) {
    try {
      post = await generatePost(category, recent);
    } catch (e) {
      console.error(`Generation attempt ${attempt} failed:`, e);
      if (attempt === 2) throw e;
    }
  }
  if (!post) throw new Error("No post generated");

  const date = new Date().toISOString().slice(0, 10);
  const id = `${date}-${slot}-${category}`;
  const dir = path.join("posts", id);
  const files = await renderPost(post, dir);
  await writeFile(path.join(dir, "post.json"), JSON.stringify(post, null, 2));
  await writeFile(path.join(dir, "caption.txt"), buildCaption(post));

  history.push({ date, category, topic: post.topic, id });
  await saveHistory(history);

  console.log(`Prepared ${id}: "${post.hook}" (${files.length} slides) -> ${dir}`);
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `dir=${dir.replace(/\\/g, "/")}\n`);
  return dir;
}

async function publish(dir: string) {
  if (!PUBLIC_IMAGE_BASE_URL) throw new Error("PUBLIC_IMAGE_BASE_URL is not set");
  const post: Post = JSON.parse(await readFile(path.join(dir, "post.json"), "utf8"));
  const caption = await readFile(path.join(dir, "caption.txt"), "utf8");
  const count = post.slides.length + 2;
  const urls = Array.from(
    { length: count },
    (_, i) => `${PUBLIC_IMAGE_BASE_URL.replace(/\/$/, "")}/${dir.replace(/\\/g, "/")}/slide-${String(i + 1).padStart(2, "0")}.png`,
  );

  const mediaId = await publishCarousel(urls, caption);
  const history = await loadHistory();
  const item = history.find((h) => h.id === path.basename(dir));
  if (item) item.mediaId = mediaId;
  await saveHistory(history);
  console.log(`Published ${dir} as media ${mediaId}`);
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === "publish") await publish(rest[0]);
else if (cmd === "prepare") await prepare(rest);
else await prepare([cmd, ...rest].filter(Boolean)); // --dry-run / --slot
