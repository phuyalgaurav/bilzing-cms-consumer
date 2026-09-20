const sdk = String.raw`
const pending = new Map();
addEventListener("message", (event) => {
  const message = event.data || {};
  if (!message.id || !pending.has(message.id)) return;
  const entry = pending.get(message.id); pending.delete(message.id);
  if (message.error) entry.reject(new Error(message.error)); else entry.resolve(message.result);
});
const call = (method, params = {}) => new Promise((resolve, reject) => {
  const id = crypto.randomUUID(); pending.set(id, { resolve, reject });
  parent.postMessage({ id, method, params }, "*");
});
const libraryUrls = Object.freeze({
  "lucide-react": "https://esm.sh/lucide-react@0.468.0?bundle",
  "motion": "https://esm.sh/motion@12.34.3?bundle"
});
const libraryCache = new Map();
const importLibrary = (name) => {
  const url = libraryUrls[name];
  if (!url) return Promise.reject(new Error("That package is not enabled for custom heroes."));
  if (!libraryCache.has(name)) libraryCache.set(name, import(url));
  return libraryCache.get(name);
};
window.bilzing = Object.freeze({
  version: "1",
  site: Object.freeze({ get: () => call("bilzing.site.get") }),
  cta: Object.freeze({ get: () => call("bilzing.cta.get"), activate: () => call("bilzing.cta.activate") }),
  media: Object.freeze({ get: (name) => call("bilzing.media.get", { name }) }),
  navigation: Object.freeze({ go: (href) => call("bilzing.navigation.go", { href }) }),
  analytics: Object.freeze({ track: (name, metadata = {}) => call("bilzing.analytics.track", { name, metadata }) }),
  frame: Object.freeze({ resize: (height) => call("bilzing.frame.resize", { height }) }),
  libraries: Object.freeze({ available: () => Object.keys(libraryUrls), import: importLibrary })
});`;

export function buildHeroDocument(source: string, compiledSource = "") {
  // Published pages need only the compiled program. Keeping draft JSX out of
  // public srcdoc reduces payload size and keeps editor-only source private.
  const encodedSource = JSON.stringify(compiledSource ? "" : source).replaceAll("<", "\\u003c");
  const encodedCompiledSource = JSON.stringify(compiledSource).replaceAll("<", "\\u003c");
  const compilerOrigin = compiledSource ? "" : " https://unpkg.com";
  const compilerScript = compiledSource ? "" : '<script src="https://unpkg.com/@babel/standalone@7.26.0/babel.min.js"><\\/script>';
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'${compilerOrigin} https://esm.sh; style-src 'unsafe-inline'; img-src data: blob: https: http://localhost:* http://*.localhost:*; font-src data: https:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"><style>html,body,#root{width:100%;min-height:100%;margin:0}body{overflow-x:hidden}</style>${compilerScript}</head><body><div id="root"></div><script type="module">
import React from "https://esm.sh/react@19.2.0";
import { createRoot } from "https://esm.sh/react-dom@19.2.0/client";
${sdk}
const root = createRoot(document.querySelector("#root"));
const render = (node) => root.render(node);
const source = ${encodedSource};
const precompiledSource = ${encodedCompiledSource};
let heroFailed = false;
const report = (method) => parent.postMessage({ method, params: { code: "hero-runtime" } }, "*");
addEventListener("message", (event) => {
  if (event.data?.method === "bilzing.hero.ping") report(heroFailed ? "bilzing.hero.error" : "bilzing.hero.ready");
});
addEventListener("error", (event) => { if (event.error) { heroFailed = true; report("bilzing.hero.error"); } });
addEventListener("unhandledrejection", () => { heroFailed = true; report("bilzing.hero.error"); });
try {
  const compiled = precompiledSource || Babel.transform(source, { presets: [["react", { runtime: "classic" }]] }).code;
  new Function("React", "render", "bilzing", '"use strict";\\n' + compiled + "\\n//# sourceURL=bilzing-custom-hero.jsx")(React, render, window.bilzing);
  requestAnimationFrame(() => report("bilzing.hero.ready"));
} catch (error) {
  heroFailed = true;
  report("bilzing.hero.error");
}
</script></body></html>`;
}
