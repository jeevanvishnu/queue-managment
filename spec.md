# Clinic Token Management — Admin UI Specification (`spec.md`)

> **Reference Design System:** All visual tokens, typography, spacing, radius, motion, and anti-slop rules are governed by [`frontend/design.md`](./frontend/design.md) (Crisp clinical-grade Bento UI, **60-30-10** color budget anchored by `#FFFFFF` / `#F7F7F8`, `#141418`, `#DB2C66` Rose Crimson, and `#0D9488` Deep Teal, using **Geist Sans** and **Geist Mono** with `tabular-nums`).

---

## 1. Information Architecture & Admin Shell

### 1.1 Navigation Structure
The Admin portal uses a persistent left navigation rail (`240px` desktop, collapsible drawer on mobile) paired with a `1440px` max-width Bento workspace on `#F7F7F8` (`--bg-canvas`).

| Nav Item | Route | Purpose |
| :--- | :--- | :--- |
| **Dashboard** | `/admin` | Live token throughput (Walk-in vs. Appointment), stage-by-stage token snapshot, and bottleneck alerts |
| **Role Management** | `/admin/roles` | Role definitions, permission matrix, and staff login creation with role assignment (`Admin`, `Receptionist`, `Vitals Nurse`, `Doctor`) |
| **Users** | `/admin/users` | Staff account directory, search/filter by role or status, edit profile, disable/enable access, and password reset |
| **Doctors** | `/admin/doctors` | Full CRUD for doctor profiles, room/cabin assignments, schedules, and live consultation status |
| **Kiosk Management** | `/admin/kiosk` | Configuration & live preview for self-service **Kiosk** terminals and waiting-room **TV Displays** |

### 1.2 Global Shell Elements
- **Top Bar:** Page title (`18px`, weight `500`), live clinic date/time (`tabular-nums`), global search (`Cmd/Ctrl + K` optional), and signed-in Admin profile chip (`40px × 40px` `rounded-lg` avatar).
- **Active Nav State:** `--accent-primary-tint` (`#FDF2F6`) background with `--accent-primary` (`#DB2C66`) icon/text; inactive items use `--ink-secondary` (`#52525B`).
- **Surface Discipline:** Cards are `#FFFFFF` (`rounded-2xl`, `p-6`) with zero borders on `#F7F7F8`. Floating modals/drawers/popovers use `0 4px 16px rgba(20, 20, 24, 0.06), 0 0 0 1px rgba(20, 20, 24, 0.05)`.

---

## 2. Module 1: Admin Dashboard (`/admin`)

Designed around the 12-column Bento grid (`16px` gutters) from `design.md`.

### 2.1 Top Row: 4-Up KPI Summary (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`)
Each card follows the KPI Bento Card spec (`min-height: 148px`, `padding: 20px 24px`, `↗` quick-link button, delta indicator, `36px` `tabular-nums` hero value, and 4-step minimalist sparkline):

1. **Total Tokens Today**
   - Hero value: Total issued tokens (e.g., `142`)
   - Delta: `% vs. yesterday` (e.g., `+18% ▲` in `#0F766E`)
   - Sparkline: `#0D9488`
2. **Walk-in Tokens**
   - Hero value: Walk-in count + share (e.g., `89` with `62.7% of total` subtitle)
   - Delta: `% trend`
   - Sparkline: `#DB2C66`
3. **Appointment Tokens**
   - Hero value: Appointment count + share (e.g., `53` with `37.3% of total` subtitle)
   - Delta: `% trend`
   - Sparkline: `#0D9488`
4. **Currently Pending / Avg Wait**
   - Hero value: Active pending tokens across all stages (e.g., `11`) with `Avg 14m wait`
   - Delta: Alert/normal indicator (`#DB2C66` if above threshold, `#0F766E` if normal)

### 2.2 Middle / Bottom Row: Asymmetric 2-Column Split (`lg:col-span-7` Left / `lg:col-span-5` Right)

#### Left Panel (`lg:col-span-7`): Stage-by-Stage Token Snapshot
Shows real-time token progression across the clinic pipeline so admins can see **which tokens are pending, in progress, or delayed at every stage**.

- **Header:** `Stage-by-Stage Snapshot` + stage filter pills (`All`, `Reception`, `Vital Signs`, `Doctor`, `Completed`) + visit type filter (`All`, `Walk-in`, `Appointment`) + `View all` button.
- **Pipeline Stage Summary Strip (Compact):**
  Horizontal 4-stage summary inside the card header area:
  - `1. Reception` (Waiting / Active count)
  - `2. Vital Signs` (Waiting / Active count)
  - `3. Consultation` (Waiting / Active count)
  - `4. Completed` (Done count)
- **Live Token Table:**
  - **Columns:** `Token` | `Patient` | `Type` | `Current Stage` | `Assigned To` | `Wait Time` | `Status` | `Action`
  - **Row Details:**
    - `Token`: Monospace (`Geist Mono`, `tabular-nums`), e.g. `W-104` (Walk-in) or `A-028` (Appointment).
    - `Patient`: `40px × 40px` `rounded-lg` initials avatar + Patient Name + Phone/MRN subtitle.
    - `Type`: Crisp `rounded-md` badge (`Walk-in` in `#FDF2F6` / `#BE1F54` or `Appointment` in `#F0FDFA` / `#0F766E`).
    - `Current Stage`: `Reception`, `Vital Signs`, `Consultation`.
    - `Assigned To`: e.g., `Desk 1`, `Nurse Sara`, `Dr. Ahmed`.
    - `Wait Time`: `tabular-nums` (e.g., `12 min`), highlighted in `#BE1F54` if exceeding SLA threshold.
    - `Status`: Semantic Status Pill (`• Waiting`, `• In Progress`, `• Delayed`, `• Completed`).
    - `Action`: Kebab menu (`⋮`) to Reassign, Escalate Priority, or View Token Timeline.
  - **Row Separation:** Whitespace (`py-4`), no heavy horizontal borders.

#### Right Panel (`lg:col-span-5`): Quick Snapshot of Bottlenecks
Highlights queue congestion by stage and by doctor so admins can spot and relieve bottlenecks immediately.

- **Header:** `Queue Bottlenecks` + live refresh indicator (`Auto-sync 10s`) + `View all` button.
- **Bottleneck Rows (Progress Row Pattern from `design.md`):**
  Each row displays:
  - **Station / Doctor Name:** e.g., `Reception`, `Vital Signs`, `Dr. Ahmed`, `Dr. Priya`
  - **Waiting Count:** Prominent `tabular-nums` count (e.g., `5 waiting`, `2 waiting`, `4 waiting`)
  - **Load / SLA Bar:** Percentage/capacity label stacked directly above a `6px` `rounded-full` progress track (`--border-hairline`).
    - **Color Thresholds:**
      - Normal (`0–2 waiting`): `--accent-tertiary` (`#0D9488`) + `• Normal`
      - Moderate (`3 waiting`): `#D97706` + `• Busy`
      - Bottleneck (`4+ waiting`): `--accent-primary` (`#DB2C66`) + `• Bottleneck`
  - **Sub-metadata:** Average wait time (e.g., `Avg 18m`) + oldest pending token (`W-098`).
- **Quick Action:** Clicking a bottleneck row or its `↗` button filters the Stage-by-Stage Snapshot to that specific stage/doctor.

### 2.3 Walk-in vs. Appointment Flow Summary (Optional Secondary Card or Drawer)
- Compact comparison showing Walk-in vs. Appointment completion rate, no-shows, and hourly intake distribution using `#DB2C66` (Walk-in) and `#0D9488` (Appointment).

---

## 3. Module 2: Role Management (`/admin/roles`) & Users (`/admin/users`)

### 3.1 Supported Roles
Exactly 4 system roles with strict RBAC boundaries:

| Role | Access Scope |
| :--- | :--- |
| **Admin** | Full access to Dashboard, Role Management, Users, Doctors, Kiosk Management, and Queue Overrides |
| **Receptionist** | Walk-in token generation, Appointment check-in, Reception queue calling, Patient registration |
| **Vitals Nurse** | Vitals queue view, record vital signs (BP, Temp, SpO2, Weight), advance token to Doctor queue |
| **Doctor** | Assigned consultation queue, Call Next / Hold / Complete token, Consultation notes/status |

### 3.2 Role Management View (`/admin/roles`)
- **Role Summary Cards (4-Up Bento Row):** One card per role (`Admin`, `Receptionist`, `Vitals Nurse`, `Doctor`) showing active staff count, short scope description, and `↗` link to filter Users by that role.
- **Permission Matrix Card:** Clean table listing capabilities (e.g., `Issue Tokens`, `Record Vitals`, `Call Consultation`, `Manage Doctors`, `Configure Kiosk/TV`, `Manage Staff`) with read-only or configurable toggles per role.
- **Primary CTA:** `+ Add Staff Member` (`#DB2C66`, hover `#BE1F54`, tactile `scale(0.97)` press).

### 3.3 Users View (`/admin/users`) — Add / Edit / Disable Staff
- **Filter & Search Bar:** Search by name/email/staff ID; filter by Role (`All`, `Admin`, `Receptionist`, `Vitals Nurse`, `Doctor`) and Account Status (`All`, `Active`, `Disabled`).
- **Staff Table:**
  - **Columns:** `Staff Member` | `Role` | `Assigned Station / Dept` | `Last Login` | `Status` | `Action`
  - **Rows:** `40px × 40px` `rounded-lg` avatar + Full Name + Email/Username subtitle, Role pill, Station (`Desk 1`, `Vitals Bay 2`, `Room 304`, `All`), Timestamp (`tabular-nums`), Status pill (`• Active` in `#0F766E`/`#F0FDFA`, `• Disabled` in `#BE1F54`/`#FDF2F6`), and Kebab (`⋮`) actions (`Edit`, `Change Role`, `Reset Password`, `Disable / Enable`).
- **Add / Edit Staff Modal (or Slide-over Drawer):**
  - **Fields:**
    - Full Name (required)
    - Email / Login Username (required, unique)
    - Phone Number (optional)
    - Role (required select: `Admin`, `Receptionist`, `Vitals Nurse`, `Doctor`)
    - Assigned Station / Room (conditional: Desk for Receptionist, Bay for Vitals Nurse, linked Doctor profile for Doctor)
    - Initial Password / Send Invite Toggle (required on create; optional password reset on edit)
    - Account Status Toggle (`Active` / `Disabled`)
- **Disable Staff Behavior:**
  - Disabling a staff member immediately revokes login/session access without deleting historical token audit logs.
  - Confirmation prompt warns if the staff member currently has an active station session.

---

## 4. Module 3: Doctors (`/admin/doctors`)

Full **Add / Edit / Delete** management for clinic doctors, feeding directly into token routing, bottleneck tracking, and TV/Kiosk displays.

### 4.1 Doctors Directory (`/admin/doctors`)
- **Top Summary Strip (Optional 3-Up or 4-Up):** `Total Doctors`, `Available Now`, `In Consultation`, `On Break / Offline`.
- **Filter Bar:** Search by doctor name/specialty; filter by Availability (`All`, `Available`, `In Consultation`, `On Break`, `Offline`) and Department.
- **Primary CTA:** `+ Add Doctor` (`#DB2C66`).
- **Doctors Table / Bento List:**
  - **Columns:** `Doctor` | `Specialty` | `Room / Cabin` | `Avg Consult` | `Queue Load` | `Status` | `Action`
  - **Rows:**
    - `Doctor`: `40px × 40px` `rounded-lg` avatar + Name (e.g., `Dr. Ahmed`) + Qualification/ID subtitle.
    - `Specialty`: e.g., `General Medicine`, `Cardiology`, `Pediatrics`.
    - `Room / Cabin`: e.g., `Room 201` (`tabular-nums`).
    - `Avg Consult`: e.g., `15 min` (`tabular-nums`).
    - `Queue Load`: e.g., `4 waiting` (`tabular-nums`, highlighted in `#DB2C66` if bottlenecked).
    - `Status`: Semantic pill (`• Available`, `• In Consultation`, `• On Break`, `• Offline`).
    - `Action`: Quick `Edit` / `Delete` or Kebab (`⋮`) menu.

### 4.2 Add / Edit Doctor Modal
- **Fields:**
  - Doctor Full Name (required)
  - Specialty / Department (required)
  - Room / Cabin Number (required)
  - Average Consultation Time in minutes (default `15`, `tabular-nums`)
  - Shift / Working Hours (e.g., `09:00 – 17:00`)
  - Current Status (`Available`, `In Consultation`, `On Break`, `Offline`)
  - Link to Staff Login (`Doctor` role user account — select existing or create inline)

### 4.3 Delete Doctor Behavior
- **Confirmation Modal:** Requires explicit confirmation (`Delete Dr. [Name]`).
- **Active Queue Guard:** If the doctor currently has waiting tokens in their queue, deletion is blocked (or prompts the admin to reassign pending tokens to another doctor first) to prevent orphaned patients.

---

## 5. Module 4: Kiosk Management (`/admin/kiosk`)

Allows admins to configure, customize, and preview both **Self-Service Kiosks** (patient check-in & walk-in token printing) and **TV Waiting-Room Displays** (live queue boards).

### 5.1 Layout
Two-tab or segmented control at the top of `/admin/kiosk`:
1. **Self-Service Kiosk**
2. **TV Waiting-Room Display**

Each tab uses a 2-column Bento layout (`lg:col-span-7` Configuration Form + `lg:col-span-5` Live Scaled Preview + Device List).

### 5.2 Self-Service Kiosk Configuration
- **Registered Kiosks List:** Device name (`Lobby Kiosk 1`, `ER Kiosk 2`), Location, Status (`• Online` / `• Offline`), Last Heartbeat, Enable/Disable toggle.
- **Content & Branding Settings:**
  - Welcome Headline & Subtitle (e.g., `"Welcome to City Clinic"`, `"Tap below to get your queue token"`)
  - Clinic Logo toggle (uses `/public/logo.webp`)
  - Accent Mode (adheres to `#DB2C66` primary / `#0D9488` secondary)
- **Flow & Token Options:**
  - Enabled Flows: Toggle `Walk-in Registration` and `Appointment Check-in`
  - Allowed Departments / Doctors selector
  - Languages enabled (e.g., `English`, `Arabic`, `Spanish`)
  - Print / Ticket Settings: Show Estimated Wait Time (`Yes/No`), Show QR Code for mobile tracking (`Yes/No`), Custom Footer Note
- **Live Preview Panel:** Scaled interactive/visual mockup of the kiosk screen reflecting changes immediately before clicking `Save & Publish`.

### 5.3 TV Waiting-Room Display Configuration
- **Registered TV Screens List:** Screen name (`Main Lobby TV`, `Vitals Wing TV`), Zone filter (`All Stages`, `Reception Only`, `Vitals Only`, `Doctors Wing`), Status (`• Online` / `• Offline`).
- **Display Layout & Content Settings:**
  - Layout Mode:
    - `Split View`: Large **Now Serving** callout card (`#DB2C66` / `#0D9488` accent) + **Up Next** list
    - `Stage-wise Board`: Columns for Reception, Vital Signs, Consultation
    - `Doctor-wise Grid`: Cards per active doctor showing current token + next 2 waiting
  - Visible Columns / Fields: Toggle Room Number, Doctor Name, Wait Estimate
  - Announcement Ticker: Editable scrolling/static bottom banner text (e.g., `"Please keep your token number ready when called."`) + Enable/Disable toggle
  - Audio & Refresh: Chime sound on token call (`On/Off`), Voice announcement (`On/Off`), Refresh/Cycle interval (`5s` / `10s` / `15s`)
- **Live Preview Panel:** Scaled `16:9` preview of the TV display showing sample tokens (`W-104 → Room 201`) in high-contrast typography (`tabular-nums`) using the design system palette.

---

## 6. Data & Interaction Requirements

1. **Real-Time Updates:** Dashboard snapshot, bottleneck counts, and doctor queue loads should update via polling (e.g., every `10s`) or WebSocket/SSE without layout shift (`tabular-nums` enforced on all counters, timers, and token numbers).
2. **Empty, Loading & Error States:**
   - Loading: Skeleton placeholders matching exact Bento card heights (`148px` KPI cards, table row skeletons).
   - Empty: Clean centered state with `1px` hairline icon container and primary action CTA.
   - Error: Inline non-intrusive banner with retry action.
3. **Accessibility & Motion:**
   - WCAG AA contrast (`>= 4.5:1`) on all status pills and text.
   - Transitions `120ms–200ms` with `cubic-bezier(0.23, 1, 0.32, 1)` (`--ease-out`); `scale(0.97)` on button press; respect `prefers-reduced-motion`.
   - Full keyboard navigation for tables, modals, and tabs.
