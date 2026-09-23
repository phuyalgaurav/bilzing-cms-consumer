import type { ExperienceId } from "@/lib/experiences";

/**
 * Consumer-side experience contract.  Release state is deliberately kept
 * separate from the list of known renderers: a renderer can exist while its
 * backend catalogue entry remains unreleased.
 */
export type ExperienceContract = {
  id: ExperienceId;
  label: string;
  released: boolean;
  shellClass: string;
};

export const EXPERIENCE_CONTRACTS: Record<ExperienceId, ExperienceContract> = {
  legacy: { id: "legacy", label: "Legacy", released: true, shellClass: "site-experience-legacy" },
  school: { id: "school", label: "School", released: true, shellClass: "site-experience-school" },
  law_firm: { id: "law_firm", label: "Law firm", released: false, shellClass: "site-experience-law_firm" },
  clinic: { id: "clinic", label: "Clinic", released: false, shellClass: "site-experience-clinic" },
  dentist: { id: "dentist", label: "Dental practice", released: false, shellClass: "site-experience-dentist" },
  hotel: { id: "hotel", label: "Hotel", released: false, shellClass: "site-experience-hotel" },
  restaurant: { id: "restaurant", label: "Restaurant", released: false, shellClass: "site-experience-restaurant" },
  retail: { id: "retail", label: "Retail", released: false, shellClass: "site-experience-retail" },
  services: { id: "services", label: "Appointment services", released: false, shellClass: "site-experience-services" },
  real_estate: { id: "real_estate", label: "Real estate", released: false, shellClass: "site-experience-real_estate" },
  portfolio: { id: "portfolio", label: "Portfolio / studio", released: false, shellClass: "site-experience-portfolio" },
  general_business: { id: "general_business", label: "General business", released: false, shellClass: "site-experience-general_business" },
};

export function experienceContract(id: ExperienceId): ExperienceContract {
  return EXPERIENCE_CONTRACTS[id];
}
