# Project Blueprint & Implementation Report: Service Safety Application

---

## 1. Executive Summary & Objective

**Service Safety (Reliable Risk Management)** ek mobile-first & web field compliance application hai jo construction sites par field workers, foremen, company owners (contractors), aur risk/insurance brokers ke beech safety documentation aur compliance ka gap khatam karta hai.

User Management module banne ke baad, core target yeh hai ki:
1. **Role-Based Access Control (RBAC):** Har user (Foreman, Boss/Safety Manager, Super Admin) ko kewal wahi screens, tabs aur actions dikhein jo uske role ke liye hain.
2. **Data Continuity:** User management ke andar create hue users (Crew/Foremen) har safety checklist, toolbox meeting, attendance, aur certificate tracking mein seamlessly link hon.

---

## 2. User Roles & Screen Visibility Matrix

App ke andar **3 primary roles** hain:

```
                  ┌───────────────────────────────┐
                  │          LOGIN SCREEN         │
                  └──────────────┬────────────────┘
                                 │
           ┌─────────────────────┼─────────────────────┐
           │ (Role: foreman)     │ (Role: boss)        │ (Role: super_admin)
           ▼                     ▼                     ▼
┌─────────────────────┐┌─────────────────────┐┌─────────────────────┐
│    FOREMAN APP      ││    BOSS PORTAL      ││    ADMIN PORTAL     │
│ (Field Mobile View) ││ (Office Dashboard)  ││ (Master Console)    │
│                     ││                     ││                     │
│ • Today / Safety    ││ • Live Field Feed   ││ • Company Onboard   │
│ • Talks Meeting     ││ • Signed PDFs Audit ││ • Trade Libraries   │
│ • Field Requests    ││ • Cert Expiry Alerts││ • Broker Routing    │
│ • Operations & SOS  ││ • Jobsite Roster    ││ • System Master     │
│ • Offline Sync Queue││ • Foreman Assign    ││                     │
└─────────────────────┘└─────────────────────┘└─────────────────────┘
```

### Detailed Screen & Tab Access Breakdown

| UI Screen / Tab | Foreman (Field Incharge) | Boss / Safety Manager | Super Admin (Platform) | Purpose & Key Content |
| :--- | :---: | :---: | :---: | :--- |
| **Login / Auth** | ✅ Visible | ✅ Visible | ✅ Visible | Multi-tenant login, company code input, biometric/PIN access. |
| **Tab 1: Today (Safety)** | ✅ Visible (Full) | 👁️ Read-only / Review | 👁️ Read-only | Daily Pre-task Checklist (2-step OSHA checklist), photo uploads, digital signature. |
| **Tab 2: Talks** | ✅ Visible (Host) | 👁️ Review & Export | 👁️ Read-only | Weekly Toolbox Safety Talks (bilingual EN/ES), crew attendance checklist, signature log. |
| **Tab 3: Requests** | ✅ Visible (Submit) | ✅ Approve / Forward | ✅ Process with Broker | Urgent Certificate of Insurance (COI) request, add equipment, claim incident alert. |
| **Tab 4: Operations** | ✅ View Crew & SOS | ✅ Edit & Track | ✅ Master Config | Worker certifications (OSHA 10/30, Forklift), urgent medical clinic contacts, muster points. |
| **Tab 5: Offline Sync** | ✅ Visible (High priority) | ✅ Visible | ➖ Hidden | Local SQLite/IndexedDB queue for sites without internet connection. |
| **Boss Portal (`/boss-portal`)** | ❌ **Hidden (Restricted)** | ✅ **Primary Home Screen** | 👁️ Can View | Company compliance metrics (98.5% score), signed PDF exports, active jobsites monitor. |
| **Admin Portal (`/admin-portal`)** | ❌ **Hidden (Restricted)** | ❌ **Hidden (Restricted)** | ✅ **Primary Home Screen** | Multi-company onboarding, insurance trade packages (Concrete, Steel, Roofing), broker routing. |

---

## 3. Core Modules Catalog: Use Cases & End-to-End Working Flow

App ke andar **14 Functional Modules** hain jo 4 main pillars mein categorized hain:

### Pillar A: Field Safety & Daily Compliance

#### 1. Daily Safety Checklist Module (`DailyChecklistModule`)
* **Use Case:** Site par kaam shuru hone se pehle OSHA compliance ensure karna.
* **Working Flow:**
  1. Foreman subah site select karta hai.
  2. 8 core hazard points (PPE, Fall Protection, Shoring, Scaffold, Fire Prevention) check karta hai: `Pass`, `Flag`, ya `Remediated`.
  3. Site ki photo capture karta hai.
  4. On-screen signature karke submit karta hai.
  5. PDF auto-generate hokar Boss portal aur Supabase par sync ho jati hai.

#### 2. Bilingual Toolbox Talk Module (`ToolboxTalkModule`)
* **Use Case:** Weekly/Daily 5-minute safety meeting conduct karna aur worker attendance log karna.
* **Working Flow:**
  1. Foreman list mein se topic select karta hai (e.g., #14 Silica Dust Exposure).
  2. English ya Spanish (ES) switch karke talk read karta hai.
  3. User Management se sync hue workers ki list aati hai — checkboxes se attendance lagti hai (ya QR scan).
  4. Foreman aur workers sign karte hain.
  5. Insurance compliance audit ke liye log submit ho jata hai.

#### 3. Job Hazard Analysis / JHA Module (`JHAModule`)
* **Use Case:** Critical ya high-risk task (jaise trenching ya crane lifting) shuru hone se pehle step-by-step risk mitigation document karna.
* **Working Flow:** Task steps define karna -> Potential hazard identify karna -> Control action plan set karna -> Crew sign-off.

#### 4. Near Miss Reporting Module (`NearMissModule`)
* **Use Case:** Bina chot lage koi ghatna/khatra hua (e.g., scaffolding se plank gir gaya) toh future accident rokne ke liye turant notify karna.
* **Working Flow:** Location tag -> Hazard type select -> Instant photo -> Anonymous or identified submit -> Boss ko instant push/email alert.

---

### Pillar B: Insurance & External Operations

#### 5. Urgent Customer COI Module (`CustomerCOIModule`)
* **Use Case:** Subah site par General Contractor (GC) entry block kar deta hai agar valid Insurance Certificate (COI) na ho.
* **Working Flow:**
  1. Foreman General Contractor ka naam aur project details dalta hai.
  2. Required endorsements tick karta hai (Additional Insured, Waiver of Subrogation).
  3. *Submit* dabate hi insurance broker aur boss ko pre-formatted urgent priority email chali jati hai.

#### 6. Subcontractor COI Verification Module (`SubcontractorCOIModule`)
* **Use Case:** Site par kisi third-party sub-contractor ko enter karne se pehle unka insurance verify karna.
* **Working Flow:** Sub-contractor ka paper COI scan/upload karna -> Expiry date check -> Compliant badge assign hona.

#### 7. First Notice of Loss / Claim Alert Module (`ClaimAlertModule`)
* **Use Case:** Injury ya property damage hone par pehle 60 minutes ke andar claim notice log karna.
* **Working Flow:** Date, time, injured person ka naam, treatment type (First Aid ya Emergency ER), witness statements aur photos collect karke broker claim center ko instant dispatch.

#### 8. Add Equipment to Insurance Module (`AddEquipmentModule`)
* **Use Case:** Site par naya rented excavator, generator ya boom lift aane par turant policy coverage mein add karna.
* **Working Flow:** Equipment type, VIN/Serial #, Replacement Value, Rental Company contact enter karke direct insurance binder request generate karna.

---

### Pillar C: Worker & Company Asset Management

#### 9. Worker Certifications & OSHA Tracking (`CertificationsModule`)
* **Use Case:** Kisi unlicensed worker ko heavy machinery ya crane operate karne se rokna.
* **Working Flow:**
  1. Har worker ke user account ke sath certifications mapped hote hain (OSHA 10, OSHA 30, Rigging, Forklift, First Aid).
  2. Expiry dates monitor hoti hain.
  3. 30 din pehle automatic Amber alert aur expired hone par Red alert generate hota hai.

#### 10. Heavy Equipment Daily Inspection (`EquipmentInspectionModule`)
* **Use Case:** Forklift, skid steer, backhoe ka pre-shift walkaround inspection.
* **Working Flow:** Fluids check, horn, backup alarm, hydraulics, tires/tracks inspection checklist + pass/fail verdict.

#### 11. Site Emergency SOS & Clinic Locator (`EmergencyInfoModule`)
* **Use Case:** Emergency ke waqt nazdeeki approved occupational clinic aur hospital ka pata lagana.
* **Working Flow:** Ek-tap call feature, exact hospital address, urgent care facility, aur assembly/muster point display.

---

### Pillar D: Administration & System Governance

#### 12. Management Compliance Hub (`BossDashboard`)
* **Use Case:** Company owner/Safety Director ko field compliance ka single dashboard dena.
* **Working Flow:** Real-time stream of all submissions, filter by Checklist / Toolbox / Claims, download legal audit PDFs.

#### 13. Super Admin Platform Master (`AdminPortal`)
* **Use Case:** Service provider ke liye multi-client companies onboard karna.
* **Working Flow:** Create new company -> Assign specific trade packs (Concrete, Roofing, Electrical) -> Routing emails configure karna.

#### 14. Offline Sync Queue (`SyncQueueScreen`)
* **Use Case:** Basement ya remote area mein bina internet ke app smoothly run hona.
* **Working Flow:** Saari submissions local state mein store hoti hain -> Internet aate hi automatic batch sync Supabase database par ho jata hai.

---

## 4. End-to-End User Journey (Kaam Kaise Karega?)

```
[Day Start - 06:30 AM]
Foreman arrives at Jobsite
  │
  ├──► Step 1: Opens App -> Today Tab -> Runs "Daily Safety Checklist"
  │            (Flags tripping hazard, uploads photo, signs digitally)
  │
  ├──► Step 2: Opens Talks Tab -> Selects "Toolbox Talk #14"
  │            (Selects attendance from User Management Crew list -> Crew signs -> Submits)
  │
[Midday - 11:00 AM]
GC requests urgent certificate or new crane arrives
  │
  └──► Step 3: Opens Requests Tab -> Submits "Customer COI Request"
               (Broker & Boss instantly receive formatted urgent notice)
  │
[Office End - 04:00 PM]
Company Boss opens Boss Portal
  │
  └──► Step 4: Views real-time compliance feed, sees morning signed logs,
               checks OSHA score (98.5%), and verifies no certs expired.
```

---

## 5. Next Immediate Implementation Steps (Recommended Roadmap)

Ab jabki **User Management** complete ho chuka hai, step-by-step roadmap:

1. **Step 1: Role-Based Routing & Screen Protection (RBAC)**
   * Login hone par agar user `foreman` hai, toh usko direct Field Home (`/`) par le jayein aur Boss Portal tab hide karein.
   * Agar user `boss` hai, toh usko direct `/boss-portal` par route karein (options ke sath field view dekhne ke liye).
   * Agar user `super_admin` hai, toh direct `/admin-portal` show ho.

2. **Step 2: Connect User Management with Talks & Certifications**
   * **TalksView**: Mock worker list hata kar database ke real registered users/crew ko show karein attendance checklist mein.
   * **CertificationsModule**: Real users ke against OSHA licenses aur expiry dates save aur update karein.

3. **Step 3: Jobsite-to-User Assignment**
   * Boss Portal se Foreman ko specific Jobsites assign karne ka flow connect karein taaki checklist bharte waqt Foreman ko kewal apna assigned project dikhe.
