export const supervisorModules = [
  ["daily-checklist", "Daily checklist"],
  ["toolbox-talk", "Toolbox Talk"],
  ["jha", "Job Hazard Analysis (JHA)"],
  ["worker-attendance", "Attendance"],
  ["near-miss", "Near miss"],
  ["equipment-inspection", "Equipment inspection"],
  ["claim-alert", "Claim alert"],
  ["my-jobsites", "My jobsites"],
  ["my-crew", "My crew"],
  ["jobsite-setup", "Site safety setup"],
  ["add-equipment", "Request equipment"],
  ["certifications", "Certification status"],
  ["subcontractor-coi", "Subcontractor COI status"],
  ["emergency-info", "Emergency information"],
  ["company-contacts", "Site contacts"],
  ["faq-knowledge", "Safety FAQ"],
] as const

export function supervisorPage(path: string, tab: string | null) {
  if (path === "/") return tab === "reports" || tab === "more" ? tab : "home"
  if (path === "/settings") return "profile"
  if (path === "/support") return "form"
  if (path === "/sync") return "sync"
  const slug = path.replace(/^\/modules\//, "")
  if (slug === "attendance" || slug === "faq") return "form"
  if (!supervisorModules.some(([id]) => id === slug)) return null
  return [
    "my-jobsites",
    "my-crew",
    "certifications",
    "subcontractor-coi",
    "company-contacts",
  ].includes(slug)
    ? slug
    : "form"
}
