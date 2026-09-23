/** Public renderer metadata. Business data stays in manifest modules; this
 * registry only chooses an isolated composition family. */
export const EXPERIENCE_IDS = [
  "legacy", "school", "law_firm", "clinic", "dentist", "hotel",
  "restaurant", "retail", "services", "real_estate", "portfolio", "general_business",
] as const;

export type ExperienceId = (typeof EXPERIENCE_IDS)[number];

export function experienceId(value: unknown): ExperienceId {
  return typeof value === "string" && (EXPERIENCE_IDS as readonly string[]).includes(value)
    ? value as ExperienceId
    : "legacy";
}
