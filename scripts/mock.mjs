import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";

const [command, ...args] = process.argv.slice(2);
if (!["dev", "build", "start"].includes(command)) throw new Error("Expected dev, build or start.");
if (process.env.CI || process.env.VERCEL || process.env.NETLIFY) throw new Error("Mock commands are for local development only.");
const env = { ...process.env, CMS_MOCK_MODE: "true", CMS_MOCK_LOCAL: "1", CMS_SAMPLE_CONTENT: "false", CMS_API_URL: "http://mock.invalid" };
const nextArgs = [command];
for (let i = 0; i < args.length; i++) {
  const key = { "--modules": "CMS_MOCK_MODULES", "--scenario": "CMS_MOCK_SCENARIO", "--experience": "CMS_MOCK_EXPERIENCE" }[args[i]];
  if (key) { if (!args[i + 1]) throw new Error(`Missing value for ${args[i]}`); env[key] = args[++i]; }
  else if (["--port", "-p"].includes(args[i]) && command !== "build") {
    if (!/^\d+$/.test(args[i + 1] ?? "")) throw new Error("Expected a numeric port.");
    nextArgs.push("--port", args[++i]);
  } else throw new Error(`Unknown mock option: ${args[i]}. Use --modules, --scenario, --experience or --port.`);
}
if (!["legacy", "law_firm"].includes(env.CMS_MOCK_EXPERIENCE ?? "legacy")) throw new Error("Unknown local mock experience.");
const catalog = JSON.parse(readFileSync(new URL("../src/lib/mock/modules.json", import.meta.url), "utf8"));
for (const key of (env.CMS_MOCK_MODULES ?? "all").split(",").map((s) => s.trim()).filter(Boolean)) {
  if (key !== "all" && !catalog.some((module) => module.key === key)) throw new Error(`Unknown public module: ${key}. Available: ${catalog.map((m) => m.key).join(", ")}`);
}
if (!["default", "empty", "read-error", "submit-error"].includes(env.CMS_MOCK_SCENARIO ?? "default")) throw new Error("Unknown scenario. Use default, empty, read-error or submit-error.");
if (command !== "build") nextArgs.push("--hostname", "127.0.0.1");
console.log(`Local mock mode: experience=${env.CMS_MOCK_EXPERIENCE ?? "legacy"}, modules=${env.CMS_MOCK_MODULES ?? "experience default"}, scenario=${env.CMS_MOCK_SCENARIO ?? "default"}. Forms are discarded.`);
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", ...nextArgs], { env, stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
child.on("exit", (code) => { process.exitCode = code ?? 1; });
