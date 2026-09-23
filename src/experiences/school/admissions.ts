import { applicationWindowState } from "@/experiences/school/page-kind";

export type SchoolProgramme = Record<string, unknown>;
export type SchoolApplicationChoice = { value: string; label: string };
export type SchoolJourneyItem = Record<string, unknown>;

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function schoolProgrammeTitle(record: SchoolProgramme) {
  return text(record.title) || text(record.name);
}

export function openSchoolProgrammes(records: SchoolProgramme[], today?: string) {
  return records.filter((record) => schoolProgrammeTitle(record)
    && applicationWindowState(record.application_start, record.application_end, today) === "open");
}

export function schoolApplicationChoices(records: SchoolProgramme[], today?: string): SchoolApplicationChoice[] {
  return openSchoolProgrammes(records, today).map((record) => {
    const title = schoolProgrammeTitle(record);
    return { value: title, label: title };
  });
}

export function schoolProgrammeCanAcceptApplication(record: SchoolProgramme, choices: SchoolApplicationChoice[], today?: string) {
  const title = schoolProgrammeTitle(record);
  return Boolean(title
    && applicationWindowState(record.application_start, record.application_end, today) === "open"
    && choices.some((choice) => choice.value === title));
}

export function schoolAdmissionsJourneyItem(item: SchoolJourneyItem, hasOpenIntake: boolean, contactPath: string, locale: unknown = "en") {
  const heading = text(item.title);
  if (hasOpenIntake || !/^(submit|apply|start).*(application|admission)|^apply\s+(now|today)$/i.test(heading)) return item;
  const nepali = typeof locale === "string" && locale.trim().toLowerCase().split(/[-_]/, 1)[0] === "ne";
  return {
    ...item,
    title: nepali ? "भर्नाबारे सोध्नुहोस्" : "Ask about admissions",
    description: nepali
      ? "विद्यालयले हालको आवेदन अवधि प्रकाशित गरेको छैन। अर्को चरणबारे विद्यालयसँग पुष्टि गर्नुहोस्।"
      : "The school has not published a current application window. Contact admissions to confirm the next step.",
    href: contactPath,
    link_label: contactPath ? (nepali ? "प्रवेशसम्बन्धी सोधपुछ" : "Ask admissions") : "",
  };
}
