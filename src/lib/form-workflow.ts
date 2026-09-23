export type PublicFormWorkflow = "inquiry" | "legal_inquiry" | "application" | "booking" | "order" | "payment";
export type PublicFormLocale = "en" | "ne";
export type PublicFormField = { key: string };
export type PublicFormGroup<T extends PublicFormField = PublicFormField> = { key: string; label: string; fields: T[] };

const workflowByModule: Record<string, PublicFormWorkflow> = {
  admissions: "application",
  booking: "booking",
  events: "booking",
  orders: "order",
  payments: "payment",
};

const workflowByResource: Record<string, PublicFormWorkflow> = {
  applications: "application",
  appointments: "booking",
  registrations: "booking",
  orders: "order",
  "payment-requests": "payment",
};

const workflowLabels: Record<PublicFormWorkflow, string> = {
  inquiry: "Request details",
  legal_inquiry: "Consultation request",
  application: "Application details",
  booking: "Booking details",
  order: "Order details",
  payment: "Payment details",
};

const nepaliWorkflowLabels: Record<PublicFormWorkflow, string> = {
  inquiry: "सम्पर्क विवरण",
  legal_inquiry: "परामर्श अनुरोध",
  application: "आवेदन विवरण",
  booking: "बुकिङ विवरण",
  order: "अर्डर विवरण",
  payment: "भुक्तानी विवरण",
};

const nepaliFieldLabels: Record<string, string> = {
  applicant: "विद्यार्थीको नाम",
  program: "अध्ययन कार्यक्रम",
  email: "इमेल ठेगाना",
  notes: "थप विवरण",
  name: "तपाईंको नाम",
  phone: "फोन नम्बर",
  message: "सन्देश",
};

export function publicFormLocale(value: unknown): PublicFormLocale {
  return typeof value === "string" && value.trim().toLowerCase().split(/[-_]/, 1)[0] === "ne" ? "ne" : "en";
}

export function publicFormWorkflow(moduleKey: string, resourceKey: string): PublicFormWorkflow {
  return workflowByResource[resourceKey] ?? workflowByModule[moduleKey] ?? "inquiry";
}

export function publicFormFieldLabel(fieldKey: string, fallback: string, locale: unknown = "en") {
  return publicFormLocale(locale) === "ne" ? nepaliFieldLabels[fieldKey] ?? fallback : fallback;
}

export function publicFormSubmitLabel(label: string, locale: unknown = "en") {
  if (publicFormLocale(locale) !== "ne") return label;
  return ({ "Submit application": "आवेदन पठाउनुहोस्", "Send message": "सन्देश पठाउनुहोस्", Submit: "पठाउनुहोस्" } as Record<string, string>)[label] ?? label;
}

export function publicFormDescription(description: string | undefined, locale: unknown = "en") {
  if (!description || publicFormLocale(locale) !== "ne") return description;
  if (description === "Explore programmes and submit an application.") return "कार्यक्रमहरू हेर्नुहोस् र आवेदनबारे विद्यालयसँग छलफल गर्नुहोस्।";
  if (description === "Send a message to the team.") return "विद्यालय टोलीलाई सन्देश पठाउनुहोस्।";
  return description;
}

export function publicFormGuidance(workflow: PublicFormWorkflow, locale: unknown = "en") {
  if (publicFormLocale(locale) === "ne") {
    if (workflow === "application") return "आवेदन समीक्षा गर्न आवश्यक विवरण मात्र दिनुहोस्। फारम पठाउँदैमा भर्ना वा स्वीकृति सुनिश्चित हुँदैन।";
    if (workflow === "inquiry") return "विद्यालयसँग सम्पर्क सुरु गर्न यो फारम प्रयोग गर्नुहोस्। तपाईंले दिएको सम्पर्क विवरणमार्फत टोलीले जवाफ दिन सक्छ।";
    if (workflow === "legal_inquiry") return "फर्मसँग परामर्श अनुरोध गर्नुहोस्। यो फारम पठाउँदा भेटघाट निश्चित हुँदैन र वकिल–ग्राहक सम्बन्ध स्थापित हुँदैन। सुरक्षित रूपमा विवरण कसरी पठाउने भन्ने फर्मले पुष्टि नगरेसम्म गोप्य जानकारी नलेख्नुहोस्।";
    if (workflow === "booking") return "टोलीसँग समय वा स्थान अनुरोध गर्नुहोस्। टोलीले पुष्टि नगरेसम्म बुकिङ वा दर्ता निश्चित हुँदैन।";
    if (workflow === "order") return "टोलीले समीक्षा गर्न अर्डर अनुरोध पठाउनुहोस्। उपलब्धता र अन्तिम रकम छुट्टै पुष्टि गरिनेछ।";
    return "टोलीले समीक्षा गर्न अनुरोधित विवरण पठाउनुहोस्। यो फारम भुक्तानी भएको प्रमाण होइन।";
  }
  if (workflow === "legal_inquiry") return "Request a consultation with the firm. Sending this form does not schedule an appointment or create an attorney-client relationship. Please do not include confidential details until the firm confirms how to share them securely.";
  if (workflow === "application") return "Share the details the team needs to review this application. Sending the form does not confirm admission or acceptance.";
  if (workflow === "booking") return "Request a time or place with the team. Sending this form does not confirm the booking or registration.";
  if (workflow === "order") return "Send an order request for the team to review. Availability and the final total are confirmed separately.";
  if (workflow === "payment") return "Send the requested details for the team to review. This form is not proof that a payment was completed.";
  return "Use this form to start a conversation with the team. They can review the details and respond using the contact information you provide.";
}

export function publicFormSuccess(workflow: PublicFormWorkflow, locale: unknown = "en") {
  if (publicFormLocale(locale) === "ne") {
    if (workflow === "application") return "आवेदन प्राप्त भयो। विद्यालय टोलीले समीक्षा गरी थप जानकारीका लागि सम्पर्क गर्न सक्छ।";
    if (workflow === "inquiry") return "तपाईंको सन्देश प्राप्त भयो। विद्यालय टोलीले समीक्षा गरी जवाफ दिन सक्छ।";
    if (workflow === "legal_inquiry") return "परामर्श अनुरोध प्राप्त भयो। भेटघाट वा वकिल–ग्राहक सम्बन्ध पुष्टि भएको छैन।";
    if (workflow === "booking") return "अनुरोध प्राप्त भयो। टोलीले जवाफ नदिएसम्म यो निश्चित हुँदैन।";
    if (workflow === "order") return "अर्डर अनुरोध प्राप्त भयो। उपलब्धता र अन्तिम रकम पुष्टि हुन बाँकी छ।";
    return "भुक्तानी अनुरोध समीक्षा गर्न प्राप्त भयो। छुट्टै प्राप्त हुने भुक्तानी पुष्टि सुरक्षित राख्नुहोस्।";
  }
  if (workflow === "legal_inquiry") return "Your consultation request was received for review. The firm may contact you; no appointment or attorney-client relationship has been confirmed.";
  if (workflow === "application") return "Your application was received. The team can now review it and follow up.";
  if (workflow === "booking") return "Your request was received. It is not confirmed until the team responds.";
  if (workflow === "order") return "Your order request was received. Availability and the final total still need confirmation.";
  if (workflow === "payment") return "Your payment request was received for review. Keep any payment confirmation you receive separately.";
  return "Your message was received. The team can now review it and respond.";
}

export function publicFormGroups<T extends PublicFormField>(workflow: PublicFormWorkflow, fields: T[], locale: unknown = "en"): PublicFormGroup<T>[] {
  const contactKeys = /(^|_)(name|customer|applicant|email|phone|address|city|country|guardian|parent)(_|$)/i;
  const additionalKeys = /(^|_)(note|notes|message|comment|description|requirement|special|detail)(_|$)/i;
  const nepali = publicFormLocale(locale) === "ne";
  const groups: PublicFormGroup<T>[] = [
    { key: "contact", label: nepali ? "तपाईंको विवरण" : "About you", fields: [] },
    { key: "request", label: nepali ? nepaliWorkflowLabels[workflow] : workflowLabels[workflow], fields: [] },
    { key: "additional", label: nepali ? "थप जानकारी" : "Additional information", fields: [] },
  ];
  for (const field of fields) {
    if (contactKeys.test(field.key)) groups[0].fields.push(field);
    else if (additionalKeys.test(field.key)) groups[2].fields.push(field);
    else groups[1].fields.push(field);
  }
  return groups.filter((group) => group.fields.length);
}

export function publicFormOptionRequired(label: string, locale: unknown = "en") {
  return publicFormLocale(locale) === "ne"
    ? `${label} का लागि कम्तीमा एउटा विकल्प छान्नुहोस्।`
    : `Choose at least one option for ${label.toLowerCase()}.`;
}

export function publicFormFieldError(locale: unknown = "en") {
  return publicFormLocale(locale) === "ne"
    ? "हाइलाइट गरिएको विवरण जाँच गरी फेरि प्रयास गर्नुहोस्।"
    : "Please check the highlighted field and try again.";
}

export function publicFormChrome(locale: unknown = "en") {
  if (publicFormLocale(locale) === "ne") return {
    chooseOption: "विकल्प छान्नुहोस्",
    noOptions: "विकल्प उपलब्ध छैन",
    relationUnavailable: "यो अनुरोध अहिले उपलब्ध छैन। सहयोगका लागि टोलीलाई सम्पर्क गर्नुहोस्।",
    beforeSend: "पठाउनुअघि:",
    requiredHint: "* चिन्ह लगाइएका विवरण अनिवार्य छन्। यो अनुरोधका लागि आवश्यक विवरण मात्र दिनुहोस्।",
    sending: "पठाउँदै…",
    unavailable: "छान्नका लागि विकल्प उपलब्ध नभएकाले यो अनुरोध अहिले गर्न सकिँदैन।",
    genericFailure: "अनुरोध पठाउन सकिएन। विवरण जाँच गरी फेरि प्रयास गर्नुहोस्।",
    connectionFailure: "अनुरोध पुगेको पुष्टि भएन। तपाईंका विवरण यहीँ सुरक्षित छन्। जडान जाँचेर फेरि प्रयास गर्नुहोस्।",
    step: (current: number, total: number, label: string) => `${total} मध्ये ${current} चरण · ${label}`,
  };
  return {
    chooseOption: "Choose an option",
    noOptions: "No options available",
    relationUnavailable: "This request is not available yet. Please contact the team for help.",
    beforeSend: "Before you send:",
    requiredHint: "fields marked * are required. Only include information needed for this request.",
    sending: "Sending…",
    unavailable: "This request is currently unavailable because there are no options to choose from.",
    genericFailure: "We could not send this request. Please review your details and try again.",
    connectionFailure: "We could not confirm delivery. Your details are still here. Check your connection before trying again.",
    step: (current: number, total: number, label: string) => `Step ${current} of ${total} · ${label}`,
  };
}

export function publicFormRateLimit(retryAfterSeconds: number, locale: unknown = "en") {
  const seconds = Number.isFinite(retryAfterSeconds) ? Math.max(1, Math.ceil(retryAfterSeconds)) : 1;
  return publicFormLocale(locale) === "ne"
    ? `धेरै अनुरोध पठाइएका छन्। फेरि प्रयास गर्नुअघि ${seconds} सेकेन्ड पर्खनुहोस्। तपाईंका विवरण यहीँ सुरक्षित छन्।`
    : `Too many requests. Please wait ${seconds} seconds before trying again. Your details are still here.`;
}

export function fieldFromPublicError(detail: string, allowedFields: Iterable<string>) {
  const prefix = detail.split(":", 1)[0]?.trim();
  if (!prefix) return "";
  return new Set(allowedFields).has(prefix) ? prefix : "";
}
