import "server-only";
import { transform } from "@babel/standalone";

const compiledHeroes = new Map<string, string>();
const MAX_CACHE_ENTRIES = 100;

export function compileHeroSource(source: string) {
  if (!source.trim()) return "";
  const cached = compiledHeroes.get(source);
  if (cached !== undefined) return cached;
  let compiled = "";
  try {
    compiled = transform(source, {
      compact: false,
      filename: "bilzing-custom-hero.jsx",
      presets: [["react", { runtime: "classic" }]],
      sourceMaps: false,
    }).code ?? "";
  } catch {
    // The authenticated editor and publish endpoint own diagnostics. Public
    // rendering fails closed to the structured parent-document hero.
  }
  if (compiledHeroes.size >= MAX_CACHE_ENTRIES) {
    const oldest = compiledHeroes.keys().next().value;
    if (oldest !== undefined) compiledHeroes.delete(oldest);
  }
  compiledHeroes.set(source, compiled);
  return compiled;
}
