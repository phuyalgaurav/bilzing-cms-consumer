import { mockManifest, mockModules, mockRecords } from "./fixtures";

export function assertLocalMock() {
  if (process.env.CMS_MOCK_LOCAL !== "1" || process.env.VERCEL || process.env.NETLIFY || process.env.CI) {
    throw new Error("Mock mode is local only. Use npm run dev:mock or build:mock/start:mock outside CI or hosting.");
  }
}

export async function mockFetch(input: string, init?: RequestInit): Promise<Response> {
  assertLocalMock();
  const url = new URL(input);
  const scenario = process.env.CMS_MOCK_SCENARIO ?? "default";
  if (!["default", "empty", "read-error", "submit-error"].includes(scenario)) throw new Error(`Unknown mock scenario: ${scenario}`);
  if (url.pathname === "/api/v1/public/site-manifest/") {
    const host = url.searchParams.get("hostname") ?? "";
    if (host !== "localhost" && host !== "127.0.0.1" && !host.endsWith(".localhost")) return Response.json({ detail: "Mock sites only accept local hostnames." }, { status: 404 });
    return Response.json(mockManifest(host));
  }
  if (url.pathname === "/api/v1/public/site-access/") return Response.json({ detail: "Mock mode does not simulate authentication." }, { status: 403 });
  const modules = mockModules();
  const matchedModule = modules.find((item) => item.resources.some((resource) => resource.public_endpoint === url.pathname));
  const resource = matchedModule?.resources.find((item) => item.public_endpoint === url.pathname);
  if (new Headers(init?.headers).get("X-Tenant-Key") !== "local-mock" || !matchedModule || !resource) return Response.json({ detail: "Unknown mock resource." }, { status: 404 });
  if ((init?.method ?? "GET") === "GET") {
    if (!resource.public_read) return new Response(null, { status: 405 });
    if (scenario === "read-error") return Response.json({ detail: "Simulated read failure." }, { status: 503 });
    return Response.json({ results: scenario === "empty" ? [] : mockRecords(matchedModule.key, resource.key) });
  }
  if (init?.method !== "POST" || !resource.public_create) return new Response(null, { status: 405 });
  if (scenario === "submit-error") return Response.json({ detail: "Simulated submission failure. Your data has not been saved." }, { status: 400 });
  let payload: Record<string, unknown>;
  try { payload = JSON.parse(String(init.body)); } catch { return Response.json({ detail: "Invalid JSON." }, { status: 400 }); }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return Response.json({ detail: "Expected an object." }, { status: 400 });
  const errors: Record<string, string[]> = {};
  for (const key of Object.keys(payload)) if (!resource.public_create_fields?.includes(key)) errors[key] = ["Unsupported field."];
  for (const field of resource.fields ?? []) {
    const value = payload[field.key];
    const empty = value === undefined || value === null || value === "" || (Array.isArray(value) && !value.length);
    if (field.required && empty) errors[field.key] = ["This field is required."];
    if (empty) continue;
    if (field.type === "email" && (typeof value !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) errors[field.key] = ["Enter a valid email address."];
    if (field.type === "number" && (typeof value !== "number" || !Number.isFinite(value))) errors[field.key] = ["Enter a number."];
    if (field.type === "select" && field.options?.length && !field.options.some(([option]) => option === value)) errors[field.key] = ["Choose a valid option."];
  }
  if (Object.keys(errors).length) return Response.json(errors, { status: 400 });
  // Deliberately discard private form data: no DB, log, email, payment or storage.
  return Response.json({ mock: true }, { status: 201 });
}
