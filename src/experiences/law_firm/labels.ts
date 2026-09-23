import type { ResolvedPublicFeature } from "@/lib/public-features";

export function lawFeatureTitle(feature: ResolvedPublicFeature) {
  if (feature.module === "service_catalog" && feature.read === "services") return "Practice areas";
  if (feature.module === "team_management" && feature.read === "team-members") return "Lawyers";
  if (feature.module === "blog" && feature.read === "posts") return "Insights";
  if (feature.module === "contact_management" && feature.create === "inquiries") return "Contact";
  return feature.title;
}

export function lawFeatureDescription(feature: ResolvedPublicFeature) {
  if (feature.module === "service_catalog" && feature.read === "services" && feature.description === "Explore the services currently available.") return "Explore the firm's published areas of work and the people behind them.";
  if (feature.module === "team_management" && feature.read === "team-members" && feature.description === "Meet the people who make the work possible.") return "Read the approved profiles of the lawyers behind the work.";
  if (feature.module === "blog" && feature.read === "posts" && feature.description === "Stories, updates and useful information.") return "Published perspectives and practical information from the firm.";
  return feature.description;
}
