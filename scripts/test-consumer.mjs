import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import vm from "node:vm";
import ts from "typescript";

function load(relative, overrides = {}, globals = {}) {
  const file = resolve(relative);
  const source = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const loadedModule = { exports: {} };
  const require = (name) => {
    if (name in overrides) return overrides[name];
    return load(name.startsWith("@/") ? `src/${name.slice(2)}.ts` : resolve(dirname(file), `${name}.ts`), overrides, globals);
  };
  vm.runInNewContext(source, { module: loadedModule, exports: loadedModule.exports, require, process, URL, URLSearchParams, Response, Request, AbortSignal, ...globals }, { filename: file });
  return loadedModule.exports;
}

const nav = load("src/lib/site-navigation.ts");
const manifest = {
  site: { tenant_key: "sample", canonical_domain: "sample.demo.bilzing.com" },
  navigation: { main: [{ label: "Home", href: "/" }, { label: "Home duplicate", href: "/" }, { label: "Broken", href: "/missing" }, { label: "Unsafe", href: "//evil.example" }] },
  pages: [{ path: "/", title: "Home" }],
  features: [{ path: "/services", title: "Services", module: "service_catalog", read: "services" }],
  modules: [{ key: "service_catalog", resources: [{ key: "services", public_read: true }] }],
};
assert.deepEqual(Array.from(nav.siteNavigationLinks(manifest), (link) => link.href), ["/", "/services"]);
for (const value of ["//evil.example", "javascript:alert(1)", "/\\evil.example", "/bad\nlink"]) assert.equal(nav.safeHref(value), false);
assert.equal(nav.safeHref("/contact"), true);
assert.equal(nav.isCurrentLink({ href: "/services" }, "/services/consultation"), true);
assert.equal(nav.isCurrentLink({ href: "/" }, "/services"), false);
assert.equal(nav.isCurrentLink({ href: "/contact?topic=hello" }, "/contact"), true);
const hierarchy = [{ href: "/gallery/albums" }, { href: "/gallery/albums/featured" }];
assert.equal(nav.topLevelLinks(hierarchy).length, 1);
const directory = [{ href: "/", label: "Home" }, { href: "/gallery", label: "Gallery", description: "Our recent work" }, { href: "/gallery/albums", label: "Albums" }, { href: "/contact", label: "Contact" }];
assert.equal(nav.navigationGroups(directory).length, 3);
assert.equal(nav.navigationGroups(directory, "ALBUMS")[0].parent.href, "/gallery");
assert.equal(nav.navigationGroups(directory, "ALBUMS")[0].children.length, 1);
assert.equal(nav.navigationGroups(directory, "recent")[0].children.length, 1);
assert.equal(nav.navigationGroups(directory, "nothing matches").length, 0);
assert.equal(nav.navigationGroups(Array.from({ length: 37 }, (_, index) => ({ href: `/module-${index}`, label: `Module ${index}` }))).length, 37);
const css = readFileSync("src/app/globals.css", "utf8");
assert.doesNotMatch(css, /animation-timeline\s*:/);
assert.doesNotMatch(css, /\.feature-navigation\s*\{[^}]*margin(?:-top)?:\s*-/);
assert.doesNotMatch(css, /\.gallery-grid article > div:last-child\s*\{[^}]*position:\s*absolute/);
const sample = load("src/lib/sample-content.ts");
assert.equal(sample.sampleRecords(manifest, "services").length, 3);
assert.equal(sample.sampleRecords({ ...manifest, site: { canonical_domain: "customer.example" } }, "services").length, 0);
assert.equal(sample.sampleRecords({ ...manifest, site: { canonical_domain: "tenant.demo.customer.example" } }, "services").length, 0);
assert.equal(sample.sampleRecords(manifest, "payment-methods").length, 0);
assert.equal(sample.sampleRecords(manifest, "reviews").length, 0);
const starter = { type: "rich_text", body: "Replace this starter copy with your main services, packages, or areas of expertise." };
assert.equal(sample.sampleStarterSection(manifest, starter).type, "feature_grid");
assert.equal(sample.sampleStarterSection(manifest, { ...starter, body: "Our actual service description" }), null);
assert.equal(sample.sampleStarterSection({ ...manifest, site: { canonical_domain: "customer.example" } }, starter), null);

class NextResponse extends Response {
  static json(data, init) { return new NextResponse(JSON.stringify(data), { ...init, headers: { "content-type": "application/json" } }); }
}
const formManifest = { site: { tenant_key: "sample" }, modules: [{ key: "contact", resources: [{ key: "inquiries", public_create: true, public_endpoint: "/api/v1/inquiries/", public_create_fields: ["name"] }] }] };
const request = (payload) => new Request("https://sample.demo.bilzing.com/api/public-submit", { method: "POST", headers: { host: "sample.demo.bilzing.com", "content-type": "application/json" }, body: JSON.stringify(payload) });
const payload = { module: "contact", resource: "inquiries", payload: { name: "Test" } };
let calls = [];
let upstream = Response.json({ name: ["This field is required."] }, { status: 400 });
let fail = false;
const route = load("src/app/api/public-submit/route.ts", { "next/server": { NextResponse } }, { fetch: async (url, options) => {
  calls.push({ url, options });
  if (fail) throw new Error("Network unavailable");
  if (url.includes("site-manifest")) return Response.json(formManifest);
  return upstream.clone();
} });
let response = await route.POST(request(payload));
assert.equal(response.status, 400);
assert.match((await response.json()).detail, /name: This field is required/);
assert.equal(calls[1].options.headers["X-Tenant-Key"], "sample");
upstream = new Response(null, { status: 201 });
response = await route.POST(request(payload));
assert.equal(response.status, 202);
response = await route.POST(request({ ...payload, payload: { secret: "no" } }));
assert.equal(response.status, 400);
response = await route.POST(request({ ...payload, payload: [] }));
assert.equal(response.status, 400);
fail = true;
response = await route.POST(request(payload));
assert.equal(response.status, 502);
console.log("Consumer regression checks passed: navigation, sample isolation, submission success, validation, tenant headers, and network failure.");
