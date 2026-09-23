export function isTimeSensitivePublicResource(moduleKey: string, resourceKey: string | undefined) {
  return (moduleKey === "blog" && resourceKey === "notices") ||
    (moduleKey === "document_management" && resourceKey === "publications");
}
