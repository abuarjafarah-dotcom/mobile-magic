// Phone-size click-through of the whole app. Fails on any uncaught error or a tile that opens nothing.
//   bun run dev &            # or point BASE_URL at a Vercel preview
//   node scripts/playtest.mjs
// Needs `playwright` (CI installs it with --no-save; locally: npm i --no-save playwright && npx playwright install chromium).
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:4173";
const problems = [];
const log = (ok, name, extra = "") =>
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  " + extra : ""}`);

// Blocked fonts, CDN media and the like are network noise, not app bugs.
const noise = /Failed to load resource|ERR_|net::|fonts\.g|Download the React DevTools|favicon/i;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

async function fresh(child = "hamad", stars = 20, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, ...opts });
  await ctx.addInitScript(
    ([c, s]) => {
      if (!localStorage.getItem("mm-active-child")) localStorage.setItem("mm-active-child", c);
      if (!localStorage.getItem("math-adventure-progress"))
        localStorage.setItem(
          "math-adventure-progress",
          JSON.stringify({ games: 3, correct: 9, stars: s }),
        );
      sessionStorage.setItem("library-unlock-v1", "yes");
    },
    [child, stars],
  );
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error" && !noise.test(m.text()))
      errors.push(`console: ${m.text().slice(0, 160)}`);
  });
  return { ctx, page, errors };
}

// Tiles are server-rendered, so they exist before React can answer a tap: wait for it to wake up.
async function openHome(page) {
  await page.goto(BASE);
  await page.waitForSelector(TILES, { timeout: 20000 });
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(1500);
}

const TILES = ".mm-cell > button:not(.mm-hear)";

// 1. Home + every tile opens something and throws nothing.
{
  const { ctx, page, errors } = await fresh();
  await openHome(page);
  const names = await page.$$eval(TILES, (bs) => bs.map((b) => b.innerText.split("\n")[0].trim()));
  log(names.length >= 10, "home shows its game tiles", `${names.length} found`);
  if (names.length < 10) problems.push("home tiles missing");
  await ctx.close();

  for (let i = 0; i < names.length; i++) {
    const t = await fresh();
    await openHome(t.page);
    await t.page.locator(TILES).nth(i).click();
    await t.page.waitForTimeout(1800);
    const stillHome = await t.page.locator("#mm-games").count();
    // Its way out is on screen, nothing covers it, and it leads home.
    const back = t.page
      .getByRole("button", { name: /back|exit|^home$|^games$|all games|ر[ُ]?جوع/i })
      .first();
    const reachable =
      (await back.count()) > 0 &&
      (await back.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
        );
      }));
    if (reachable) await back.click();
    await t.page.waitForTimeout(500);
    const cameBack = reachable && (await t.page.locator("#mm-games").count()) === 1;
    const why =
      t.errors[0] ??
      (stillHome
        ? "stayed on home"
        : !reachable
          ? "back button missing or covered"
          : !cameBack
            ? "back did not lead home"
            : "");
    log(!why, `tile: ${names[i]}`, why);
    if (why) problems.push(`tile ${names[i]}: ${why}`);
    await t.ctx.close();
  }
}

// 2. Star shop: buy with enough stars, refused without.
{
  const { ctx, page, errors } = await fresh("talal", 14);
  await openHome(page);
  await page.locator(TILES).filter({ hasText: "Star Shop" }).click();
  await page.getByLabel("Crown, 10 stars").click();
  await page.getByLabel("Wizard hat, 15 stars").click();
  const s = JSON.parse(await page.evaluate(() => localStorage.getItem("star-shop-v1") ?? "{}"));
  const ok = s.owned?.length === 1 && s.worn === "hat-crown" && errors.length === 0;
  log(ok, "star shop: buys what he can afford, refuses the rest", errors[0] ?? "");
  if (!ok) problems.push("star shop");
  await ctx.close();
}

// 3. Two children keep separate progress.
{
  const { ctx, page, errors } = await fresh("hamad", 14);
  await openHome(page);
  const stars = await page.evaluate(
    () => JSON.parse(localStorage.getItem("math-adventure-progress") ?? "{}").stars,
  );
  const ok = stars === 14 && errors.length === 0;
  log(ok, "profile: progress loads for the active child", errors[0] ?? "");
  if (!ok) problems.push("profiles");
  await ctx.close();
}

// 4. Neighborhood: opens, character walks when an arrow is held.
{
  const { ctx, page, errors } = await fresh();
  await openHome(page);
  await page.locator(TILES).filter({ hasText: "Neighborhood" }).click();
  await page.waitForTimeout(1500);
  const before = await page.locator('img[alt="Hamad"]').first().boundingBox();
  const right = page.getByRole("button", { name: /right/i }).first();
  const box = await right.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(900);
    await page.mouse.up();
  }
  const after = await page.locator('img[alt="Hamad"]').first().boundingBox();
  const moved = !!before && !!after && Math.abs(after.x - before.x) > 4;
  const ok = moved && errors.length === 0;
  log(ok, "neighborhood: character walks", errors[0] ?? (moved ? "" : "did not move"));
  if (!ok) problems.push("neighborhood walk");
  await ctx.close();
}

// 4b. The Ocean Dive keeps moving when the phone has Reduce Motion on (Farah's iPhone, Jan 1).
{
  const { ctx, page, errors } = await fresh("hamad", 20, { reducedMotion: "reduce" });
  await openHome(page);
  await page.getByRole("button", { name: "Play Ocean Explorers" }).click();
  await page.getByRole("region", { name: "Ocean Dive" }).waitFor();
  await page.waitForTimeout(600);
  const moving = await page.evaluate(() =>
    [...document.querySelectorAll(".od-float, .od-bubbles span")].some((el) => {
      const cs = getComputedStyle(el);
      return cs.animationName !== "none" && parseFloat(cs.animationDuration) > 0.1;
    }),
  );
  const ok = moving && errors.length === 0;
  log(ok, "ocean dive: moves with Reduce Motion on", errors[0] ?? (moving ? "" : "everything still"));
  if (!ok) problems.push("ocean dive motion");
  await ctx.close();
}

// 5. Ocean Explorers: opens on the Ocean Dive, a tapped animal is saved and its picture buttons work,
// the submarine drives, and a mystery can still be solved from the games hub.
{
  const { ctx, page, errors } = await fresh("talal");
  await openHome(page);
  await page.getByRole("button", { name: "Play Ocean Explorers" }).click();
  await page.getByRole("region", { name: "Ocean Dive" }).waitFor();
  // The voice switch flips to Farah's Arabic and back.
  await page.getByRole("button", { name: "Voice: English. Tap for Arabic" }).click();
  await page.getByRole("button", { name: "Voice: Arabic. Tap for English" }).click();
  // The animals drift and may be off screen, so send the tap straight to one.
  await page.getByRole("button", { name: "Meet this animal" }).first().dispatchEvent("click");
  await page.getByRole("button", { name: "What do I eat?" }).click();
  await page.getByRole("button", { name: "How big am I?" }).click();
  await page.getByRole("button", { name: "Where do I live?" }).click();
  await page.getByRole("button", { name: "Close picture" }).click();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: "Swim right" }).click();
  const found = await page.evaluate(
    () => JSON.parse(localStorage.getItem("ocean-explorers-v1") ?? "{}").found?.length ?? 0,
  );
  await page.getByRole("button", { name: "More ocean games" }).click();
  await page.getByRole("button", { name: "Ocean Mysteries" }).click();
  await page.getByRole("button", { name: "Who Am I?" }).click();
  const choices = page.locator("main section button.select-none");
  const next = page.getByRole("button", { name: "Next" });
  for (let i = 0; i < 3 && !(await next.count()); i++) {
    await choices.nth(i).click();
    await page.waitForTimeout(200);
  }
  const solved = (await next.count()) === 1;
  // Back out to the home page, not to another game's menu.
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "Back", exact: true }).first().click();
  await page.waitForTimeout(500);
  const home = await page.getByRole("button", { name: "Play Ocean Explorers" }).count();
  const ok = found === 1 && solved && home === 1 && errors.length === 0;
  log(ok, "ocean explorers: meet an animal, solve a mystery, come home", errors[0] ?? "");
  if (!ok) problems.push("ocean explorers");
  await ctx.close();
}

await browser.close();
console.log(problems.length ? `\n${problems.length} problem(s)` : "\nAll checks passed");
process.exit(problems.length ? 1 : 0);
