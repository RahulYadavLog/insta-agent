import { IG } from "./config.js";

/**
 * Publishes a carousel through the official Instagram API (Instagram Login
 * flavour: graph.instagram.com, needs a Professional account, no Facebook Page).
 * Flow: one container per image -> one CAROUSEL container -> media_publish.
 */
const base = () => `https://graph.instagram.com/${IG.apiVersion}`;

async function call(pathname: string, params: Record<string, string>, method: "GET" | "POST" = "POST") {
  const body = new URLSearchParams({ ...params, access_token: IG.token });
  const url = method === "GET" ? `${base()}${pathname}?${body}` : `${base()}${pathname}`;
  const res = await fetch(url, method === "GET" ? {} : { method, body });
  const json = (await res.json()) as Record<string, any>;
  if (!res.ok || json.error) {
    throw new Error(`Instagram API ${pathname}: ${JSON.stringify(json.error ?? json)}`);
  }
  return json;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Instagram processes uploads asynchronously; wait until a container is FINISHED. */
async function waitReady(containerId: string) {
  for (let i = 0; i < 30; i++) {
    const { status_code } = await call(`/${containerId}`, { fields: "status_code" }, "GET");
    if (status_code === "FINISHED") return;
    if (status_code === "ERROR" || status_code === "EXPIRED") {
      throw new Error(`Container ${containerId} failed: ${status_code}`);
    }
    await sleep(5000);
  }
  throw new Error(`Container ${containerId} not ready in time`);
}

export async function publishCarousel(imageUrls: string[], caption: string): Promise<string> {
  if (!IG.token || !IG.userId) throw new Error("IG_ACCESS_TOKEN / IG_USER_ID missing");
  if (imageUrls.length < 2 || imageUrls.length > 10) {
    throw new Error(`A carousel needs 2-10 images, got ${imageUrls.length}`);
  }

  const children: string[] = [];
  for (const image_url of imageUrls) {
    const { id } = await call(`/${IG.userId}/media`, { image_url, is_carousel_item: "true" });
    children.push(id);
  }
  for (const id of children) await waitReady(id);

  const { id: carouselId } = await call(`/${IG.userId}/media`, {
    media_type: "CAROUSEL",
    children: children.join(","),
    caption,
  });
  await waitReady(carouselId);

  const { id: mediaId } = await call(`/${IG.userId}/media_publish`, { creation_id: carouselId });
  return mediaId;
}

/** Long-lived tokens last 60 days; refreshing gives a fresh 60 days. */
export async function refreshToken(): Promise<{ token: string; expiresInDays: number }> {
  const url = `https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(IG.token)}`;
  const res = await fetch(url);
  const json = (await res.json()) as Record<string, any>;
  if (!res.ok || json.error) throw new Error(`Token refresh failed: ${JSON.stringify(json.error ?? json)}`);
  return { token: json.access_token, expiresInDays: Math.round(json.expires_in / 86400) };
}
