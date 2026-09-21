import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "@playwright/test";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const viewports = [
  { width: 320, height: 720 },
  { width: 390, height: 844 },
  { width: 768, height: 900 },
  { width: 1024, height: 900 },
  { width: 1440, height: 1000 },
];
const sites = [
  { name: "school-home", url: "http://everest-valley-local.demo.localhost:3000/", presentation: "institutional", forbidSampleContent: true, expectsCustomHero: true, expectedMediaImages: 3, expectsHeroMedia: true, expectedPresetImages: { "editorial-wide": 2 } },
  { name: "school-about", url: "http://everest-valley-local.demo.localhost:3000/about", presentation: "institutional", forbidSampleContent: true, expectedMediaImages: 1, expectedPresetImages: { "editorial-wide": 1 } },
  { name: "school-admissions", url: "http://everest-valley-local.demo.localhost:3000/admissions", presentation: "institutional", forbidSampleContent: true },
  { name: "school-student-life", url: "http://everest-valley-local.demo.localhost:3000/student-life", presentation: "institutional", forbidSampleContent: true, expectedMediaImages: 1, expectedPresetImages: { "editorial-wide": 1 } },
  { name: "school-news", url: "http://everest-valley-local.demo.localhost:3000/news", presentation: "institutional", forbidSampleContent: true, expectedMediaImages: 3 },
  { name: "school-news-detail", url: "http://everest-valley-local.demo.localhost:3000/news/design-lab-opens-its-doors", presentation: "institutional", forbidSampleContent: true, expectedMediaImages: 1 },
  { name: "school-contact", url: "http://everest-valley-local.demo.localhost:3000/contact", presentation: "institutional", forbidSampleContent: true },
  { name: "services-home", url: "http://acme-local.demo.localhost:3000/", presentation: "services", expectsCustomHero: true },
  { name: "catalog-home", url: "http://nike-local.demo.localhost:3000/", presentation: "catalog", expectsCustomHero: true },
];
const screenshotDirectory = process.env.UI_AUDIT_SCREENSHOT_DIR;
if (screenshotDirectory) mkdirSync(screenshotDirectory, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const results = [];

try {
  const sitemapResponse = await fetch("http://everest-valley-local.demo.localhost:3000/sitemap.xml");
  assert.ok(sitemapResponse.ok, `school sitemap returned ${sitemapResponse.status}`);
  const sitemap = await sitemapResponse.text();
  const sitemapPaths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((match) => new URL(match[1]).pathname)
    .sort();
  assert.deepEqual(
    sitemapPaths,
    ["/", "/about", "/admissions", "/contact", "/news", "/student-life"],
    `school sitemap leaked unintended routes: ${sitemapPaths.join(", ")}`,
  );

  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport, reducedMotion: "reduce" });
    const page = await context.newPage();
    for (const site of sites) {
      const response = await page.goto(site.url, { waitUntil: "networkidle", timeout: 20_000 });
      assert.ok(response?.ok(), `${site.name} returned ${response?.status() ?? "no response"}`);
      if (site.expectedMediaImages) {
        for (let attempt = 0; attempt < 50; attempt += 1) {
          const imageCount = (await Promise.all(page.frames().map((frame) => frame.locator("img").count()))).reduce((total, count) => total + count, 0);
          if (imageCount >= site.expectedMediaImages) break;
          await page.waitForTimeout(100);
        }
      }
      for (const [preset, expectedCount] of Object.entries(site.expectedPresetImages ?? {})) {
        const presetImages = page.locator(`.media-preset-${preset} img`);
        assert.equal(await presetImages.count(), expectedCount, `${site.name} rendered the wrong number of ${preset} placements at ${viewport.width}px`);
        for (const image of await presetImages.all()) {
          assert.match(await image.evaluate((element) => getComputedStyle(element).objectPosition), /^\d+(?:\.\d+)?% \d+(?:\.\d+)?%$/, `${site.name} did not apply a normalized focal point at ${viewport.width}px`);
        }
      }
      for (const currentFrame of page.frames()) {
        for (const image of await currentFrame.locator("img").all()) {
          await image.evaluate((element) => element.scrollIntoView({ block: "center" }));
          await image.evaluate(async (element) => {
            await Promise.race([
              element.decode?.().catch(() => undefined) ?? Promise.resolve(),
              new Promise((resolve) => setTimeout(resolve, 5000)),
            ]);
          });
        }
      }
      await page.addScriptTag({ content: axeSource });
      const audit = await page.evaluate(async () => {
        const axeResult = await window.axe.run(document, {
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] },
        });
        const primaryAction = document.querySelector(".nav-action");
        const siteRoot = document.querySelector("#top");
        const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const bodyText = document.body.innerText;
        return {
          violations: axeResult.violations
            .filter((item) => item.impact === "serious" || item.impact === "critical")
            .map((item) => ({
              id: item.id,
              impact: item.impact,
              help: item.help,
              nodes: item.nodes.map((node) => ({ target: node.target, summary: node.failureSummary })),
            })),
          horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          h1Count: document.querySelectorAll("main h1").length,
          pageHeight: document.documentElement.scrollHeight,
          primaryActionVisible: primaryAction ? getComputedStyle(primaryAction).display !== "none" && primaryAction.getBoundingClientRect().width > 0 : null,
          reducedMotion,
          leakedError: /Hero runtime error|SyntaxError|Unexpected token|Please wait/i.test(bodyText),
          customHeroReady: Boolean(document.querySelector(".custom-hero-ready")),
          customHeroFailed: Boolean(document.querySelector(".custom-hero-error")),
          presentation: siteRoot ? [...siteRoot.classList].find((name) => name.startsWith("site-presentation-")) ?? "" : "",
        };
      });
      assert.equal(audit.horizontalOverflow, false, `${site.name} overflows horizontally at ${viewport.width}px`);
      assert.equal(audit.h1Count, 1, `${site.name} has ${audit.h1Count} main headings at ${viewport.width}px`);
      assert.equal(audit.leakedError, false, `${site.name} exposes a technical/loading error at ${viewport.width}px`);
      assert.equal(audit.customHeroFailed, false, `${site.name} rendered the custom-hero fallback at ${viewport.width}px`);
      if (site.expectsCustomHero) {
        assert.equal(audit.customHeroReady, true, `${site.name} custom hero never became ready at ${viewport.width}px`);
      }
      const imageResults = [];
      for (const currentFrame of page.frames()) {
        imageResults.push(...await currentFrame.locator("img").evaluateAll((images) => images.map((image) => ({
          src: image.currentSrc || image.src,
          alt: image.alt,
          complete: image.complete,
          naturalWidth: image.naturalWidth,
        }))));
      }
      assert.deepEqual(
        imageResults.filter((image) => !image.complete || image.naturalWidth === 0),
        [],
        `${site.name} has images that did not decode at ${viewport.width}px: ${JSON.stringify(imageResults)}`,
      );
      if (site.expectedMediaImages) {
        assert.equal(imageResults.length, site.expectedMediaImages, `${site.name} rendered ${imageResults.length} images instead of ${site.expectedMediaImages} at ${viewport.width}px`);
        assert.deepEqual(
          imageResults.filter((image) => !new URL(image.src).pathname.startsWith("/media/")),
          [],
          `${site.name} bypassed the canonical media library at ${viewport.width}px: ${JSON.stringify(imageResults)}`,
        );
      }
      if (site.expectsHeroMedia) {
        const heroFrame = page.frames().find((candidate) => candidate !== page.mainFrame());
        const heroImages = heroFrame ? await heroFrame.locator("img").evaluateAll((images) => images.map((image) => image.currentSrc || image.src)) : [];
        assert.equal(heroImages.length, 1, `${site.name} did not resolve exactly one custom-hero media slot at ${viewport.width}px`);
        assert.ok(new URL(heroImages[0]).pathname.startsWith("/media/"), `${site.name} custom hero bypassed the canonical media library at ${viewport.width}px`);
      }
      if (site.forbidSampleContent) {
        assert.doesNotMatch(
          (await page.locator("body").innerText()),
          /Sample content|Layout preview only/i,
          `${site.name} exposes generic sample content at ${viewport.width}px`,
        );
      }
      if (site.name === "school-news") {
        const detailLinks = await page.locator(".collection-posts .text-link").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
        assert.equal(detailLinks.length, 3, `school News did not expose exactly three story links at ${viewport.width}px`);
        assert.ok(detailLinks.every((href) => href?.startsWith("/news/")), `school News leaked a non-canonical detail route at ${viewport.width}px: ${detailLinks.join(", ")}`);
      }
      if (site.name === "school-news-detail") {
        assert.equal((await page.locator(".feature-back").innerText()).trim(), "← Back to news", `school News detail used the wrong collection label at ${viewport.width}px`);
        assert.equal(await page.locator(".feature-back").getAttribute("href"), "/news", `school News detail linked to the wrong collection at ${viewport.width}px`);
        assert.deepEqual(await page.locator(".feature-facts dt").allTextContents(), ["Author Name", "Tags"], `school News detail exposed article content as metadata at ${viewport.width}px`);
      }
      assert.notEqual(audit.primaryActionVisible, false, `${site.name} hides its configured primary action at ${viewport.width}px`);
      assert.equal(audit.reducedMotion, true, `reduced motion was not active at ${viewport.width}px`);
      assert.equal(audit.presentation, `site-presentation-${site.presentation}`, `${site.name} rendered the wrong presentation at ${viewport.width}px`);
      assert.deepEqual(audit.violations, [], `${site.name} has serious WCAG violations at ${viewport.width}px: ${JSON.stringify(audit.violations)}`);
      if (screenshotDirectory) await page.screenshot({ path: `${screenshotDirectory}/${site.name}-${viewport.width}.png`, fullPage: true });
      results.push({ site: site.name, width: viewport.width, height: audit.pageHeight, violations: 0 });
    }
    await context.close();
  }

  const failureContext = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await failureContext.addInitScript(() => {
    window.__mediaErrors = [];
    window.addEventListener("bilzing:media-error", (event) => window.__mediaErrors.push(event.detail));
  });
  await failureContext.route("**/media/**", (route) => route.abort("failed"));
  const failurePage = await failureContext.newPage();
  const failureResponse = await failurePage.goto("http://everest-valley-local.demo.localhost:3000/about", { waitUntil: "networkidle", timeout: 20_000 });
  assert.ok(failureResponse?.ok(), `image failure scenario returned ${failureResponse?.status() ?? "no response"}`);
  const failure = failurePage.locator('[data-image-state="error"]');
  await failure.waitFor({ state: "visible" });
  assert.equal((await failure.innerText()).trim(), "Image unavailable", "failed media exposed an unclear visitor message");
  assert.ok(await failure.getAttribute("aria-label"), "meaningful failed media lost its accessible description");
  assert.match(await failure.getAttribute("data-media-id"), /^[0-9a-f-]{36}$/i, "failed media was not traceable to an asset ID");
  const failureTelemetry = await failurePage.evaluate(() => window.__mediaErrors);
  assert.equal(failureTelemetry.length, 1, "failed media did not emit exactly one diagnostic event");
  assert.match(failureTelemetry[0].assetId, /^[0-9a-f-]{36}$/i, "failure telemetry did not use an asset identity");
  assert.deepEqual(Object.keys(failureTelemetry[0]), ["assetId"], "failure telemetry leaked delivery details");
  assert.equal(await failurePage.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), false, "failed media caused horizontal overflow");
  await failureContext.close();

  for (const scenario of [
    { name: "HTTP 404", response: { status: 404, contentType: "text/plain", body: "missing" } },
    { name: "wrong MIME type", response: { status: 200, contentType: "text/plain", body: "not an image" } },
  ]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await context.route("**/media/**", (route) => route.fulfill(scenario.response));
    const page = await context.newPage();
    const response = await page.goto("http://everest-valley-local.demo.localhost:3000/about", { waitUntil: "networkidle", timeout: 20_000 });
    assert.ok(response?.ok(), `${scenario.name} page shell returned ${response?.status() ?? "no response"}`);
    const errorState = page.locator('[data-image-state="error"]');
    await errorState.waitFor({ state: "visible" });
    assert.equal((await errorState.innerText()).trim(), "Image unavailable", `${scenario.name} did not reach the designed media failure state`);
    await context.close();
  }

  const slowContext = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await slowContext.route("**/media/**", async (route) => {
    const response = await route.fetch();
    await new Promise((resolve) => setTimeout(resolve, 750));
    await route.fulfill({ response });
  });
  const slowPage = await slowContext.newPage();
  await slowPage.goto("http://everest-valley-local.demo.localhost:3000/about", { waitUntil: "domcontentloaded", timeout: 20_000 });
  const loadingLayer = slowPage.locator(".cms-image-loading").first();
  await loadingLayer.waitFor({ state: "attached" });
  assert.match(await loadingLayer.evaluate((element) => element.style.getPropertyValue("--media-placeholder-color")), /^#[0-9a-f]{6}$/i, "slow media did not use an asset-derived placeholder color");
  await slowPage.locator('[data-image-state="loaded"]').waitFor({ state: "visible", timeout: 10_000 });
  await slowContext.close();
} finally {
  await browser.close();
}

console.table(results);
console.log(`UI audit passed: ${results.length} tenant/viewport combinations, decoded canonical media, preset/focal contracts, designed media failure handling, reduced motion, no overflow, one main H1, and no serious WCAG violations.`);
