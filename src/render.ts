import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { BRAND } from "./config.js";
import type { Post } from "./generate.js";

const W = 1080;
const H = 1350; // 4:5, the tallest Instagram feed format

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const css = `
@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;800&family=JetBrains+Mono:wght@500&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
body{width:${W}px;height:${H}px;background:${BRAND.bg};color:${BRAND.text};font-family:Poppins,'Segoe UI',sans-serif;overflow:hidden;position:relative}
.glow{position:absolute;width:900px;height:900px;border-radius:50%;filter:blur(140px);opacity:.35}
.g1{background:${BRAND.accent};top:-420px;right:-380px}
.g2{background:${BRAND.accent2};bottom:-520px;left:-420px;opacity:.22}
.wrap{position:relative;height:100%;padding:96px 88px 120px;display:flex;flex-direction:column}
.top{display:flex;justify-content:space-between;align-items:center;color:${BRAND.muted};font-size:28px;font-weight:600}
.pill{background:linear-gradient(90deg,${BRAND.accent},${BRAND.accent2});color:#fff;padding:12px 26px;border-radius:999px;font-size:26px;letter-spacing:2px}
.foot{position:absolute;left:88px;right:88px;bottom:56px;display:flex;justify-content:space-between;color:${BRAND.muted};font-size:26px}
.num{font-size:120px;font-weight:800;line-height:1;background:linear-gradient(90deg,${BRAND.accent},${BRAND.accent2});-webkit-background-clip:text;color:transparent;margin-top:70px}
h1{font-size:96px;line-height:1.08;font-weight:800;margin-top:auto}
h1 span{background:linear-gradient(90deg,${BRAND.accent},${BRAND.accent2});-webkit-background-clip:text;color:transparent}
.sub{font-size:40px;color:${BRAND.muted};margin-top:36px;line-height:1.35}
.swipe{margin-top:auto;font-size:32px;font-weight:600;color:${BRAND.accent2}}
h2{font-size:66px;line-height:1.12;font-weight:800;margin-top:28px}
.body{font-size:40px;line-height:1.45;margin-top:36px;color:#DDE3F5}
ul{list-style:none;margin-top:36px}
li{font-size:37px;line-height:1.35;margin-bottom:22px;padding-left:52px;position:relative}
li:before{content:"";position:absolute;left:0;top:14px;width:24px;height:24px;border-radius:7px;background:linear-gradient(135deg,${BRAND.accent},${BRAND.accent2})}
pre{margin-top:36px;background:${BRAND.card};border:2px solid #24304d;border-radius:24px;padding:30px 34px;font-family:'JetBrains Mono',Consolas,monospace;font-size:29px;line-height:1.5;white-space:pre-wrap;color:#C9D4FF}
.cta h2{font-size:84px;margin-top:auto}
.cta .body{font-size:44px}
.handle{margin-top:56px;font-size:52px;font-weight:800;color:${BRAND.accent2}}
`;

const page = (inner: string, n: number, total: number) => `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head>
<body><div class="glow g1"></div><div class="glow g2"></div>
<div class="wrap">${inner}</div>
<div class="foot"><span>${esc(BRAND.handle)}</span><span>${n}/${total}</span></div></body></html>`;

/** Highlight the last 2 words of the hook in the gradient colour. */
function hookHtml(hook: string) {
  const words = hook.split(" ");
  if (words.length < 4) return esc(hook);
  return `${esc(words.slice(0, -2).join(" "))} <span>${esc(words.slice(-2).join(" "))}</span>`;
}

export function slidesHtml(post: Post): string[] {
  const total = post.slides.length + 2;
  const out: string[] = [];

  out.push(
    page(
      `<div class="top"><span class="pill">${esc(post.tag.toUpperCase())}</span><span>${esc(BRAND.name)}</span></div>
       <h1>${hookHtml(post.hook)}</h1>
       <div class="sub">${esc(post.subtitle)}</div>
       <div class="swipe" style="margin-top:80px">Swipe karo →</div>`,
      1,
      total,
    ),
  );

  post.slides.forEach((s, i) => {
    const bullets = s.bullets.filter(Boolean);
    out.push(
      page(
        `<div class="top"><span>${esc(post.tag.toUpperCase())}</span><span>${esc(BRAND.name)}</span></div>
         <div class="num">${String(i + 1).padStart(2, "0")}</div>
         <h2>${esc(s.title)}</h2>
         ${s.body ? `<div class="body">${esc(s.body)}</div>` : ""}
         ${bullets.length ? `<ul>${bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}
         ${s.code.trim() ? `<pre>${esc(s.code.trim())}</pre>` : ""}`,
        i + 2,
        total,
      ),
    );
  });

  out.push(
    page(
      `<div class="top"><span class="pill">SAVE THIS</span><span>${esc(BRAND.name)}</span></div>
       <div class="cta" style="display:flex;flex-direction:column;height:100%">
         <h2>${esc(post.cta)}</h2>
         <div class="body">Roz AI ke posts: news, concepts, interview questions aur workflows.</div>
         <div class="handle">Follow ${esc(BRAND.handle)}</div>
       </div>`,
      total,
      total,
    ),
  );
  return out;
}

/**
 * Renders every slide to PNG. If text overflows a slide, the font is shrunk
 * step by step until it fits, so long slides never get cut off.
 */
export async function renderPost(post: Post, outDir: string): Promise<string[]> {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch();
  const files: string[] = [];
  try {
    const pg = await browser.newPage({ viewport: { width: W, height: H } });
    const htmls = slidesHtml(post);
    for (let i = 0; i < htmls.length; i++) {
      await pg.setContent(htmls[i], { waitUntil: "networkidle" });
      await pg.evaluate(() => document.fonts.ready);
      for (let scale = 1; scale > 0.6; scale -= 0.05) {
        const overflow = await pg.evaluate(() => {
          const w = document.querySelector(".wrap") as HTMLElement;
          return w.scrollHeight > w.clientHeight;
        });
        if (!overflow) break;
        await pg.evaluate(
          ([s, h]) => {
            const w = document.querySelector(".wrap") as HTMLElement;
            w.style.zoom = String(s);
            w.style.height = `${h / s}px`; // keep the zoomed box full-height
          },
          [scale - 0.05, H] as const,
        );
      }
      const file = path.join(outDir, `slide-${String(i + 1).padStart(2, "0")}.png`);
      await pg.screenshot({ path: file, type: "png" });
      files.push(file);
    }
  } finally {
    await browser.close();
  }
  return files;
}
