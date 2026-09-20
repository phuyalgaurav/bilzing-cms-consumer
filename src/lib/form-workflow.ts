export type PublicFormWorkflow = "inquiry" | "application" | "booking" | "order" | "payment";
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

export function publicFormWorkflow(moduleKey: string, resourceKey: string): PublicFormWorkflow {
  return workflowByResource[resourceKey] ?? workflowByModule[moduleKey] ?? "inquiry";
}

export function publicFormGuidance(workflow: PublicFormWorkflow) {
  if (workflow === "application") return "Share the details the team needs to review this application. Sending the form does not confirm admission or acceptance.";
  if (workflow === "booking") return "Request a time or place with the team. Sending the form does not confirm the booking or registration.";
  if (workflow === "order") return "Send an order request for the team to review. Availability and the final total are confirmed separately.";
  if (workflow === "payment") return "Send the requested details for the team to review. This form is not proof that a payment was completed.";
  return "Use this form to start a conversation with the team. They can review the details and respond using the contact information you provide.";
}

export function publicFormSuccess(workflow: PublicFormWorkflow) {
  if (workflow === "application") return "Your application was received. The team can now review it and follow up.";
  if (workflow === "booking") return "Your request was received. It is not confirmed until the team responds.";
  if (workflow === "order") return "Your order request was received. Availability and the final total still need confirmation.";
  if (workflow === "payment") return "Your payment request was received for review. Keep any payment confirmation you receive separately.";
  return "Your message was received. The team can now review it and respond.";
}

export function publicFormGroups<T extends PublicFormField>(workflow: PublicFormWorkflow, fields: T[]): PublicFormGroup<T>[] {
  const contactKeys = /(^|_)(name|customer|applicant|email|phone|address|city|country|guardian|parent)(_|$)/i;
  const additionalKeys = /(^|_)(note|notes|message|comment|description|requirement|special|detail)(_|$)/i;
  const labels: Record<PublicFormWorkflow, string> = {
    inquiry: "Request details",
    application: "Application details",
    booking: "Booking details",
    order: "Order details",
    payment: "Payment details",
  };
  const groups: PublicFormGroup<T>[] = [
    { key: "contact", label: "About you", fields: [] },
    { key: "request", label: labels[workflow], fields: [] },
    { key: "additional", label: "Additional information", fields: [] },
  ];
  for (const field of fields) {
    if (contactKeys.test(field.key)) groups[0].fields.push(field);
    else if (additionalKeys.test(field.key)) groups[2].fields.push(field);
    else groups[1].fields.push(field);
  }
  return groups.filter((group) => group.fields.length);
}

export function fieldFromPublicError(detail: string, allowedFields: Iterable<string>) {
  const prefix = detail.split(":", 1)[0]?.trim();
  if (!prefix) return "";
  return new Set(allowedFields).has(prefix) ? prefix : "";
}
