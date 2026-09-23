const sdk = String.raw`
const pending = new Map();
const queued = new Map();
const maxPendingRequests = 32;
const requestIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let bridgeChannel = "";
let heroFailed = false;
let heroRendered = false;
let frameDisposed = false;
const makeRequestId = () => {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") crypto.getRandomValues(bytes);
  else for (let index = 0; index < bytes.length; index++) bytes[index] = Math.floor(Math.random() * 256);
  bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
  return hex.slice(0, 8) + "-" + hex.slice(8, 12) + "-" + hex.slice(12, 16) + "-" + hex.slice(16, 20) + "-" + hex.slice(20);
};
const flushQueued = () => {
  for (const [id, send] of queued) { queued.delete(id); send(); }
};
addEventListener("message", (event) => {
  const message = event.data;
  if (event.source !== parent || !message || typeof message !== "object" || Array.isArray(message)) return;
  if (message.method === "bilzing.hero.ping") {
    if (typeof message.channel !== "string" || !requestIdPattern.test(message.channel)) return;
    bridgeChannel = message.channel;
    if (heroFailed) report("bilzing.hero.error", { message: "The hero runtime failed before it was ready." });
    else if (heroRendered) report("bilzing.hero.ready");
    if (!heroFailed) flushQueued();
    else {
      for (const [id, entry] of pending) { clearTimeout(entry.timer); entry.reject(new Error("The hero runtime is unavailable.")); pending.delete(id); }
      queued.clear();
    }
    return;
  }
  if (message.channel !== bridgeChannel || !requestIdPattern.test(message.id || "") || !pending.has(message.id)) return;
  const entry = pending.get(message.id); pending.delete(message.id); clearTimeout(entry.timer);
  if (message.error) entry.reject(new Error(message.error)); else entry.resolve(message.result);
});
const call = (method, params = {}) => {
  if (pending.size >= maxPendingRequests) {
    const rejected = Promise.reject(new Error("The hero has too many pending requests."));
    rejected.catch(() => {});
    return rejected;
  }
  const promise = new Promise((resolve, reject) => {
    if (frameDisposed) { reject(new Error("The hero frame has been replaced.")); return; }
    const id = makeRequestId();
    const timer = setTimeout(() => {
      pending.delete(id); queued.delete(id);
      reject(new Error("The host did not respond within 15 seconds."));
    }, 15000);
    pending.set(id, { resolve, reject, timer });
    const send = () => { if (pending.has(id) && bridgeChannel) parent.postMessage({ id, method, params, channel: bridgeChannel }, "*"); };
    if (bridgeChannel) send(); else queued.set(id, send);
  });
  promise.catch(() => {});
  return promise;
};
addEventListener("pagehide", (event) => {
  if (event.persisted) return;
  frameDisposed = true;
  for (const [id, entry] of pending) { clearTimeout(entry.timer); entry.reject(new Error("The hero frame was replaced.")); pending.delete(id); }
  queued.clear();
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
  media: Object.freeze({ get: (name) => call("bilzing.media.get", { name }), getSlot: (name) => call("bilzing.media.getSlot", { name }) }),
  capabilities: Object.freeze({ get: () => call("bilzing.capabilities.get") }),
  data: Object.freeze({
    list: (module, resource, params = {}) => call("bilzing.data.list", { module, resource, params }),
    get: (module, resource, id) => call("bilzing.data.get", { module, resource, id }),
    batch: ({ requests } = {}) => {
      if (!Array.isArray(requests) || requests.length < 1 || requests.length > 8) {
        const rejected = Promise.reject(new Error("A hero data batch must contain between one and eight requests."));
        rejected.catch(() => {});
        return rejected;
      }
      const unique = new Map();
      const results = requests.map((request) => {
        if (!request || typeof request !== "object" || typeof request.module !== "string" || typeof request.resource !== "string") {
          return Promise.resolve({ error: "Each batch request needs a module and resource." });
        }
        let key;
        try { key = JSON.stringify(request); } catch { return Promise.resolve({ error: "A batch request is invalid." }); }
        if (!unique.has(key)) {
          const requestPromise = request.id
            ? call("bilzing.data.get", { module: request.module, resource: request.resource, id: request.id })
            : call("bilzing.data.list", { module: request.module, resource: request.resource, params: request.query || {} });
          unique.set(key, requestPromise.then((result) => ({ result }), (error) => ({ error: error instanceof Error ? error.message : "Public data request failed." })));
        }
        return unique.get(key);
      });
      return Promise.all(results);
    }
  }),
  content: Object.freeze({ get: (path, sectionId) => call("bilzing.content.get", { path, sectionId }) }),
  navigation: Object.freeze({ list: (name) => call("bilzing.navigation.list", { name }), go: (href) => call("bilzing.navigation.go", { href }) }),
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
import { flushSync } from "https://esm.sh/react-dom@19.2.0";
${sdk}
const root = createRoot(document.querySelector("#root"));
const render = (node) => flushSync(() => root.render(node));
const source = ${encodedSource};
const precompiledSource = ${encodedCompiledSource};
const report = (method, params = {}) => {
  if (bridgeChannel) parent.postMessage({ method, params, channel: bridgeChannel }, "*");
};
addEventListener("error", (event) => { if (event.error) { heroFailed = true; report("bilzing.hero.error"); } });
addEventListener("unhandledrejection", () => { heroFailed = true; report("bilzing.hero.error"); });
try {
  const compiled = precompiledSource || Babel.transform(source, { presets: [["react", { runtime: "classic" }]] }).code;
  new Function("React", "render", "bilzing", '"use strict";\\n' + compiled + "\\n//# sourceURL=bilzing-custom-hero.jsx")(React, render, window.bilzing);
  heroRendered = true;
  requestAnimationFrame(() => { if (!heroFailed) report("bilzing.hero.ready"); });
} catch (error) {
  heroFailed = true;
  report("bilzing.hero.error");
}
</script></body></html>`;
}
