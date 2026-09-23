import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { transform } from "@babel/standalone";

function load(relative, overrides = {}, globals = {}) {
  const file = resolve(relative);
  const source = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { esModuleInterop: true, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const loadedModule = { exports: {} };
  const require = (name) => {
    if (name in overrides) return overrides[name];
    if (name.endsWith(".json")) return JSON.parse(readFileSync(resolve(dirname(file), name), "utf8"));
    return load(name.startsWith("@/") ? `src/${name.slice(2)}.ts` : resolve(dirname(file), `${name}.ts`), overrides, globals);
  };
  vm.runInNewContext(source, { module: loadedModule, exports: loadedModule.exports, require, process, URL, URLSearchParams, Response, Request, Headers, AbortSignal, ...globals }, { filename: file });
  return loadedModule.exports;
}

const nav = load("src/lib/site-navigation.ts");
const manifest = {
  site: { tenant_key: "sample", canonical_domain: "sample.demo.bilzing.com" },
  navigation: { main: [{ label: "Home", href: "/" }, { label: "Home duplicate", href: "/" }, { label: "Broken", href: "/missing" }, { label: "Unsafe", href: "//evil.example" }] },
  pages: [{ path: "/", title: "Home" }],
  features: [{ path: "/services", title: "Services", module: "service_catalog", read: "services" }],
  modules: [{ key: "service_catalog", resources: [{ key: "services", public_read: true }] }],
};
assert.deepEqual(Array.from(nav.siteNavigationLinks(manifest), (link) => link.href), ["/"]);
const explicitlyConfiguredFeature = { ...manifest, navigation: { main: [{ label: "Services", href: "/services" }] } };
assert.deepEqual(Array.from(nav.siteNavigationLinks(explicitlyConfiguredFeature), (link) => link.href), ["/services"]);
const authoredDescription = { ...manifest, pages: [{ path: "/", title: "Home", excerpt: "A tenant-authored introduction." }], navigation: { main: [{ label: "Home", href: "/" }] } };
assert.equal(nav.siteNavigationLinks(authoredDescription)[0].description, "A tenant-authored introduction.");
assert.equal(nav.siteNavigationLinks(explicitlyConfiguredFeature)[0].description, undefined);
for (const value of ["//evil.example", "javascript:alert(1)", "/\\evil.example", "/bad\nlink"]) assert.equal(nav.safeHref(value), false);
assert.equal(nav.safeHref("/contact"), true);
assert.equal(nav.isCurrentLink({ href: "/services" }, "/services/consultation"), true);
assert.equal(nav.isCurrentLink({ href: "/" }, "/services"), false);
assert.equal(nav.isCurrentLink({ href: "/contact?topic=hello" }, "/contact"), true);
const hierarchy = [{ href: "/gallery/albums" }, { href: "/gallery/albums/featured" }];
assert.equal(nav.topLevelLinks(hierarchy).length, 1);
const directory = [{ href: "/", label: "Home" }, { href: "/gallery", label: "Gallery", description: "Our recent work" }, { href: "/gallery/albums", label: "Albums" }, { href: "/contact", label: "Contact" }];
assert.equal(nav.navigationGroups(directory).length, 3);
assert.equal(nav.navigationGroups(directory, "ALBUMS")[0].parent.href, "/gallery");
assert.equal(nav.navigationGroups(directory, "ALBUMS")[0].children.length, 1);
assert.equal(nav.navigationGroups(directory, "recent")[0].children.length, 1);
assert.equal(nav.navigationGroups(directory, "nothing matches").length, 0);
assert.equal(nav.navigationGroups(Array.from({ length: 37 }, (_, index) => ({ href: `/module-${index}`, label: `Module ${index}` }))).length, 37);
const css = ["globals", "styles/foundation", "styles/visual-system", "styles/editorial", "styles/states", "styles/experiences", "styles/commerce", "styles/presentations"]
  .map((name) => readFileSync(`src/app/${name}.css`, "utf8"))
  .join("\n");
assert.doesNotMatch(css, /animation-timeline\s*:/);
assert.doesNotMatch(css, /\.feature-navigation\s*\{[^}]*margin(?:-top)?:\s*-/);
assert.doesNotMatch(css, /\.gallery-grid article > div:last-child\s*\{[^}]*position:\s*absolute/);
assert.doesNotMatch(css, /\.js\s+\.section-anchor[^}]*opacity:\s*0/);
assert.doesNotMatch(css, /\[data-theme=["']?dark/);
const loadingSource = readFileSync("src/app/loading.tsx", "utf8");
assert.match(loadingSource, /SiteSkeleton/);
assert.doesNotMatch(loadingSource, /please wait/i);
const pageRendererSource = readFileSync("src/components/site-page-renderers.tsx", "utf8");
assert.match(pageRendererSource, /manifest\.modules\.some\(\(module\) => module\.key === "analytics"\)/);
const heroSandbox = load("src/lib/hero-sandbox.ts");
const brokenHeroDocument = heroSandbox.buildHeroDocument("const broken = <");
assert.match(brokenHeroDocument, /bilzing\.hero\.error/);
assert.match(brokenHeroDocument, /bilzing\.hero\.ping/);
assert.match(brokenHeroDocument, /flushSync\(\(\) => root\.render\(node\)\)/);
assert.match(brokenHeroDocument, /if \(!heroFailed\) report\("bilzing\.hero\.ready"\)/);
assert.doesNotMatch(brokenHeroDocument, /Hero runtime error/);
const adminHeroSandbox = load("../bilzing-cms-admin/lib/hero-sandbox.ts");
const adminHeroDocument = adminHeroSandbox.buildHeroDocument("render(<h1>Parity</h1>);");
for (const method of ["bilzing.site.get", "bilzing.cta.get", "bilzing.cta.activate", "bilzing.media.get", "bilzing.media.getSlot", "bilzing.capabilities.get", "bilzing.data.list", "bilzing.data.get", "bilzing.content.get", "bilzing.navigation.list", "bilzing.navigation.go", "bilzing.analytics.track", "bilzing.frame.resize"]) {
  assert.ok(brokenHeroDocument.includes(method), `consumer hero SDK is missing ${method}`);
  assert.ok(adminHeroDocument.includes(method), `admin hero SDK is missing ${method}`);
}
assert.match(brokenHeroDocument, /batch: \(\{ requests \}/);
assert.match(adminHeroDocument, /batch: \(\{ requests \}/);
for (const runtime of [brokenHeroDocument, adminHeroDocument]) {
  assert.match(runtime, /bridgeChannel/);
  assert.match(runtime, /requestIdPattern/);
  assert.match(runtime, /maxPendingRequests = 32/);
  assert.match(runtime, /too many pending requests/i);
  assert.match(runtime, /between one and eight requests/i);
  assert.match(runtime, /15000/);
  assert.match(runtime, /pagehide/);
}
assert.match(adminHeroDocument, /flushSync\(\(\) => root\.render\(node\)\)/);
const heroFrameSource = readFileSync("src/components/hero-frame.tsx", "utf8");
assert.match(heroFrameSource, /bilzing\.hero\.ping/);
assert.match(heroFrameSource, /message\.channel !== activeChannel/);
assert.match(heroFrameSource, /<iframe key=\{src \|\| compiledSource \|\| source\}/);
assert.match(heroFrameSource, /maxBridgeRequests = 32/);
assert.match(heroFrameSource, /maxBridgeResponseBytes = 256 \* 1024/);
assert.match(heroFrameSource, /readBoundedJson/);
assert.match(heroFrameSource, /Only search, ordering, page, page_size, and limit are supported query fields/);
assert.match(heroFrameSource, /new URL\(value, "https:\/\/bilzing\.invalid"\)\.origin/);
assert.doesNotMatch(heroFrameSource, /new URL\(value, window\.location\.origin\)/);
assert.match(heroFrameSource, /crypto\.randomUUID\(\)/);
assert.doesNotMatch(heroFrameSource, /setTimeout\(\(\) => setStatus\(\(current\) => current === "loading" \? "ready"/);
const adminHeroEditorSource = readFileSync("../bilzing-cms-admin/components/website/hero-editor.tsx", "utf8");
assert.match(adminHeroEditorSource, /message\.channel !== channel/);
assert.match(adminHeroEditorSource, /maxBridgeRequests = 32/);
assert.match(adminHeroEditorSource, /maxBridgeResponseBytes = 256 \* 1024/);
assert.match(adminHeroEditorSource, /readBoundedJson/);
assert.match(adminHeroEditorSource, /Only search, ordering, page, page_size, and limit are supported query fields/);
assert.match(adminHeroEditorSource, /bilzing\.hero\.ping/);
const compiledHeroDocument = heroSandbox.buildHeroDocument("render(<h1>EDITOR_ONLY_SOURCE</h1>);", "render(React.createElement(\"h1\", null, \"Hello\"));");
assert.doesNotMatch(compiledHeroDocument, /unpkg\.com\/\@babel/);
assert.match(compiledHeroDocument, /precompiledSource/);
assert.doesNotMatch(compiledHeroDocument, /EDITOR_ONLY_SOURCE/);
assert.match(compiledHeroDocument, /bilzing\.media\.get/);
const media = load("src/lib/media.ts");
const mediaManifest = {
  media: { "asset-1": { id: "asset-1", url: "https://cdn.example/school.webp", kind: "image", mime_type: "image/webp", dominant_color: "#345678", title: "School", alt: "Default school description" } },
  media_presets: { editorial_wide: { key: "editorial_wide", label: "Wide editorial image", role: "Evidence", aspect_ratio: "3 / 2", min_width: 1200, min_height: 800, sizes: "(max-width: 900px) 100vw, 1200px", fit: "cover", priority: false } },
};
assert.equal(media.resolveMedia(mediaManifest, { media_id: "asset-1" }).src, "https://cdn.example/school.webp");
assert.equal(media.resolveMedia(mediaManifest, { media_id: "asset-1", alt: "Contextual description" }).alt, "Contextual description");
assert.equal(media.resolveMedia(mediaManifest, { media_id: "asset-1", decorative: true }).alt, "");
const presetMedia = media.resolveMedia(mediaManifest, { media_id: "asset-1", preset: "editorial_wide" });
assert.equal(presetMedia.preset?.aspect_ratio, "3 / 2");
assert.equal(presetMedia.dominantColor, "#345678");
assert.equal(
  JSON.stringify(media.mediaPresentation(presetMedia, "100vw")),
  JSON.stringify({ className: "media-preset-editorial-wide", fit: "cover", priority: false, sizes: "(max-width: 900px) 100vw, 1200px", objectPosition: "50% 50%" }),
);
const focusedMedia = media.resolveMedia(mediaManifest, { media_id: "asset-1", preset: "editorial_wide", caption: "Science lab", focal_point: { x: 0.25, y: 0.7 } });
assert.equal(focusedMedia.caption, "Science lab");
assert.equal(media.mediaPresentation(focusedMedia, "100vw").objectPosition, "25% 70%");
const embeddedFeatured = { id: "post-image", url: "https://cdn.example/news.webp", kind: "image", mime_type: "image/webp", title: "News", alt: "Students sharing project work" };
assert.equal(media.resolveMedia({ media: {} }, { featured_media_id: "post-image", featured_media: embeddedFeatured }).src, "https://cdn.example/news.webp");
assert.equal(media.resolveMedia({ media: {} }, { photo_media: embeddedFeatured }).src, "https://cdn.example/news.webp");
assert.equal(media.resolveMedia({ media: {} }, { media_id: "post-image", media: embeddedFeatured }).src, "https://cdn.example/news.webp");
assert.equal(media.resolveMedia({ media: {} }, { featured_media_id: "post-image", featured_media: embeddedFeatured }).alt, "Students sharing project work");
assert.equal(media.resolveMedia({ media: {} }, { featured_media_id: "different", featured_media: embeddedFeatured }).src, "");
assert.equal(media.resolveMedia({ media: {} }, { src: "/legacy.webp" }).src, "/legacy.webp");
assert.equal(media.resolveMedia({ media: {} }, { featured_image: "/legacy-featured.webp" }).src, "/legacy-featured.webp");
assert.equal(media.resolveMedia({ media: {} }, { src: "javascript:alert(1)" }).src, "");
const formWorkflow = load("src/lib/form-workflow.ts");
assert.equal(formWorkflow.publicFormWorkflow("admissions", "applications"), "application");
assert.equal(formWorkflow.publicFormWorkflow("booking", "appointments"), "booking");
assert.equal(formWorkflow.publicFormWorkflow("product_catalog", "inquiries"), "inquiry");
assert.equal(formWorkflow.publicFormLocale("ne-NP"), "ne");
assert.equal(formWorkflow.publicFormLocale("en-US"), "en");
assert.equal(formWorkflow.publicFormFieldLabel("applicant", "Applicant", "ne"), "विद्यार्थीको नाम");
assert.equal(formWorkflow.publicFormFieldLabel("custom_applicant_reference", "Preferred learner", "ne"), "Preferred learner");
assert.equal(formWorkflow.publicFormSubmitLabel("Submit application", "ne"), "आवेदन पठाउनुहोस्");
assert.equal(formWorkflow.publicFormDescription("Send a message to the team.", "ne"), "विद्यालय टोलीलाई सन्देश पठाउनुहोस्।");
assert.match(formWorkflow.publicFormChrome("ne").requiredHint, /अनिवार्य छन्/);
assert.match(formWorkflow.publicFormGuidance("application", "ne"), /भर्ना वा स्वीकृति सुनिश्चित हुँदैन/);
assert.match(formWorkflow.publicFormSuccess("application", "ne"), /आवेदन प्राप्त भयो/);
assert.match(formWorkflow.publicFormRateLimit(42, "ne"), /42/);
assert.match(formWorkflow.publicFormGuidance("legal_inquiry"), /does not schedule an appointment/i);
assert.match(formWorkflow.publicFormSuccess("legal_inquiry"), /no appointment or attorney-client relationship/i);
const { lawHeroStarter } = load("src/experiences/law_firm/hero-starter.ts");
assert.doesNotThrow(() => transform(lawHeroStarter, { presets: [["react", { runtime: "classic" }]] }));
for (const method of ["site.get", "cta.get", "media.get", "data.list", "cta.activate"]) assert.match(lawHeroStarter, new RegExp(`bilzing\\.${method.replace(".", "\\.")}`));
assert.doesNotMatch(lawHeroStarter, /fetch\(|tenant_key|X-Tenant-Key|attorney-client relationship has been confirmed/i);
assert.match(lawHeroStarter, /boxSizing: "border-box"/);
assert.match(lawHeroStarter, /new ResizeObserver\(measure\)/);
assert.match(lawHeroStarter, /getBoundingClientRect\(\)\.height/);
assert.match(formWorkflow.publicFormGuidance("booking"), /does not confirm/i);
assert.match(formWorkflow.publicFormSuccess("order"), /final total/i);
assert.equal(formWorkflow.fieldFromPublicError("email: Enter a valid email address.", ["name", "email"]), "email");
assert.equal(formWorkflow.fieldFromPublicError("Internal server error", ["name", "email"]), "");
const applicationGroups = formWorkflow.publicFormGroups("application", [
  { key: "applicant_name" }, { key: "email" }, { key: "program" }, { key: "start_date" }, { key: "notes" },
]);
assert.deepEqual(Array.from(applicationGroups, (group) => group.label), ["About you", "Application details", "Additional information"]);
assert.deepEqual(Array.from(applicationGroups[0].fields, (field) => field.key), ["applicant_name", "email"]);
const nepaliGroups = formWorkflow.publicFormGroups("application", [{ key: "applicant" }, { key: "program" }, { key: "notes" }], "ne-NP");
assert.deepEqual(Array.from(nepaliGroups, (group) => group.label), ["तपाईंको विवरण", "आवेदन विवरण", "थप जानकारी"]);
const purposes = load("src/lib/page-purpose.ts");
assert.equal(purposes.pagePurpose("/"), "landing");
assert.equal(purposes.pagePurpose("/products", undefined, { read: "products" }), "collection");
assert.equal(purposes.pagePurpose("/products/example", undefined, { read: "products", identifier: "example" }), "detail");
assert.equal(purposes.pagePurpose("/contact", { sections: [{ type: "contact" }] }), "contact");
assert.equal(purposes.pagePurpose("/admissions", { sections: [{ type: "admission_form" }] }), "conversion");
const schoolPageKind = load("src/experiences/school/page-kind.ts");
const schoolAdmissions = load("src/experiences/school/admissions.ts");
assert.equal(schoolPageKind.isSchoolAboutPage("/about", "About"), true);
assert.equal(schoolPageKind.isSchoolAboutPage("/our-school", "Our School"), true);
assert.equal(schoolPageKind.isSchoolAboutPage("/admissions", "Admissions"), false);
assert.equal(schoolPageKind.isSchoolAboutPage("/", "Home"), false);
assert.equal(schoolPageKind.isSchoolAboutPage("/campus", "About the school"), true);
assert.equal(schoolPageKind.isSchoolPrincipalRecord({ role: "Principal" }), true);
assert.equal(schoolPageKind.isSchoolPrincipalRecord({ role: "Head Teacher" }), true);
assert.equal(schoolPageKind.isSchoolPrincipalRecord({ role: "Teacher" }), false);
assert.equal(schoolPageKind.isSchoolPrincipalPortrait("Maya Shrestha", "Principal", "Students walking through a contemporary school campus"), false);
assert.equal(schoolPageKind.isSchoolPrincipalPortrait("Maya Shrestha", "Principal", "Portrait of Maya Shrestha, school principal"), true);
assert.equal(schoolPageKind.isSchoolPrincipalPortrait("Maya Shrestha", "Principal", "Portrait of a school leader"), true);
assert.equal(schoolPageKind.isSchoolPrincipalPortrait("Maya Shrestha", "Principal", ""), false);
assert.equal(schoolPageKind.isSchoolNamedPortrait("Arjun Rai", "Portrait of Arjun Rai, Head of Learning"), true);
assert.equal(schoolPageKind.isSchoolNamedPortrait("Maya Shrestha", "Students walking through a contemporary school campus"), false);
assert.equal(schoolPageKind.isSchoolNamedPortrait("Maya Shrestha", "Portrait of Maya Shrestha with her class"), false);
assert.equal(schoolPageKind.isSchoolMediaRightsCurrent("unknown", null, "2026-04-30"), true);
assert.equal(schoolPageKind.isSchoolMediaRightsCurrent("cleared", "2026-04-30", "2026-04-30"), true);
assert.equal(schoolPageKind.isSchoolMediaRightsCurrent("restricted", null, "2026-04-30"), false);
assert.equal(schoolPageKind.isSchoolMediaRightsCurrent("expired", null, "2026-04-30"), false);
assert.equal(schoolPageKind.isSchoolMediaRightsCurrent("cleared", "2026-04-29", "2026-04-30"), false);
assert.equal(schoolPageKind.isSchoolMediaRightsCurrent("cleared", "2026-02-31", "2026-02-20"), false);
assert.equal(schoolPageKind.isSchoolDemoPlaceholder("This demonstration page is ready for the Blog and News module. Editors can publish stories from Bilzing Admin."), true);
assert.equal(schoolPageKind.isSchoolDemoPlaceholder("Families can read school announcements and community stories here."), false);
assert.equal(schoolPageKind.schoolAboutExcerpt("/about", "About", "The same authored introduction.", [{ body: "  The same   authored introduction. " }]), "");
assert.equal(schoolPageKind.schoolAboutExcerpt("/admissions", "Admissions", "Keep this introduction.", [{ body: "Keep this introduction." }]), "Keep this introduction.");
assert.equal(schoolPageKind.schoolAuthoredExcerpt("Learn about the school.", [{ body: " Learn about   the school. " }]), "");
assert.equal(schoolPageKind.schoolAuthoredExcerpt("A distinct summary.", [{ body: "Longer authored section content." }]), "A distinct summary.");
assert.equal(schoolPageKind.applicationWindowState("2026-05-01", "2026-06-01", "2026-04-30"), "upcoming");
assert.equal(schoolPageKind.applicationWindowState("2026-04-01", "2026-06-01", "2026-04-30"), "open");
assert.equal(schoolPageKind.applicationWindowState("2026-04-01", "2026-04-29", "2026-04-30"), "closed");
assert.equal(schoolPageKind.applicationWindowState(null, null, "2026-04-30"), "unspecified");
assert.equal(schoolPageKind.applicationWindowState("2026-02-31", null, "2026-02-20"), "unspecified");
const schoolProgrammesForIntake = [
  { title: "Open programme", application_start: "2026-04-01", application_end: "2026-06-01" },
  { title: "Future programme", application_start: "2026-05-01", application_end: "2026-06-01" },
  { title: "Closed programme", application_start: "2026-03-01", application_end: "2026-04-29" },
  { title: "Unscheduled programme" },
];
const eligibleProgrammeChoices = schoolAdmissions.schoolApplicationChoices(schoolProgrammesForIntake, "2026-04-30");
assert.deepEqual(Array.from(eligibleProgrammeChoices, (choice) => choice.value), ["Open programme"]);
assert.equal(schoolAdmissions.schoolProgrammeCanAcceptApplication(schoolProgrammesForIntake[0], eligibleProgrammeChoices, "2026-04-30"), true);
assert.equal(schoolAdmissions.schoolProgrammeCanAcceptApplication(schoolProgrammesForIntake[3], eligibleProgrammeChoices, "2026-04-30"), false);
const oldAdmissionsStep = { title: "Submit an application", description: "Share the required details online." };
assert.equal(schoolAdmissions.schoolAdmissionsJourneyItem(oldAdmissionsStep, true, "/contact"), oldAdmissionsStep);
const honestAdmissionsStep = schoolAdmissions.schoolAdmissionsJourneyItem(oldAdmissionsStep, false, "/contact", "en");
assert.equal(honestAdmissionsStep.title, "Ask about admissions");
assert.equal(honestAdmissionsStep.href, "/contact");
assert.match(honestAdmissionsStep.description, /has not published a current application window/);
const nepaliAdmissionsStep = schoolAdmissions.schoolAdmissionsJourneyItem(oldAdmissionsStep, false, "/contact", "ne-NP");
assert.equal(nepaliAdmissionsStep.title, "भर्नाबारे सोध्नुहोस्");
const schoolNoticeContracts = load("src/experiences/school/notices.ts");
assert.equal(schoolNoticeContracts.safeSchoolMediaHref("/media/publication.pdf"), "/media/publication.pdf");
assert.equal(schoolNoticeContracts.safeSchoolMediaHref("https://media.example.test/publication.pdf"), "https://media.example.test/publication.pdf");
assert.equal(schoolNoticeContracts.safeSchoolMediaHref("http://localhost:8000/media/publication.pdf"), "http://localhost:8000/media/publication.pdf");
for (const value of ["javascript:alert(1)", "//media.example.test/publication.pdf", "http://media.example.test/publication.pdf", "/bad\\path"]) {
  assert.equal(schoolNoticeContracts.safeSchoolMediaHref(value), "");
}
const approvedPdf = { id: "asset-1", url: "https://media.example.test/handbook.pdf", kind: "document", mime_type: "application/pdf", bytes: 1024, title: "Family handbook" };
assert.equal(schoolNoticeContracts.schoolPublicationFile({ file_media_id: "asset-1", file_media: approvedPdf }).id, "asset-1");
assert.equal(schoolNoticeContracts.schoolPublicationFile({ file_media_id: "other-asset", file_media: approvedPdf }), null);
assert.equal(schoolNoticeContracts.schoolPublicationFile({ file_media_id: "asset-1", file_media: { ...approvedPdf, kind: "image" } }), null);
assert.equal(schoolNoticeContracts.schoolNoticeAttachments({ attachments: [approvedPdf, { ...approvedPdf, id: "bad", url: "javascript:alert(1)" }] }).length, 1);
assert.equal(schoolNoticeContracts.isCurrentSchoolRecord({ expires_at: "2026-04-29" }, "2026-04-30"), false);
assert.equal(schoolNoticeContracts.isCurrentSchoolRecord({ expires_at: "2026-04-30" }, "2026-04-30"), true);
assert.equal(schoolNoticeContracts.isCurrentSchoolRecord({ expires_at: "2026-02-31" }, "2026-02-20"), false);
assert.equal(schoolNoticeContracts.isCurrentSchoolRecord({ published_at: "2026-04-30T12:00:00Z" }, "2026-04-30", Date.parse("2026-04-30T11:00:00Z")), false);
assert.deepEqual(Array.from(schoolNoticeContracts.orderSchoolNotices([
  { slug: "latest", published_at: "2026-04-29T00:00:00Z" },
  { slug: "pinned-later", is_pinned: true, pin_order: 2 },
  { slug: "pinned-first", is_pinned: true, pin_order: 1 },
]).map((record) => record.slug)), ["pinned-first", "pinned-later", "latest"]);
assert.deepEqual(Array.from(schoolNoticeContracts.schoolNoticeParagraphs("First paragraph.\n\nSecond paragraph.")), ["First paragraph.", "Second paragraph."]);
assert.equal(schoolNoticeContracts.formatSchoolFileSize(1024), "1 KB");
const cachePolicy = load("src/lib/public-cache-policy.ts");
assert.equal(cachePolicy.isTimeSensitivePublicResource("blog", "notices"), true);
assert.equal(cachePolicy.isTimeSensitivePublicResource("document_management", "publications"), true);
assert.equal(cachePolicy.isTimeSensitivePublicResource("blog", "posts"), false);
const sectionFeatures = load("src/lib/section-features.ts");
assert.equal(sectionFeatures.sectionFeature({ type: "products" }).read, "products");
assert.equal(sectionFeatures.sectionFeature({ type: "admission_form" }).create, "applications");
assert.equal(sectionFeatures.sectionUsesFeature({ type: "admission_form" }, "admissions", undefined, "applications"), true);
assert.equal(sectionFeatures.sectionUsesFeature({ type: "admission_form" }, "admissions", "programs"), true);
assert.equal(sectionFeatures.sectionCreateResourceKey({ type: "catalog", module: "admissions", resource: "programs" }, true), undefined);
assert.equal(sectionFeatures.sectionCreateResourceKey({ type: "catalog", module: "property_listings", resource: "properties" }, true), undefined);
assert.equal(sectionFeatures.sectionCreateResourceKey({ type: "admission_form" }, true), "applications");
assert.equal(sectionFeatures.sectionCreateResourceKey({ type: "contact" }, false), "inquiries");
const sample = load("src/lib/sample-content.ts");
assert.equal(sample.sampleRecords(manifest, "services").length, 3);
assert.equal(sample.sampleRecords({ ...manifest, site: { canonical_domain: "customer.example" } }, "services").length, 0);
assert.equal(sample.sampleRecords({ ...manifest, site: { canonical_domain: "tenant.demo.customer.example" } }, "services").length, 0);
assert.equal(sample.sampleRecords(manifest, "payment-methods").length, 0);
assert.equal(sample.sampleRecords(manifest, "reviews").length, 0);
const starter = { type: "rich_text", body: "Replace this starter copy with your main services, packages, or areas of expertise." };
assert.equal(sample.sampleStarterSection(manifest, starter).type, "feature_grid");
assert.equal(sample.sampleStarterSection(manifest, { ...starter, body: "Our actual service description" }), null);
assert.equal(sample.sampleStarterSection({ ...manifest, site: { canonical_domain: "customer.example" } }, starter), null);

class NextResponse extends Response {
  static json(data, init) { const headers = new Headers(init?.headers); headers.set("content-type", "application/json"); return new NextResponse(JSON.stringify(data), { ...init, headers }); }
}
const formManifest = { site: { tenant_key: "sample" }, modules: [{ key: "contact", resources: [{ key: "inquiries", public_create: true, public_endpoint: "/api/v1/inquiries/", public_create_fields: ["name"] }] }] };
const request = (payload, cookie = "") => new Request("https://sample.demo.bilzing.com/api/public-submit", { method: "POST", headers: { host: "sample.demo.bilzing.com", "content-type": "application/json", ...(cookie ? { cookie } : {}) }, body: JSON.stringify(payload) });
const payload = { module: "contact", resource: "inquiries", payload: { name: "Test" } };
let calls = [];
let upstream = Response.json({ name: ["This field is required."] }, { status: 400 });
let fail = false;
const route = load("src/app/api/public-submit/route.ts", { "next/server": { NextResponse } }, { fetch: async (url, options) => {
  calls.push({ url, options });
  if (fail) throw new Error("Network unavailable");
  if (url.includes("site-manifest")) return Response.json(formManifest);
  return upstream.clone();
} });
let response = await route.POST(request(payload));
assert.equal(response.status, 400);
assert.match((await response.json()).detail, /name: This field is required/);
assert.equal(calls[1].options.headers["X-Tenant-Key"], "sample");
upstream = Response.json({ code: "rate_limited", detail: "Too many requests. Please wait before trying again.", rate_limit: { retry_after_seconds: 42 } }, {
  status: 429,
  headers: { "Retry-After": "42", "X-RateLimit-Scope": "public_write", "X-RateLimit-Limit": "120/min" },
});
response = await route.POST(request(payload));
assert.equal(response.status, 429);
assert.equal(response.headers.get("Retry-After"), "42");
assert.equal(response.headers.get("X-RateLimit-Scope"), "public_write");
assert.equal((await response.json()).retry_after_seconds, 42);
upstream = new Response(null, { status: 201 });
response = await route.POST(request(payload));
assert.equal(response.status, 202);
calls = [];
response = await route.POST(request(payload, "bilzing_site_preview=signed%3Atoken"));
assert.equal(response.status, 202);
assert.match(calls[0].url, /preview=signed%3Atoken/);
assert.equal(calls[1].options.headers["X-Site-Preview"], "signed:token");
response = await route.POST(request({ ...payload, payload: { secret: "no" } }));
assert.equal(response.status, 400);
response = await route.POST(request({ ...payload, payload: [] }));
assert.equal(response.status, 400);
fail = true;
response = await route.POST(request(payload));
assert.equal(response.status, 502);
console.log("Consumer regression checks passed: authored navigation, loading and hero fallbacks, sample isolation, submission validation, tenant headers, and network failure.");

const mockEnv = { CMS_MOCK_MODE: "true", CMS_MOCK_LOCAL: "1" };
const mockGlobals = { process: { env: mockEnv }, fetch: () => { throw new Error("Mock mode must never use the network"); } };
const fixtures = load("src/lib/mock/fixtures.ts", {}, mockGlobals);
const mockBackend = load("src/lib/mock/backend.ts", {}, mockGlobals);
const mockTransport = load("src/lib/cms-fetch.ts", {}, mockGlobals);
const mockRoute = load("src/app/api/public-submit/route.ts", { "next/server": { NextResponse }, "@/lib/cms-fetch": mockTransport }, mockGlobals);
const localRequest = (body) => new Request("http://localhost/api/public-submit", { method: "POST", headers: { host: "localhost", "content-type": "application/json" }, body: JSON.stringify(body) });
const contact = { module: "contact_management", resource: "inquiries", payload: { name: "Test", email: "test@example.test", message: "Test" } };
assert.equal((await mockRoute.POST(localRequest(contact))).status, 202);
assert.equal((await mockRoute.POST(localRequest({ ...contact, payload: { ...contact.payload, email: "invalid" } }))).status, 400);
assert.equal((await mockRoute.POST(localRequest({ ...contact, payload: { ...contact.payload, private: true } }))).status, 400);
const localManifest = fixtures.mockManifest("localhost");
mockEnv.CMS_MOCK_EXPERIENCE = "law_firm";
const lawManifest = fixtures.mockManifest("localhost");
assert.equal(lawManifest.experience.id, "law_firm");
assert.equal(lawManifest.pages[0].sections[0].type, "hero");
assert.equal(fixtures.mockRecords("service_catalog", "services").length, 3);
assert.equal(fixtures.mockRecords("case_management", "cases").length, 0);
delete mockEnv.CMS_MOCK_EXPERIENCE;
const features = load("src/lib/public-features.ts");
for (const feature of features.publicFeatures) assert.ok(features.resolvePublicFeature(localManifest, feature.path), feature.path);
const aliasedNewsManifest = {
  ...localManifest,
  features: [{ path: "/news", module: "blog", read: "posts", title: "News", description: "School news", detail: true }],
};
assert.equal(features.featureDetailHref(aliasedNewsManifest, "blog", "posts", { slug: "design-lab" }), "/news/design-lab");
assert.equal(features.resolvePublicFeature(aliasedNewsManifest, "/news/design-lab")?.identifier, "design-lab");
for (const entry of localManifest.modules) {
  for (const resource of entry.resources.filter((resource) => resource.public_read)) {
    const result = await mockTransport.cmsFetch(`http://unreachable.invalid${resource.public_endpoint}`, { headers: { "X-Tenant-Key": "local-mock" } });
    assert.equal(result.status, 200);
    assert.ok(Array.isArray((await result.json()).results));
  }
}
assert.equal((await mockBackend.mockFetch("http://mock.invalid/unknown")).status, 404);
assert.equal((await mockBackend.mockFetch("http://mock.invalid/api/v1/public/site-manifest/?hostname=customer.example")).status, 404);
mockEnv.CMS_MOCK_MODULES = "product_catalog";
assert.equal(fixtures.mockManifest("localhost").modules.length, 1);
assert.equal((await mockRoute.POST(localRequest(contact))).status, 404);
mockEnv.CMS_MOCK_MODULES = "all";
mockEnv.CMS_MOCK_SCENARIO = "empty";
const resourceUrl = "http://mock.invalid/api/v1/products/";
const resourceInit = { headers: { "X-Tenant-Key": "local-mock" } };
assert.equal((await (await mockBackend.mockFetch(resourceUrl, resourceInit)).json()).results.length, 0);
mockEnv.CMS_MOCK_SCENARIO = "read-error";
assert.equal((await mockBackend.mockFetch(resourceUrl, resourceInit)).status, 503);
mockEnv.CMS_MOCK_SCENARIO = "submit-error";
assert.equal((await mockRoute.POST(localRequest(contact))).status, 400);
mockEnv.CMS_MOCK_LOCAL = "0";
await assert.rejects(() => mockBackend.mockFetch(resourceUrl, resourceInit), /local only/);
mockEnv.CMS_MOCK_LOCAL = "1";
mockEnv.VERCEL = "1";
await assert.rejects(() => mockBackend.mockFetch(resourceUrl, resourceInit), /local only/);
console.log("Mock checks passed: every visitor route and public collection, no network, module selection, validation, scenarios and local-only guards.");
