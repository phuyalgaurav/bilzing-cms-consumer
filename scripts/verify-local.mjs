const origins = [
  "http://acme-local.demo.localhost:3000",
  "http://nike-local.demo.localhost:3000",
];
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
  const expected = origin.includes("acme") ? "Acme Fieldwork" : "Northline Athletics";
  const forbidden = origin.includes("acme") ? "Northline Athletics" : "Acme Fieldwork";
  if (!html.includes(expected) || html.includes(forbidden)) throw new Error(`${origin} did not render only its expected tenant (${expected}).`);
  const hero = manifest.pages?.find((item) => item.path === "/")?.sections?.find((item) => item.type === "custom_hero");
  if (!hero?.props?.source?.includes("<script>") || !hero.props.source.includes("bilzing.navigation.go")) {
    throw new Error(`${origin} did not receive executable custom hero source.`);
  }
  return `${origin} -> ${expected} with sandbox hero source`;
}));
console.log("Shared-runtime tenant isolation verified:");
for (const result of results) console.log(`  ${result}`);
