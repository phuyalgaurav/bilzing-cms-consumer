const origins = [
  "http://acme-local.demo.localhost:3000",
  "http://nike-local.demo.localhost:3000",
  "http://everest-valley-local.demo.localhost:3000",
];
const tenantNames = {
  "acme-local.demo.localhost": "Acme Fieldwork",
  "nike-local.demo.localhost": "Northline Athletics",
  "everest-valley-local.demo.localhost": "Everest Valley School",
};
const results = await Promise.all(origins.map(async (origin) => {
  const hostname = new URL(origin).hostname;
  const [page, sitemap, robots, manifestResponse] = await Promise.all([
    fetch(origin),
    fetch(`${origin}/sitemap.xml`),
    fetch(`${origin}/robots.txt`),
    fetch(`http://localhost:8000/api/v1/public/site-manifest/?hostname=${hostname}`),
  ]);
  if (!page.ok || !sitemap.ok || !robots.ok || !manifestResponse.ok) throw new Error(`${origin} failed: page=${page.status}, sitemap=${sitemap.status}, robots=${robots.status}, manifest=${manifestResponse.status}`);
  const html = await page.text();
  const manifest = await manifestResponse.json();
  const expected = tenantNames[hostname];
  const forbidden = Object.values(tenantNames).filter((name) => name !== expected);
  if (!expected || !html.includes(expected) || forbidden.some((name) => html.includes(name))) throw new Error(`${origin} did not render only its expected tenant (${expected}).`);
  const hero = manifest.pages?.find((item) => item.path === "/")?.sections?.find((item) => item.type === "custom_hero");
  if (!hero?.props?.source?.includes("render(<Hero />)") || !hero.props.source.includes("bilzing.cta.activate")) {
    throw new Error(`${origin} did not receive a runnable custom hero contract.`);
  }
  if (hostname.startsWith("everest-valley-local")) {
    const assets = Object.values(manifest.media ?? {});
    if (assets.length !== 3 || assets.some((asset) => asset.kind !== "image" || !new URL(asset.url).pathname.startsWith("/media/"))) {
      throw new Error(`${origin} did not receive exactly three canonical public media assets.`);
    }
    const heroMediaId = manifest.hero?.media_slots?.hero_primary?.media_id;
    if (!heroMediaId || !manifest.media?.[heroMediaId] || !hero.props.source.includes('bilzing.media.get("hero_primary")')) {
      throw new Error(`${origin} did not receive its canonical custom-hero media slot.`);
    }
  }
  return `${origin} -> ${expected} with tenant-scoped sandbox hero contract`;
}));
console.log("Shared-runtime tenant isolation verified:");
for (const result of results) console.log(`  ${result}`);
