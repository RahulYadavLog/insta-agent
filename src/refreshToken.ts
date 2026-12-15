/**
 * Refreshes the 60-day Instagram token. In GitHub Actions the new token is
 * masked in logs and written to a temp file the workflow stores as the
 * IG_ACCESS_TOKEN secret; locally it is written back into .env.
 */
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { refreshToken } from "./publish.js";

const { token, expiresInDays } = await refreshToken();

if (process.env.GITHUB_ACTIONS) {
  console.log(`::add-mask::${token}`);
  await writeFile(process.env.RUNNER_TEMP + "/ig_token", token);
} else if (existsSync(".env")) {
  const env = await readFile(".env", "utf8");
  await writeFile(".env", env.replace(/^IG_ACCESS_TOKEN=.*$/m, `IG_ACCESS_TOKEN=${token}`));
}
console.log(`Token refreshed, valid for ${expiresInDays} more days.`);
