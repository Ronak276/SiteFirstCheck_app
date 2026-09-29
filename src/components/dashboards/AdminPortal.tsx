import * as React from "react"
import { useApp } from "@/context/AppContext"
import { TRADES_LIST } from "@/data/mockData"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Plus,
} from "lucide-react"

export function AdminPortal() {
  const { submissions } = useApp()

  const [activeAdminTab, setActiveAdminTab] = React.useState<"companies" | "trades" | "requests">("companies")
  const [newCompanyName, setNewCompanyName] = React.useState("")
  const [newCompanyTrade, setNewCompanyTrade] = React.useState(TRADES_LIST[0])
  const [newCompanyEmail, setNewCompanyEmail] = React.useState("")

  const [companies, setCompanies] = React.useState([
    {
      id: "c-1",
      name: "Titan Concrete & Masonry Contractors LLC",
      trade: "Concrete & Masonry",
      usersCount: 14,
      status: "active",
      routingEmail: "mvance.boss@titanconcrete-ca.com",
    },
    {
      id: "c-2",
      name: "Summit Heights Structural Steel Inc",
      trade: "Structural Steel & Rigging",
      usersCount: 8,
      status: "active",
      routingEmail: "safety@summitsteel-west.com",
    },
    {
      id: "c-3",
      name: "Pacific Horizon Commercial Roofing",
      trade: "Roofing & Waterproofing",
      usersCount: 12,
      status: "active",
      routingEmail: "operations@pacifichorizonroofing.com",
    },
  ])

  const handleAddCompany = () => {
    if (!newCompanyName) return
    setCompanies((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}`,
        name: newCompanyName,
        trade: newCompanyTrade,
        usersCount: 4,
        status: "active",
        routingEmail: newCompanyEmail || "admin@company.com",
      },
    ])
    setNewCompanyName("")
    setNewCompanyEmail("")
  }

  const coiAndClaimRequests = submissions.filter(
    (s) => s.moduleType === "customer_coi" || s.moduleType === "claim_alert" || s.moduleType === "add_equipment"
  )

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-8">
      {/* Super-Admin Header Banner - Clean Light Mode */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-500/15 via-amber-500/5 to-card p-4 text-foreground shadow-2xs border border-amber-500/30 space-y-2.5">
        <div className="flex items-center justify-between mb-0.5">
          <Badge className="bg-amber-600 text-white font-bold text-[10px] px-2.5 py-0.5 shadow-2xs">
            APP SUPER-ADMIN CONSOLE
          </Badge>
          <span className="text-[10.5px] text-muted-foreground font-mono font-semibold">Reliable Risk System</span>
        </div>
        <h2 className="text-base font-black tracking-tight text-foreground leading-snug">Client Company & Library Master Control</h2>
        <p className="text-xs text-muted-foreground font-medium leading-relaxed">
          Onboard customer companies, assign 20+ trade libraries, and route insurance requests.
        </p>
      </div>

      <div className="flex items-stretch gap-1 p-1 rounded-2xl bg-muted/60 border border-border/60 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveAdminTab("companies")}
          className={`flex-1 min-h-[38px] py-1.5 px-2 rounded-xl text-center flex items-center justify-center transition-all cursor-pointer ${
            activeAdminTab === "companies"
              ? "bg-background text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>Companies ({companies.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveAdminTab("trades")}
          className={`flex-1 min-h-[38px] py-1.5 px-2 rounded-xl text-center flex items-center justify-center transition-all cursor-pointer ${
            activeAdminTab === "trades"
              ? "bg-background text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>Trade Libraries</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveAdminTab("requests")}
          className={`flex-1 min-h-[38px] py-1.5 px-2 rounded-xl text-center flex items-center justify-center transition-all cursor-pointer ${
            activeAdminTab === "requests"
              ? "bg-background text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>COI Queue ({coiAndClaimRequests.length})</span>
        </button>
      </div>

      {activeAdminTab === "companies" && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
                Onboard New Customer Company
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-0 text-xs">
              <div>
                <label className="text-muted-foreground font-semibold block mb-1">
                  Company Legal Entity Name:
                </label>
                <Input
                  value={newCompanyName}
                  onChange={(e) => setNewCompanyName(e.target.value)}
                  className="text-xs h-9"
                  placeholder="e.g. Apex Electrical Contractors Inc"
                />
              </div>

              <div>
                <label className="text-muted-foreground font-semibold block mb-1">
                  Assigned Primary Trade:
                </label>
                <select
                  value={newCompanyTrade}
                  onChange={(e) => setNewCompanyTrade(e.target.value)}
                  className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs"
                >
                  {TRADES_LIST.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-muted-foreground font-semibold block mb-1">
                  Boss Notification Routing Email:
                </label>
                <Input
                  type="email"
                  value={newCompanyEmail}
                  onChange={(e) => setNewCompanyEmail(e.target.value)}
                  className="text-xs h-9"
                  placeholder="safety@company.com"
                />
              </div>

              <Button
                type="button"
                onClick={handleAddCompany}
                disabled={!newCompanyName}
                className="w-full text-xs font-bold gap-1 mt-1 cursor-pointer"
              >
                <Plus className="size-3.5" />
                Create Company & Initialize 26 Trade Topics
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-foreground uppercase tracking-wider px-1">
              Active Customer Companies (V1 Multi-Tenant)
            </h3>
            {companies.map((c) => (
              <div
                key={c.id}
                className="p-3.5 rounded-2xl border border-border bg-card space-y-2 text-xs"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-foreground">{c.name}</h4>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{c.trade}</p>
                  </div>
                  <Badge variant="success" className="text-[9px]">
                    Active ({c.usersCount} Users)
                  </Badge>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-border/50 text-[10px] text-muted-foreground">
                  <span>Routing: {c.routingEmail}</span>
                  <span className="text-primary font-medium">26 Topics Loaded</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeAdminTab === "trades" && (
        <div className="space-y-3 animate-in fade-in duration-150">
          <h3 className="text-xs font-bold text-foreground uppercase tracking-wider px-1">
            20+ Construction Trades & Pre-Configured Topics
          </h3>
          <div className="space-y-2">
            {TRADES_LIST.map((tradeName, idx) => (
              <div
                key={idx}
                className="p-3 rounded-2xl border border-border bg-card flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-xs font-mono">
                    {idx + 1}
                  </div>
                  <div>
                    <h4 className="font-bold text-foreground">{tradeName}</h4>
                    <p className="text-[10px] text-muted-foreground">26 OSHA Topics Configured</p>
                  </div>
                </div>
                <Badge variant="outline" className="text-[10px]">
                  Configured
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeAdminTab === "requests" && (
        <div className="space-y-3 animate-in fade-in duration-150">
          <h3 className="text-xs font-bold text-foreground uppercase tracking-wider px-1">
            Underwriter Inbox (COI & Claim Requests)
          </h3>
          {coiAndClaimRequests.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-6">
              No pending insurance requests in queue.
            </p>
          ) : (
            coiAndClaimRequests.map((req) => (
              <div
                key={req.id}
                className="p-3.5 rounded-2xl border border-border bg-card space-y-2 text-xs"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <Badge variant="default" className="text-[9px] mb-1">
                      {req.moduleType.toUpperCase()}
                    </Badge>
                    <h4 className="font-bold text-foreground">{req.title}</h4>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Company: {req.companyName}
                    </p>
                  </div>
                  <span className="text-[10px] font-mono text-muted-foreground">
                    {req.timestamp}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
