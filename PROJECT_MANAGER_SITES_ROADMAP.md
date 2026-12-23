# Sites Tab, Project Manager Role & Updated Access — 6-Phase Roadmap

> **CRITICAL AGENT RULE:** Ek baar mein sirf **1 Phase** execute karna hai. Har phase complete hone ke baad **RUK JANA HAI** aur user ke **"Go"** bolne par hi next phase par jump karna hai.

---

## Locked Roles & Access Matrix

| Module / Tab | Super Admin | Project Manager (PM) | HR | Employee |
| :--- | :---: | :---: | :---: | :---: |
| **My Workspace (Punch / Calendar / Leave)** | ❌ | ✅ | ❌ *(HR Overview)* | ✅ |
| **HR Operations (Staff, Payroll, etc.)** | ✅ | ❌ | ✅ | ❌ |
| **Sites / Projects (`/dashboard/sites`)** | ✅ Full | ❌ Hidden | ❌ Hidden | ❌ Hidden |
| **Vendor Entry (`/dashboard/vendor`)** | ✅ Full | ✅ Full | 👁️ **View-Only** *(No Add/Edit/Delete/Pay)* | ❌ **Hidden & Blocked** |
| **Site Inventory (`/dashboard/inventory`)** | ✅ Full *(Site Selector)* | ✅ **Assigned Site(s) Only** | ✅ Full *(HR Safe Logs)* | ❌ **Hidden & Blocked** |

---

## Phase 1: User Model (`assignedSites`) + Auth / JWT Payload Updates
* **Goal:** Database aur login session mein Project Manager ke multi-site assignment ko support karna.
* **Files to Update:**
  * `src/models/User.ts` — Add `assignedSites: [{ type: Schema.Types.ObjectId, ref: "Site" }]`.
  * `src/app/api/auth/login/route.ts` & `src/app/api/auth/login-verify/route.ts` — `Project Manager` role ke liye `/dashboard/project-manager` (ya `/dashboard/inventory`) redirect set karna aur `assignedSites` array JWT mein include karna.
  * `src/app/api/auth/me/route.ts` — `assignedSites` return karna.
* **Done Criteria:** TypeScript check (`npx tsc --noEmit`) pass ho aur login JWT mein `assignedSites` available ho.
* **STOP RULE:** Phase 1 ke baad rukna hai aur user ke **"Go"** bolne ka wait karna hai.

---

## Phase 2: Manage Users UI & API (`Project Manager` Role + Multi-Site Picker)
* **Goal:** Super Admin ko user create/edit karte waqt `Project Manager` role select karne par multi-site assignment UI dena.
* **Files to Update:**
  * `src/app/api/users/route.ts`, `src/app/api/users/create/route.ts`, `src/app/api/users/update/route.ts` — `assignedSites` accept, validate, save, aur return karna.
  * `src/app/dashboard/super-admin/manage-users/page.tsx` — Role dropdown mein `Project Manager` add karna; jab `Project Manager` selected ho tab active sites ka multi-select picker (checkboxes/pills) show karna (Create aur Edit dono modals mein) aur table mein assigned sites badge dikhana.
* **Done Criteria:** Super Admin `Project Manager` user ko 1 ya multiple sites assign/update kar sake.
* **STOP RULE:** Phase 2 ke baad rukna hai aur user ke **"Go"** bolne ka wait karna hai.

---

## Phase 3: Dedicated Sites / Projects Tab (`/dashboard/sites`)
* **Goal:** Super Admin ke liye alag **Sites / Projects** page banana jahan se building/project sites add, edit, search, aur status toggle ho sakein.
* **Files to Create:**
  * `src/app/dashboard/sites/page.tsx` — KPI cards (`Total Sites`, `Active Projects`, `Completed`), Search, Add New Site modal/form, Edit Site modal, aur `Active` / `Completed` status toggle.
* **Files to Update:**
  * `src/app/api/sites/route.ts` — Ensure `GET` (authenticated) aur `POST`/`PUT` (`Super Admin` only for management).
* **Done Criteria:** `/dashboard/sites` par full CRUD smoothly kaam kare.
* **STOP RULE:** Phase 3 ke baad rukna hai aur user ke **"Go"** bolne ka wait karna hai.

---

## Phase 4: Middleware, Auth Guards & Sidebar Navigation Overhaul
* **Goal:** Naye access matrix ke hisaab se sidebar, middleware, aur API guards update karna.
* **Files to Update:**
  * `src/lib/payrollAuth.ts` — Update helpers:
    * `verifyVendorReadAccess()` → `Super Admin`, `Project Manager`, `HR` (Employee blocked)
    * `verifyVendorWriteAccess()` → `Super Admin`, `Project Manager` (`HR` & `Employee` blocked `403`)
    * `verifyInventoryAccess()` → `Super Admin`, `Project Manager`, `HR` (`Employee` blocked `403`) + return `assignedSites` for PM.
  * `src/middleware.ts` —
    * `/dashboard/sites` → **Super Admin** only.
    * `/dashboard/vendor` → **Super Admin**, **Project Manager**, **HR** (`Employee` redirected).
    * `/dashboard/inventory` → **Super Admin**, **Project Manager**, **HR** (`Employee` redirected).
    * `/dashboard/project-manager` (or PM home) → **Project Manager** allowed.
  * `src/app/dashboard/layout.tsx` —
    * **Super Admin:** `Sites / Projects` (`/dashboard/sites`) add under `Site & Stock`.
    * **Project Manager:** `My Workspace` (Daily Punch, Attendance Calendar, Request Leave) + `Site & Stock` (Vendor Entry, Site Inventory).
    * **HR:** `HR Operations` + `Site & Stock` (Vendor Entry [View-Only], Site Inventory).
    * **Employee:** Sirf `My Workspace` (Vendor Entry & Site Inventory removed).
* **Files to Create:**
  * `src/app/dashboard/project-manager/page.tsx` — PM home (Daily Punch + quick links to Assigned Site Inventory & Vendor Entry) + `/calendar` & `/leaves` reuse or shared routes.
* **Done Criteria:** Har role ko exact wahi tabs dikhein aur unauthorized URLs par redirect/403 mile.
* **STOP RULE:** Phase 4 ke baad rukna hai aur user ke **"Go"** bolne ka wait karna hai.

---

## Phase 5: Project Manager Site-Scoped Inventory + Super Admin Site Selector
* **Goal:** PM ko sirf uski assigned site(s) ka inventory dikhana aur Super Admin ko clean site selector dena.
* **Files to Update:**
  * `src/app/api/inventory/route.ts`, `issue/route.ts`, `transfer/route.ts`, `logs/route.ts`, `src/app/api/sites/route.ts` —
    * Agar caller `Project Manager` hai to DB se uski `assignedSites` fetch karke har query (`SiteInventory`, `InventoryLog`, `Site`) ko sirf `assignedSites` par lock karna (doosri site ka ID bhejne par `403` dena).
  * `src/app/dashboard/inventory/page.tsx` & `OpeningStockModal.tsx` —
    * **Super Admin / HR:** Top par prominent **Select Site** selector (pills/dropdown) — site select karne par sirf usi site ka inventory, KPIs, aur logs dikhein.
    * **Project Manager:** Sirf assigned site(s) hi select/view ho sakein; agar 1 site assigned hai to auto-selected rahe.
* **Done Criteria:** PM kisi bhi doosri site ka inventory ya logs na dekh sake, aur Super Admin site select karke us site ka stock dekh sake.
* **STOP RULE:** Phase 5 ke baad rukna hai aur user ke **"Go"** bolne ka wait karna hai.

---

## Phase 6: Vendor Entry HR Read-Only Mode, PM Site-Scoping & Final Verification
* **Goal:** HR ke liye Vendor Entry ko strictly View-Only banana, PM ke Material Bills ko uski assigned sites tak limit karna, aur poora build + tests verify karna.
* **Files to Update:**
  * `src/app/api/vendors/route.ts`, `bills/route.ts`, `payments/route.ts`, `[id]/ledger/route.ts`, `transactions/[id]/route.ts` —
    * `GET` routes par `verifyVendorReadAccess()` (HR allowed).
    * `POST`, `PUT`, `DELETE` routes par `verifyVendorWriteAccess()` (**HR strictly `403` blocked**).
    * `POST /api/vendors/bills` mein agar caller `Project Manager` hai to `siteId` uski `assignedSites` mein hona mandatory hai.
  * `src/app/dashboard/vendor/page.tsx` & `VendorLedgerModal.tsx` —
    * Jab logged-in user `HR` ho, to `Add Vendor`, `Add Material Bill`, `Edit`, `Delete`, `Pay`, `Repeat`, aur `Manage Sites` buttons hide kar dena (sirf directory + ledger view).
* **Done Criteria:** `npm test`, `npx tsc --noEmit`, aur `npm run build` sab 0 errors ke saath pass hon.
* **STOP RULE:** Final verification report ke baad complete!
