import { useEffect, useState } from "react"
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom"
import { ArrowLeft, HardHat, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useApp } from "@/context/AppContext"
import { supabase } from "@/lib/supabase"
import { supervisorModules, supervisorPage } from "./supervisorAccess"

type Coverage = { name: string; expires: string; kind: string }

function CoverageList({ site, kind }: { site: string; kind: string }) {
  const [rows, setRows] = useState<Coverage[] | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    void supabase.rpc("supervisor_expiry", { site }).then(({ data, error }) => {
      if (!live) return
      setFailed(!!error)
      setRows(((data || []) as Coverage[]).filter((r) => r.kind === kind))
    })
    return () => {
      live = false
    }
  }, [site, kind])
  if (failed)
    return (
      <p role="alert">Unable to verify expiry dates. Contact the office.</p>
    )
  if (!rows) return <p>Loading records…</p>
  return (
    <>
      {!rows.length && <p>No expiry records for this site.</p>}
      {rows.map((r, i) => (
        <article className="rounded-xl border bg-card p-4" key={i}>
          <strong>{r.name}</strong>
          <p>
            {!r.expires
              ? "Expiry unavailable"
              : r.expires < new Date().toISOString().slice(0, 10)
                ? "Expired " + r.expires
                : "Expires " + r.expires}
          </p>
        </article>
      ))}
    </>
  )
}

function FollowUp({ id }: { id: string }) {
  const [message, setMessage] = useState("")
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState("")
  return (
    <form
      className="grid gap-2"
      onSubmit={async (e) => {
        e.preventDefault()
        setSaving(true)
        try {
          const { error } = await supabase.rpc("supervisor_follow_up", {
            report_id: id,
            message: message.trim(),
          })
          if (error) throw error
          setNotice("Note saved. Final closure remains with the office.")
          setMessage("")
        } catch {
          setNotice("Unable to save. Check your connection and report status.")
        } finally {
          setSaving(false)
        }
      }}
    >
      <textarea
        aria-label="Corrective action"
        className="rounded-md border bg-background p-2 text-sm"
        placeholder="Document a corrective action"
        value={message}
        minLength={3}
        maxLength={2000}
        required
        onChange={(e) => setMessage(e.target.value)}
      />
      <button
        className="justify-self-start rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-50"
        disabled={saving || message.trim().length < 3}
      >
        Save follow-up
      </button>
      <span role="status" className="text-sm">
        {notice}
      </span>
    </form>
  )
}

export function SupervisorRoute({ children }: { children: React.ReactNode }) {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const app = useApp()
  const {
    activeJob,
    jobsites,
    crew,
    submissions,
    foremanEmail,
    activeCrewIds,
  } = app
  const tab = new URLSearchParams(search).get("tab")
  const page = supervisorPage(pathname, tab)
  if (!page) return <Navigate to="/" replace />
  if (!activeJob.id || !jobsites.some((j) => j.id === activeJob.id))
    return (
      <div className="space-y-4 p-6">
        <h1 className="text-xl font-bold">No assigned sites</h1>
        <p>
          Ask your administrator to verify your company and site assignments.
        </p>
        <button onClick={app.logout}>Sign out</button>
      </div>
    )
  if (page === "form" || page === "home") return <>{children}</>
  if (page === "more") return <Navigate to="/?tab=modules" replace />
  const reportRows = submissions.filter((r) =>
    [
      "daily_checklist",
      "near_miss",
      "toolbox_talk",
      "equipment_inspection",
    ].includes(r.moduleType)
  )
  const queue = submissions.filter(
    (r) => r.foremanEmail === foremanEmail && r.syncStatus !== "synced"
  )
  const hazards = reportRows.filter(
    (r) =>
      r.moduleType === "near_miss" &&
      !r.data?.resolvedInField &&
      !["closed_by_admin", "resolved_by_boss"].includes(
        r.data?.resolutionStatus
      )
  )
  const heading =
    supervisorModules.find(([key]) => key === page)?.[1] ||
    (page === "reports"
      ? "Safety Reports"
      : page === "sync"
        ? "Sync Queue"
        : "My Profile")
  const list = page === "sync" ? queue : reportRows
  return (
    <section className="space-y-4 px-4 py-4 pb-12 text-sm">
      <Button variant="ghost" size="sm" onClick={() => navigate("/")}>
        <ArrowLeft />
        {app.language === "es" ? "Volver" : "Back"}
      </Button>
      <div className="rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-primary/5 to-card p-4">
        <p className="text-[10px] font-bold tracking-wider text-primary uppercase">
          Superintendent
        </p>
        <h1 className="text-xl font-black">{heading}</h1>
      </div>
      {page === "profile" && (
        <article className="space-y-3 rounded-2xl border border-border/70 bg-card p-4 shadow-2xs">
          <h2 className="font-semibold">{app.foremanName}</h2>
          <p>{foremanEmail}</p>
          <p>{app.companyName}</p>
          <label>
            Language{" "}
            <select
              className="rounded border bg-background p-2"
              value={app.language}
              onChange={(e) =>
                app.setLanguage(e.target.value === "es" ? "es" : "en")
              }
            >
              <option value="en">English</option>
              <option value="es">Español</option>
            </select>
          </label>
          <div className="flex flex-wrap gap-2 pt-2">
            <Button variant="outline" onClick={() => navigate("/support")}>
              Support
            </Button>
            <Button onClick={app.logout}>
              <LogOut />
              Sign out
            </Button>
          </div>
        </article>
      )}
      {page === "company-contacts" && (
        <article className="rounded-2xl border border-border/70 bg-card p-4 shadow-2xs">
          <h2 className="font-semibold">
            {activeJob.gcContact || activeJob.gcCompany || "Site contact"}
          </h2>
          <p>{activeJob.gcPhone || "No phone listed"}</p>
          <p>{activeJob.gcEmail}</p>
          <p className="mt-3">
            {activeJob.superintendent} {activeJob.superPhone}
          </p>
        </article>
      )}
      {page === "my-jobsites" &&
        jobsites.map((site) => (
          <button
            type="button"
            key={site.id}
            className="block w-full rounded-2xl border bg-card p-4 text-left shadow-2xs hover:bg-muted"
            onClick={() => {
              app.setActiveJobId(site.id)
              navigate("/")
            }}
          >
            <span className="font-bold">{site.name}</span>
            {site.id === activeJob.id && (
              <span className="ml-2 text-xs font-bold text-primary">
                Active
              </span>
            )}
          </button>
        ))}
      {page === "my-crew" && (
        <>
          <p className="text-sm">
            Select the active crew for this session. Site assignments stay
            unchanged.
          </p>
          {crew.map((w) => (
            <label
              key={w.id}
              className="flex items-center gap-3 rounded-lg border p-3"
            >
              <input
                type="checkbox"
                checked={activeCrewIds.includes(w.id)}
                onChange={() => app.toggleWorkerActive(w.id)}
              />
              <HardHat size={18} />
              {w.name} · {w.trade}
            </label>
          ))}
        </>
      )}
      {(page === "certifications" || page === "subcontractor-coi") && (
        <CoverageList
          key={page + activeJob.id}
          site={activeJob.id}
          kind={page}
        />
      )}
      {(page === "reports" || page === "sync") && (
        <>
          {!list.length && <p>No records to show.</p>}
          {list.map((r) => (
            <article
              className="space-y-1 rounded-2xl border border-border/70 bg-card p-4 shadow-2xs"
              key={r.id}
            >
              <strong>{r.title}</strong>
              <p className="text-sm">
                {r.foremanName} · {r.timestamp} · {r.syncStatus}
              </p>
              {page === "reports" && r.moduleType === "near_miss" && (
                <>
                  {Array.isArray(r.data?.siteFollowUps) &&
                    r.data.siteFollowUps.map(
                      (note: { message: string; at: string }, i: number) => (
                        <p key={i} className="text-sm">
                          {new Date(note.at).toLocaleDateString()} ·{" "}
                          {note.message}
                        </p>
                      )
                    )}
                  {hazards.includes(r) && r.syncStatus === "synced" && (
                    <FollowUp id={r.id} />
                  )}
                </>
              )}
              {page === "reports" && r.moduleType === "near_miss" && (
                <p>{hazards.includes(r) ? "Needs follow-up" : "Resolved"}</p>
              )}
              {page === "sync" &&
                (r.syncStatus === "draft" ? (
                  <Link
                    className="underline"
                    to={
                      "/modules/" +
                      r.moduleType.replaceAll("_", "-") +
                      "?draftId=" +
                      encodeURIComponent(r.id)
                    }
                  >
                    Resume
                  </Link>
                ) : (
                  <button
                    disabled={!app.isOnline}
                    className="underline"
                    onClick={() => app.syncSingleItem(r.id)}
                  >
                    Retry upload
                  </button>
                ))}
            </article>
          ))}
        </>
      )}
    </section>
  )
}
