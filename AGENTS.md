# AGENTS.md — Billing & Inventory: complete structure reference for AI agents

This file is written **for AI coding agents**, not for shop staff. It is the map of the whole
application: every screen, what each screen contains, the permission model, the data shapes on
disk, the invoice/PDF pipeline, cloud sync, theming and the conventions you must follow when you
change something. Read this before touching code.

> Everything below was read from the source in this repository (app version **v168**). Line
> numbers are anchors, not contracts — they drift as the file grows, so confirm with a search
> before editing. (v162 added the connection watchdog in §9.1; v163 added physical stock count in
> §4.1; v164 added owner-review stock count requests; v165 redesigned the login screen with flat UI and remember-me session control; v166 restyled the Items page as a card list, gave the dashboard summary card a gradient (with a deep, accent-derived gradient in dark mode), and made every reload sync with the cloud automatically; v168 added the month-over-month sales/profit trend chart under that card; v170 lets every staff member choose their own dashboard sections and summary-card numbers — Settings → **My dashboard** (or the dashboard ⋮ menu), stored per staff in `staff.dash` and merged over `settings.dashboard`; v171 puts a colour **Income vs expenses** column chart at the top of the Expenses page with a 3M / 6M / 12M range filter plus a **Custom** range (any month of any year via month + year selects, up to 36 months) and tap-to-show amounts on the columns; v174 adds a **Delivery** entry to each invoice row's ⋮ menu — a bottom sheet with a *Product delivered* tick, a GPS pin from the phone (`geo {lat,lng,acc,at,byName,label}`, no geocoding service or CSP change), an *Open in Maps* link and **Share location on WhatsApp**; v175 adds **live updates** — a Supabase Realtime websocket per device, so a bill saved on another phone appears without a reload, and the Cloud card shows a *Live* badge; v176 keeps several staff and branches straight while live — an account switched off or deleted on another phone is signed out here at once, and a branch that is no longer visible falls back to one this person can see; v177 publishes the tables with one plain `alter publication supabase_realtime set table …` statement, because the Supabase SQL editor rejects the `do $$ … foreach … $$` block that v175 shipped; v178 shows the live state as one word in the header — **Live** or **Offline**, dot removed; v179 fixes a bill that could vanish a few moments after it was saved: sync now uploads ~300 ms after a save instead of 2500 ms, retries a failed upload on its own, never drops a save that lands mid-upload, keeps going when one table fails, pages the cloud read, and turns the reload pull into a **merge** instead of a replace, so a bill that has not reached Supabase yet can no longer be wiped by a refresh; v180 makes that waiting state visible — a **"N bills waiting"** pill sits next to Live/Offline while anything saved on this device has not reached Supabase, and disappears once it has; v181 adds a **Shortcuts** card to the dashboard — colourful shortcut tiles (New bill, Purchase, Expense, …) that each staff member picks from `QK_ITEMS`, stored in `staff.dash.shortcuts` — and makes every dashboard section **reorderable by drag** in Settings → My dashboard / the ⋮ menu, stored in
`staff.dash.order`; v182 draws those shortcuts in **one panel** (`.qk-card`, one bordered card with
five borderless buttons inside) instead of five separate tiles; v183 drops the panel's title and
*Edit* link — **press and hold** the panel to choose the five shortcuts (Settings → My dashboard →
*Choose shortcuts* still works too). v184–v189 restyle that panel: no header, five equal
segments divided by faint hairlines, a 32px tinted icon chip over a 10.5px label, a 16px radius and a
soft shadow — one calm strip instead of five loud tiles; v193 finally spaces that panel properly: a
44px tinted icon tile (34px on very narrow phones, 40px on wide screens) over a two-line 11px label,
equal fifths with the same padding all round, so the icons sit on one even line at every width.
v194 rebuilds **My profile** around a clean identity header, a three-number strip and five tabs
(**Ledger**, **Sales**, **Purchases**, **Damage**, **Account**), where each tab is one paginated
list (`PROF_PER` 12 a page, **Load more** raises the slice) and every row opens its own detail —
the bill preview for a sale, `purchaseView` for a purchase, a damage sheet, a statement for any
other ledger entry; details, target and password moved into the **Account** tab.
v195 folds the identity header and the three numbers into **one card**, and adds a **search**
button at the end of the tab strip: it unfolds into a field over the tabs (beside them from 720px)
that filters the open tab's own rows (`ui.prof.q`, `data-input="prof-q"`, matching the person's
own bills, purchases, damage and ledger entries), and the X closes it again.
v190 adds **My profile** (`viewProfile`) — a
page every signed-in person gets, from the sidebar, the who-chip or `data-act="tab" data-id="profile"`,
with no permission required: their details, this month's sales against their target, their own staff
ledger and **Change my password** (`profile-password`, current password verified) — and gives the
business-logo upload a **square cropper** (drag to pan, slide to zoom, saved as a 512×512 PNG); it
also fixes the forced first-login password change, whose submit handler had been left nested inside
the staff branch and never ran.)

v236: the Parties page gives the **owner** *Export* and *Import* for customers and
suppliers — one small JSON file each (`party-export`, a hidden `data-change="party-import"`
file input, records matched by name, an import only fills fields and never clears them);
ledger entries are compact rows instead of the sideways-scrolling six-column table
(`entriesTable`, `.lg-*`); Settings → Cloud gains a **JSON API** card with copyable Supabase
REST URLs for customers, suppliers, items and invoices (`limit`/`offset` paging, `ilike`
search, `shop=eq.` scope, `apiEndpoints`/`apiSample`, `api-copy`); extra bill fields now
print on the A5 and 80 mm layouts and in the text PDF (a "Processing Fee" field used to
vanish from the preview); and **My profile → Account** has the same month-by-month target
card as the dashboard (`profTargetCard`, `ui.prof.tgtMonth`, `prof-tgt-month`).

---

v237: every tab switch fades the new screen in (`#view.tab-in`, `tabIn` keyframes,
no motion with reduced motion); **every save, remove and delete asks first** — one
small `<dialog id="askModal">` (`askConfirm`/`askAnswer`/`askGate`, the `ASK_ACTS`
map for remove buttons, `SAVE_ASK` titles for forms) so a stray touch cannot
change or lose data; the Targets card and **My profile → Account** have a
**Compare** button that opens a month + year picker (`tgt-compare`,
`tgtCmpState`/`tgtCmpHTML`, `tgt-cmp-m` / `tgt-cmp-y`); the Parties Export/Import
chips wrap on a narrow phone (`.cust-chips` overrides); the A5 invoice hides the
Colour column when no line has a colour, drops zero Balance / Previous Balance /
Current Balance rows, prints only extra fields with a value (on A5, A4 and the
receipt, plus `.inv-tag` / `.a5-fields` styling in `styles.css` so print matches
the screen), and writes EMI as `₹ 2,315.00/-` instead of `/month`.

v238: the A5 invoice now prints a line for every extra charge (for example
**Processing Fee**) and for tax in its totals strip. The amount was already
inside the total, but the charge itself had no line, so the paper looked wrong.

v239: the Parties page has **one export/import icon** instead of two chips
(`party-menu` → a small menu with Export and Import, new `export`/`upload`
icons, `.cust-more`); the ask popup puts the act button (**Delete / Remove /
Unlink**) on the left and **Cancel** on the right; and the compare popup is now a
side-by-side tool — **Period A** and **Period B** each picked on a date calendar
(`tgt-cmp-a` / `tgt-cmp-b`, a swap button), a **sales-by-month graph**, a
difference card and a two-column table of sales, target and reached, for the
dashboard Targets card and My profile → Account (`cmp-*` styles).

v240: the compare popup has three modes (`tgtCmpModes`, `tgt-cmp-mode`): **My
months** (one person, all months of a year as bars against a dashed target line,
months on target and the best month), **People** (two staff side by side for one
month, six-month two-colour graph and a sales/target/reached table) and
**Periods** (the earlier A/B tool). Each mode keeps its own choice in `ui.tgtCmp`
(`mode`, `a`, `b`, `p1`, `p2`, `mp`, `year`).

v241: target compare is a full page, not a popup. The **Compare** button on
the Targets card and in My profile calls `go('compare')`; the `compare` tab is
hidden from the menu (`hideNav`). `viewCompare` shows the new `tgtCmpHTML`: two
modes (`tgt-cmp-mode`) — **One person** (years and months picked as chips,
line graph with a target line, then a month table) and **Two people** (two
lines, difference, table). Choices live in `ui.tgtCmp` (`mode`, `years[]`,
`months[]`, `mp`, `p1`, `p2`). Actions: `tgt-cmp-year`, `tgt-cmp-month`,
`tgt-cmp-all`, `tgt-cmp-now`.

v242: the compare table under the line is **Month | Target | Achieved** in both
modes. `tgtCmpTable(sections)` takes one block for each picked year (One person)
or each person (Two people), with a small block title, the monthly target in each
row and the sale beside it; a sale that reaches the target is green (`.hit`).

v243: the compare chart is redrawn as a calm, detailed line chart
(`tgtCmpLine(series, target, cap)`): a value axis with round money steps
(`cmpShort`/`cmpStep`: k / L / Cr), faint grid, a smooth curve (`cmpCurve`) with
a soft area fill, white-ringed dots (last one bigger), tooltips, a dashed target
line and a small head (`cmp-chart-head`) that names the range. The page gains a
third mode, **Branches** (`tgtCmpBranchesHTML`, `tgt-cmp-br`, `ui.tgtCmp.brs`):
picked branches as chips, a line for each, then a Month | Target | Achieved block
per branch against that branch's own monthly sales target, with Shop total / Best
branch / On target cards. The dashboard Targets card and the My profile target
card keep **one Compare button only** — the ‹ month › stepper is gone, so both
show the current month.

## 1. What this software is

An offline-first **billing + inventory PWA** for a small retail shop, written as static
HTML/CSS/JavaScript with **no build step, no framework, no bundler and no backend of its own**.

- Multi-branch: stock, bills, expenses and reports are per branch; some users see all branches.
- Multi-user: staff sign in with an ID + password; each role/permission decides which screens and
  actions exist for them.
- Billing: cart lines, line + bill discounts, tax, extra charges, multiple payment modes, EMI
  details, estimates (quotes) that can be converted into bills, sales returns.
- Inventory: per-branch stock, purchases with per-branch cost allocation, supplier returns,
  damage/loss entries, inter-branch stock transfers with accept/reject.
- Money side: customer/supplier/staff ledgers, expenses, reports with cost & profit (permission
  gated), payment tracking on bills and purchases.
- Documents: four invoice layouts; on-screen preview, print, `jsPDF` vector PDF, `html2canvas`
  fallback raster PDF, browser share sheet and WhatsApp share.
- Storage: `localStorage` in the browser is the source of truth; optional Supabase mirror for
  multi-device sync (offline first, push after every change).
- PWA: installable, works offline through a service worker.

Single shop ("My Store" seeded demo) running on the owner's device/phone. There is no server-side
authorisation — **all permission checks are client-side conveniences, not security boundaries**.

---

## 2. Files, runtime, how to run

| File | Lines (v162) | Role |
| --- | --- | --- |
| `index.html` | ~121 | App shell: sidebar, topbar, `#view` (all screens mount here), FAB, bottom nav, login card, `<dialog id="modal">`, `#print`, toast. Loads the three libs + `store.js` + `app.js`. |
| `store.js` | ~855 | `window.Store` (S): schema/defaults, load/save, login/session, permissions, stock helpers, money/date/format helpers, bill maths (`compute`), theme persistence. |
| `app.js` | ~12280 | `window.App`: all screens, all modals, all actions, PDF/print, cloud sync, the connection watchdog, theme application, event delegation. One big IIFE. |
| `styles.css` | ~1987 | Base component styles (cards, buttons, lists, bill paper, print rules). |
| `redesign.css` | ~1950 | Design tokens + the newer visual system, including the **dark theme token block** and broad dark overrides. |
| `sw.js` | ~64 | Service worker: caches the app shell by `VERSION`, network-first online, cache fallback offline. |
| `manifest.json` | — | PWA manifest (standalone, portrait, icons). |
| `supabase-schema.sql` | — | SQL the owner pastes into Supabase once (tables used by cloud sync). |
| `qrcode.min.js`, `jspdf.umd.min.js`, `html2canvas.min.js`, `supabase.min.js` | — | Vendored libs (no CDN, CSP forbids it). `supabase.min.js` is `@supabase/supabase-js` v2 UMD, used only for the live-update websocket (§9.2). |
| icons `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | — | PWA icons. |

**Run it:** any static file server at the repo root, e.g.
`python3 -m http.server 3000 --bind 0.0.0.0` → open `http://localhost:3000/`. Opening
`index.html` via `file://` mostly works but the service worker and share APIs will not.

**Seeded login (fresh data):** user `owner`, password `1234`. The first sign-in forces a password
change (`force-password` form). There is no other default account.

**Deploy:** push the static files anywhere that serves https (GitHub Pages, Netlify, Cloudflare
Pages). No environment variables, no runtime config file. The CSP in `index.html` only allows
`connect-src 'self' https://*.supabase.co` — a new remote API needs the CSP changed too.

---

## 3. Architecture: one state object, full re-render, delegated events

```
boot()                                   app.js ~11274
  ├─ db = Store.load()                   store.js  (localStorage → normalize() → defaults())
  ├─ repairDocNumbers()
  ├─ applyTheme(mode, color)             data-theme / data-color on <html>
  ├─ ui.branch = startBranchId(); restoreTab()
  ├─ newBill(); newTransfer()            draft builders
  └─ global listeners: click / input / change / submit / popstate / keydown / online
render()                                 app.js ~1560
  ├─ syncShell()  sidebar nav, bottom nav, branch select, who-chip, FAB
  └─ switch (ui.tab) → viewDashboard() | viewBill() | viewInvoices() | … | viewSettings()
        each view returns ONE HTML string, assigned to #view.innerHTML
```

There is **no virtual DOM and no component state**. Every action ends with `save(); render();`
and the entire screen is rebuilt from `db` + `ui`. Consequences you must respect:

1. **All DOM is disposable.** Never cache element references across renders; look them up again.
2. **`ui` is the only view state.** Add a field to the `ui` object (app.js ~16) for anything that
   must survive a re-render (open row, search text, active sub-tab, page number, draft object).
3. **Typing re-renders.** The `input` listener calls `onInput(el)` which usually re-renders; the
   listener then restores the caret using the field's `data-input` key (+ `data-id`, `data-k`).
   Any new text input must carry `data-input="some-key"` or typing will lose focus/caret.
4. **Persistence** is `save()` (app.js ~108) → `Store.save()` → `localStorage[billing.app.v2]`.
   A failed write shows the storage-full path (`Store.saveError`).

### Event delegation contract (boot, app.js ~11307)

| Attribute | Fired on | Handler |
| --- | --- | --- |
| `data-act="name"` (+ optional `data-id`, `data-val`, `data-kind`, `data-view`) | click | `act(action, id, el)` (app.js ~8872) — the giant action router. `cmp-*` prefixes go to `complaintAction`. |
| `data-input="key"` (+ `data-id`, `data-k`) | input | `onInput(el)` — text/search/qty/price fields. |
| `data-change="key"` (+ `data-id`) | change | `onChange(el)` — selects, checkboxes, file inputs (`logo-upload`). |
| `data-form="kind"` | submit | values collected by field `name` → `submit(kind, data)` (app.js ~10158). |

Also handled directly in boot: `#menuBtn`/`#bnavMore` (sidebar), `#scrim`, `#newBillBtn`/`#fabBill`
(new bill), `#logoutBtn`, `#themeBtn` (toggle + save), `#branchSel` (branch switch, remembered in
`sessionStorage['billing.branch']`), `Escape` (close sidebar), `F2` (line details of last cart
line).

The **back button** is guarded (app.js ~1244–1319): a synthetic history entry keeps the user
inside the app; `onBackPressed` either closes a modal, steps back to the dashboard/first tab, or
asks "close the app?" before exiting. Do not push extra history entries without understanding
`backNav`.

---

## 4. Screens (the `TABS` array, app.js ~1126)

`TABS` is the single list of top-level screens. `render()` dispatches on `ui.tab`, which is only
ever a `TABS` id. The sidebar (`#nav`), the phone bottom bar (`#bnav`) and the permission filter
(`allowedTabs()`) are all derived from it.

| id | Nav label | Permission | View fn | Screen contents |
| --- | --- | --- | --- | --- |
| `dashboard` | Dashboard | `dashboard` | `viewDashboard` ~1828 | Gradient "Sales today" summary (month, expenses, unpaid, purchases paid/pending), a month-over-month **Sales trend** chart with a Sales/Profit switch for `profit.view` (inline SVG, `dash-metric` action, `ui.dashMetric`), configurable KPI cards, EOD (end-of-day) block, staff target progress (`sec.btargets`, v235: a `‹ month ›` control in that card's head steps any month back or forward — `ui.tgtMonth` = `YYYY-MM`, `tgt-month` action, `ymRange`/`ymShift`/`ymLabel`, previous month cut at the same day of the month — and each row shows `↑ N% vs last month`), "needs attention", open complaints, who to collect from, recent bills, low stock. Section order/visibility come from `settings.dashboard` (`order[]`, `shortcuts[]`, `sections[]`, `cards{}`, `limits{}`, `view`) merged with the signed-in staff member's own overrides in `staff.dash` (`show{}` / `cards{}` / `order[]` / `shortcuts[]`), so each person can hide, reorder or pick their own sections (`dash-custom` modal, `dash-pref` checkboxes, `qk-pick` shortcut picker, `dash-reset`). |
| `bill` | New bill | `bill` | `viewBill` ~2183 | The sale screen: customer picker, item search + bottom sheet, cart lines (qty, price, discount, description, IMEI/serial), extra charges, custom bill fields, multi-mode payments + EMI, customer note and internal narration, live totals, sticky save bar. Also used for **editing a bill** and for **estimates** (`ui.bill.kind === 'estimate'`). |
| `invoices` | Invoices | `invoices` | `viewInvoices` ~3258 | Two sub-tabs: **Invoices** and **Estimates**; search, status chips, paging (`ui.inv {status,page,per}`), per-row menu. Estimate rows can be opened/printed and **converted to a bill**. Invoice row → preview modal. The ⋮ menu's **Delivery** (`inv-delivery`, `ui.geoSheet`) opens the delivery sheet: `delivered`/`deliveredAt`/`deliveredBy` on the invoice, and `geo` captured with `navigator.geolocation` (`geo-get`), labelled (`geo-label`), removable (`geo-clear`) and shared on WhatsApp with the bill text (`geo-wa`); delivered rows show a `✓ Delivered` chip. |
| `returns` | Sales returns | `returns` | `viewReturns` ~3951 | List of sales returns; a return is started from a bill (`sr-start`, `data-form="sreturn"`): pick returned lines/qty and refund method; the lines go back into the branch stock (`Store.addStock`) and the return is stored against the invoice + customer. |
| `purchases` | Purchases | `purchases` **or** `purchase.entry`/`purchase.edit` | `viewPurchases` ~4022 | Totals (purchases, to pay, supplier returns), purchase bill list with paid/unpaid/pending badges, new purchase (supplier, lines with cost, per-branch allocation, payment), purchase payment, supplier returns. Non-owner submissions are **pending approval** (`purchaseStatus`), and restricted users do not see amounts. |
| `damage` | Damage / loss | `damage` or any `damage.*` | `viewDamage` ~4799 | Loss entries (item, qty, value, responsible, reason, branch). Entry needs `damage.entry`, settling needs `damage.settle`, deleting needs `damage.delete`. |
| `complaints` | Complaints | `complaints` | `viewComplaints` ~5058 | Customer complaint tickets with status flow (open → in progress → resolved), linked bill/customer, supplier escalation (`complaint-supplier`). Actions are handled by `complaintAction` / `complaintSubmit`. |
| `transfers` | Stock transfers | `transfer` | `viewTransfers` ~4926 | Branch-to-branch stock moves: draft (`newTransfer`), pending, accepted/rejected. Accepting adds stock at the destination (`Store.acceptTransfer`), rejecting closes it. |
| `items` | Items & stock | `items` | `viewItems` ~5921 | Catalogue as a card list (initial tile, name/SKU/price, big stock number and an In stock / Low stock / Out of stock chip) with a pill search bar plus All / In stock / Low / Out count chips (`f-pick`), per-branch stock, "Discontinued" view (`ui.itmAll` / discount view), row menu: edit, stock adjust (`stock-adjust`), history, discontinue, delete. The page head also holds **Stock count** (§4.1). `viewItemDetail` ~6146 shows one item: details, stock per branch, price/cost (cost only with `profit.view`), movement history. |
| `customers` | Parties | `customers` | `viewCustomers` ~5895 | Two tabs via `ui.partyTab`: **Customers** and **Suppliers** (`viewSuppliers` ~5873). Search, All/Due/Settled chips, sort (name / highest due / most bills), filter panel, row → `viewCustomerDetail` ~5986 (bills, dues, ledger, payments, edit, delete) or the supplier equivalent. |
| `ledgers` | Ledgers | `ledgers` | `viewLedgers` ~3679 | Segmented by type: **Customers**, **Suppliers** (`profit.view`), **Staff** (`profit.view`) — `lgTypes()`. Searchable account list → statement view with date filters, debit/credit balance and export. |
| `expenses` | Expenses | `expenses` | `viewExpenses` ~6985 | Colour **Income vs expenses** column chart (`expChartHTML` / `expMonthly` / `expBarsSVG`, last 3/6/12 months or a custom month/year range via the `exp-chart` action (`ui.expChart` = 3/6/12/`custom`, range kept in `ui.expCustom { from, to }`), a picked column (`ec-pick` action, `ui.ecPick`) showing that month's income, expenses and net, branch-scoped, income = bill totals, expenses = recorded amount, Net only with `profit.view`), then the expense list for the branch (category, date, amount, paid/balance, method, staff, note), month paid + outstanding summary, filters, add/edit/pay (`expense.edit`), delete-with-undo. |
| `reports` | Reports | `reports` | `viewReports` ~6099 | Date range + branch scope (single branch or "All branches"): sales, tax, cost, discounts, gross profit, expenses, damage, net; per-day table; per-bill profit ranking; line-level sale/cost maths. Profit figures hidden without `profit.view`. |
| `staff` | Staff & access | `staff` | `viewStaff` ~6378 | People list (name, role, branches, bills, target %), add/edit staff, enable/disable, delete, per-staff ledger, `viewStaffDetail` ~6426 with the permission checklist (`PERM_GROUPS`). |
| `bin` | Bin | `settings` | `viewBin` ~244 | Soft-deleted bills, items, parties, expenses and more for 7 days (`TRASH_DAYS`), with restore and "empty bin". |
| `settings` | Settings | `settings` | `viewSettings` ~6469 | Four sub-tabs — **Company**, **Invoice / billing**, **Activity**, **Cloud** — see §6. |
| `profile` | My profile | none (any signed-in person) | `viewProfile` | The signed-in person's own page (v194): a hero card (initials tile, name, `@user ID` · role, Active badge), a three-column strip (**this month** with bill count, **target** %, **ledger** balance) and **five tabs** — **Ledger**, **Sales**, **Purchases**, **Damage**, **Account** — each holding one paginated list (`profState()` → `ui.prof {tab, limit}`, `profListHTML`). Only the first page of `PROF_PER` (12) rows is drawn; **Load more** raises `ui.prof.limit` (a tab change resets it), so a long ledger never renders at once. A search button at the right of the strip (`prof-search` → `prof-search-close`, `ui.prof {open, anim, q}`) unfolds over the tabs on phones and sits beside them from 720px; it filters only the open tab's own rows (`profQ`/`profHas`, `data-input="prof-q"`), shows "N of M" in the section head, and resets the page on every keystroke. Rows are `.prow` buttons with a `.ptile` icon (`.plist` is `minmax(0,1fr)` so long titles ellipsis instead of widening the page) that each open their own detail: a ledger sale opens the bill preview (`inv-view`), a purchase `purchaseView()` (`purchase-view`), a damage entry a read-only sheet (`prof-damage` → `profDamageView`), any other ledger row a small statement modal (`prof-entry` → `profEntryView`; `staffEntries` now carries `recType`/`recId` for this). Sales/purchases/damage lists follow the usual scoping (`visiblePurchases()`, visible branches, own `staffId`) and hide amounts without `profit.view`/purchase rights. **Account** holds the target progress bar, read-only details (user ID, role, branches, joined date, access) and **Change my password** (`data-form="profile-password"`: current + new ×2, checked with `S.verifyPassword`, then `S.setPassword`). `tabAllowed('profile')` always returns true, so it needs no permission entry. |

### 4.1 Physical stock count (v163, v164 review flow)

A shelf-to-system count, reached from the **Stock count** button in the Items page head
(`data-act="stock-count"`). It is not a top-level tab; it replaces the Items page body while
`ui.scOpen` is true and keeps `ui.itmCount` (the draft) in memory.

- **Permission:** `stock.count` lets staff take the count and submit mismatches for review.
  Applying corrections requires `stock.edit` or owner. Owner always can do both. Cashier and
  manager role presets include `stock.count`; an existing staff record gains it only when the
  owner ticks "Take physical stock count" in Staff & access.
- **Branch:** the count belongs to `ui.branch` when it is started and applies to that branch
  (`draft.branchId`), even if the active branch is switched later. `S.visibleBranches()` is
  checked before applying/sending.
- **Draft:** `localStorage['billing.stockcount.v1']` holds `{branchId, rows:{itemId:'count'},
  q, cat, only, step, note, startedAt}`. Rows hold the typed string, so `""` = not counted and
  `"0"` = counted zero. `scSaveDraft()` runs on every edit; `scReadDraft()` (boot) drops a draft
  whose branch the signed-in staff cannot see. The Items page shows an "Unfinished stock count"
  banner with Resume / Discard.
- **Screens** (`viewStockCount`): step 1 is the count sheet — progress bar, match/short/extra
  counts, search, category chips, "Only uncounted", one row per active item with the system
  quantity, a numeric input (`data-input="sc-count"`) and a `=` button that copies the system
  quantity. Typing patches the row badge and the summary in place (`scRefreshRow`,
  `scRefreshStats`) instead of re-rendering, so the caret never jumps. Step 2 is the review —
  only the differences, `in app → counted`, the delta, the value at cost (only with
  `profit.view`), a reason/note field, Keep counting / Apply or Send to owner / Discard.
- **Applying** (`scApply`): only `stock.edit`/owner can apply corrections directly. Each
  corrected row calls `S.addStock` and pushes a `damages` entry with `adjust:true, adjusted:true,
  stockMoved:delta, reason:<note or "Physical stock count">`, the same record the manual Adjust
  stock modal writes, so item history, the damage list, reports and cloud sync need no new code.
  A count where everything matches still logs and closes. Staff with only `stock.count` see
  "Send to owner" when there are mismatches.
- **Send to owner** (`scSend`): creates a `db.stockcounts` pending request with mismatch details
  (item, in-app qty, counted qty, delta, cost), clears the draft, logs activity, and toasts the
  sender. Owner/stock.edit users see a dashboard "Needs attention" alert and an Items-page banner;
  opening it shows `scReqModal` with per-item **Adjust** buttons, **Apply all remaining**, and
  **Dismiss**. Each applied item updates stock and writes the same adjustment record.
- **FAB:** `fabFor('items')` returns `null` while a count is open.
- CSS: the `.sc-*` block in `redesign.css` (tokens only, so dark mode follows automatically).

Additional non-tab screens/modals reached from these pages:

- **Bill preview** (`renderBillPreview` ~8787): invoice header with customer/date/payment mix,
  narration, the real document rendered in a `.paper` frame, then actions: layout select, Share
  PDF, Download, Print, WhatsApp, Record payment / Mark fully paid, Return items, Edit, Delete.
- **Estimate preview** (`estPreview` ~2809): same document with quote wording and its own actions.
- **Global search** (`global-search`): one modal searching bills, customers and items.
- **Item sheets** on the bill screen (pick item, quantity, price) — overlay divs with
  `data-act="close-item-sheet"` / `item-sheet-toggle`.
- **Line details** modal (`data-form="linedetails"`, also `F2`): per-line description, IMEI, serial.
- **Stock adjust**, **damage**, **purchase**, **return**, **complaint**, **transfer**, **expense**,
  **customer/supplier**, **staff**, **branch**, **cloud**, **force-password** modals — all via
  `openModal(title, html, opts)` (~6809) / `closeModal()` (~6846).

### Navigation chrome

- `#nav` (sidebar) and `#bnav` (phone bottom bar) are filled from `allowedTabs()`; the bottom bar
  shows a few main tabs + "More" → sidebar.
- `fabFor(tabId)` (~1149) decides the floating create button **per screen** (New bill, New
  estimate, Add supplier/customer, New complaint, New damage entry, New expense, New item, New
  purchase, New transfer, Add staff; `null` hides it). `syncCreateButtons()` hides the duplicate
  inline create button on wide screens.
- `ui.tab` is remembered for the browser tab session (`sessionStorage['billing.tab']`) and
  restored only if still allowed. Same for the branch (`billing.branch`).

---

## 5. Permissions and roles (store.js ~39–100)

```js
ALL_PERMS = ['dashboard','bill','invoices','returns','purchases','damage','complaints',
  'transfer','items','customers','ledgers','expenses','reports','staff','settings',
  'price.edit','discount','invoice.delete','stock.edit','stock.count','expense.edit',
  'purchase.edit','profit.view','damage.settle','damage.entry','damage.delete',
  'purchase.entry','purchase.pay']
```

- Screen permissions are the first 15 and match `TABS[i].perm` (with two exceptions handled in
  `tabAllowed`): `purchases` also opens for `purchase.entry`/`purchase.edit`; `damage` opens for
  any `damage.*`.
- Action permissions: `price.edit` (change price), `discount` (give discounts), `invoice.delete`
  (edit/delete bills), `stock.edit`, `stock.count` (take a physical stock count and send
  mismatches for review; applying corrections requires `stock.edit`/owner — see §4.1),
  `expense.edit`, `purchase.edit`, `purchase.entry`
  (create purchase / submit for approval), `purchase.pay` (record purchase payment),
  `damage.entry` / `damage.settle` / `damage.delete`, `profit.view` (see cost, purchase prices,
  profit, supplier & staff ledgers).
- `PERM_LABELS` = human labels, `PERM_GROUPS` = how the checklist is grouped on the staff form,
  `ROLE_PERMS` = defaults applied when picking a role (owner = all, manager = most, cashier =
  day-to-day only without profit/settings/staff).
- Checks: `S.isOwner()`, `S.can(perm)` (owner always true), plus wrappers in app.js such as
  `canSubmitPurchase()`, `canPayPurchase()`, `canDeleteEntry(kind)`, `canSeeSuppliers()`.
- The staff record holds `perms: [...]`; `migratePerms`/`migrateStaffPerms` upgrade older shapes
  on load. Passwords are stored hashed (`hashPassword`, `isHashed`, `verifyPassword`) with legacy
  plaintext migrated on demand; `needsPasswordChange` drives the forced change flow.

**When you add a screen or a destructive action, add a permission, a label, a group entry and the
owner/manager/cashier defaults — otherwise the checklist UI and role presets silently miss it.**

---

## 6. Data model (store.js `defaults()` ~139)

Everything lives under one localStorage key: **`billing.app.v2`** (`Store.KEY`). `load()` runs
`normalize()` which fills missing collections and migrates old shapes (e.g. invoice `items` →
`lines`, invalid `receiptStyle`).

```js
db = {
  settings: { … },            // see below
  branches: [ { id, name, address, phone } ],
  staff:    [ { id, name, username, password(+hash), pin, role, branchId, active,
                perms:[], target, created,
                dash?{ show:{sectionId:bool}, cards:{cardId:bool}, order:[sectionId], shortcuts:[qkId] } } ],
  items:    [ { id, name, sku, category, price, cost, reorder, stock:{branchId:qty},
                discontinued?, created } ],
  customers:[ { id, name, phone, email, address, opening?, created } ],
  suppliers:[ { id, name, phone, email, address } ],
  invoices: [ { id, no, date, created, branchId, staffId, customerId, lines[], discount,
                taxRate, charges[], fields[], subtotal, tax, roundOff, total, paid,
                payments[{method,amount}], emi{}, method, note, internalNote } ],
  estimates:[ { same as invoice minus paid/payments, convertedAt, convertedNo } ],
  sreturns: [ { id, no, date, created, invoiceId, branchId, customerId,
                lines[{itemId,qty,price,…}], total, method, byName } ],
  purchases:[ { id, no, invoiceNo, date, created, supplierId, method, payments[], paid, due,
                subtotal, discount, shipping, total, note,
                lines[{itemId,name,qty,cost,disc,quality,brand,color,size,serial,
                       alloc{branchId:qty}}], byName, createdById, createdByRole,
                status:'pending'|'approved', approvalSeenBy[] } ],
  preturns: [ { id, no, date, supplierId, purchaseId, lines[], total, … } ],
  damages:  [ { id, date, created, branchId, itemId, name, qty, costValue, responsible,
                reason, byName, staffId, adjusted, adjustedAt, adjustedByName } ],
  transfers:[ { id, no, date, from, to, lines[], status:'pending'|'accepted'|'rejected',
                acceptedBy, acceptedAt } ],
  complaints:[ { id, no, date, customerId?, invoiceId?, itemId?, text, status, … } ],
  expenses: [ { id, date, branchId, category, amount, paid, method, staffId, note,
                linkedBills[] } ],   // paid = settled part; balance = amount - paid
  staffLedger: [ { id, staffId, date, type, debit, credit, note } ],
  activity: [ { text, type, who, branch, date, at } ],        // newest first, capped on read (80)
  stockcounts: [ { id, date, branchId, staffId, byName, note, status:'pending'|'applied'|'dismissed',
                items:[{itemId,name,have,counted,delta,cost,applied}], counted, total } ],
  cats: [],                                                    // item categories
  counter: 1040, ecounter: 100, tcounter: 100, pcounter: 200, rcounter: 300, ccomp: 1,
  seeded: true
}
```

Key `settings` groups (all editable from Settings):

- Business identity: `business`, `address`, `phone`, `email`, `logo` (data URL), `gstin`.
- Money: `currency` (₹), `taxRate`, `taxOn`, `discountType` (`amount`|`percent`), `roundOffOn`.
- Numbering: `prefix` (`INV`), per-branch document numbering via `nextDocNo(sid, rec)` (~345)
  using `counter`, `ecounter`, `tcounter`, `pcounter`, `rcounter`, `ccomp`.
- Bill content: `terms`, `termsList[]`, `extraCharges[{id,name,amount}]`,
  `billFields[{id,label}]`, `receiptStyle` (`a5|modern|gst|receipt`).
- Print switches (many booleans): `printTextSize`, `pageSize`, `orientation`, `billTheme`,
  `printRepeatHeader`, `printCompanyName`, `printLogo`, `printAddress`, `printPhone`,
  `printEmail`, `printGstin`, `printBillOfSupply`, `extraTopSpace`, `printOriginalDuplicate`,
  `txnSaleName`, `txnPurchaseName`, `expandTable`, `minRows`, `printTotalQty`, `printDecimals`,
  `printReceived`, `printBalance`, `printCurrentBalance`, `printTaxDetails`, `amountGrouping`,
  `amountWordsFormat` (`indian`|`intl`), `printYouSaved`, `printDescription`, `printTerms`,
  `printReceivedBy`, `printDeliveredBy`, `printSignature`, `signatureText`, `printPaymentMode`,
  `printAcknowledgement`, `printPageNumbers`.
- Banking: `bankName`, `bankAccountName`, `bankAccount`, `bankIfsc`, `upiId`,
  `showBankOnInvoice`, `showUpiQrOnInvoice`.
- Behaviour: `stockPolicy` (`warn`|…), `dashboard { view, order[], shortcuts[], cards{}, sections[], limits{} }` (shop
  default; each staff record's own `dash` is merged over it — `order` is the drag order, `shortcuts`
  the five tile ids),
  `appearance { mode:'light'|'dark', color }`, `cloud { url, key, shop, auto, syncedAt, lastError }`.

**Other localStorage / sessionStorage keys**

| Key | Purpose |
| --- | --- |
| `billing.app.v2` | The whole database. |
| `billing.theme.v1` | Last chosen light/dark mode (mirrored in `settings.appearance.mode`). |
| `billing.session.v2` | Signed-in staff id — localStorage on purpose so a refresh/close keeps you signed in; legacy `sessionStorage` value is migrated once. Cleared only by explicit sign-out. |
| `billing.snapshots.v1` | Daily snapshots (`SNAP_KEEP` 7) so "restore from yesterday" works. |
| `billing.trash.v1` | Bin entries, purged after `TRASH_DAYS` (7). |
| `cloud_sync_v1` | Last cloud sync metadata. |
| `billing.tab`, `billing.branch` (sessionStorage) | Which tab/branch this browser tab is on. |
| `eod remind …` (app.js ~1891) | Once-a-day guard for the EOD notification. |

Deleting a bill/item/party/expense **parks** it in the bin (`trashAdd`) instead of removing it;
`trashRestore` brings it back, `trashEmpty` clears. Undo of the last destructive action is
available through the toast (`do-undo`, `lastUndo`).

Bill maths live in `Store.compute(lines, discount, taxRate, extraCharges, opts)` →
`{ subtotal, lineDisc, billDisc, discount, taxable, cost, tax, charges, roundOff, total }`
(store.js `computeRaw`). Use it everywhere; never re-derive totals in a view. All money goes
through `money()` / `r2()` (2-decimal rounding) and dates are plain `YYYY-MM-DD` strings —
string comparison is the date comparison used throughout.

---

## 7. Settings sub-tabs (`viewSettings` ~6469, `ui.settingsTab`)

### Company
- Business logo (upload as data URL `data-change="logo-upload"`, remove). The upload opens a
  **square cropper** (`logoCropOpen`): the picture sits in a square frame with a rule-of-thirds
  grid, drag to pan and the slider to zoom (`logoCropClamp` keeps it covering the frame), then
  **Use this crop** draws the visible square into a 512×512 canvas and stores that PNG. The stored
  logo is therefore always square and never stretched.
- Appearance: light/dark mode and accent colour.
- **My dashboard**: per-staff switches for every dashboard section (summary card, trend chart,
  shortcuts, EOD, targets, needs attention, complaints, collect, recent bills, low stock) and for
  the numbers inside the summary card (sales today, this month, expenses, unpaid, my target,
  purchases). Each change writes straight to `staff.dash` for the signed-in person
  (`data-change="dash-pref"`), with **Reset to shop default** (`dash-reset`) clearing it. The same
  list opens from the dashboard ⋮ menu (`dash-custom`), so staff without the `settings` permission
  can still arrange their own dashboard. Missing switches fall back to `settings.dashboard`.
- **Card order by drag** (v181): each section row in that list starts with a dotted handle
  (`.dpref-drag`). Dragging it moves the row and saves the new order to `staff.dash.order`
  (`pointerdown`/`pointermove`/`pointerup` on `document`, started by `dprefDragStart` in boot; the
  DOM is reordered during the drag, `render()` runs once on release). Works with a finger as well
  as a mouse — the handle has `touch-action:none` and `pointerdown` is cancelled so the row's
  checkbox never toggles by accident. `dashOrder()` reads the person's list, then the shop list,
  then `DASH_ORDER`, and appends any section this build added, so a new card never hides at the
  bottom for someone with a saved order.
- **Choose shortcuts** (`qk-pick`; on the dashboard it opens from a **press and hold** on the
  Shortcuts panel — `qkHoldStart`/`qkHoldMove`/`qkHoldEnd` in app.js, 500 ms, cancelled by a move
  of more than 10 px, and the `qkHold.fired` flag swallows the click that follows so the held
  shortcut does not also run): a checklist of the `QK_ITEMS` catalogue, up to 20 at once, in the order
  ticked. The dashboard shows them inside one panel (`.qk-card`: a horizontally scrollable `.qk-row`
  of borderless buttons, each a 44px tinted icon tile in its tone colour over an 11px two-line label;
  the tiles shrink to 34px on phones narrower than 360px and grow to 40px on wide screens.
  **No title or Edit link** — that is what the hold is for. Each entry carries the action it runs
  (`data-act` / `data-id`) and the tab it needs, so `qkCatalog()` hides entries the person cannot
  reach; tiles therefore always open a screen that already exists. Changing a box saves
  `staff.dash.shortcuts` and redraws the dashboard behind the sheet (`qk-reset` clears it).
- Business details (`data-form="settings"`): name, address, phone, email, GSTIN, currency, tax
  rate, prefix, terms, bank/UPI details.
- Branches: list, add (`data-form="branch"`), edit, archive/delete.
- Backup & restore: download JSON backup, import a backup file.
- App version (shows `APP_VERSION`), and owner-only "Download or delete all data".

### Invoice / billing (`data-form="invoicesettings"`)
Grouped print/layout cards, each a `pset-card` with a `pset-head`:
**Themes** (layout + appearance of the document), **Print Company Info/Header** (which identity
fields print, logo, GSTIN, bill-of-supply, top space, original/duplicate, transaction names,
table expansion, min rows, totals/qty/decimals/received/balance/tax details/amount grouping/words
format/round off, "You Saved"), **Invoice numbering & tax**, **Totals & Taxes**, **Footer**
(description, terms, received/delivered by, signature + custom text, payment mode,
acknowledgement, page numbers), then **Extra charges** (inline editable rows,
`sc-charge-name` / `sc-charge-amount` / `sc-charge-add` / `sc-charge-del`), **Extra bill fields**
(same pattern with `sc-fields*`), **Payment details & QR code**, **Terms & conditions**
(`termsList`, `sc-terms*`).
Every toggle writes into `db.settings` on submit and the invoice layout reads it live.

### Activity
Read-only list of the newest 80 `db.activity` entries (text, who, branch, date/time, type badge).
Write with `logActivity(text, type)` (~69) — call it whenever a user-visible change happens.

### Cloud
Supabase URL / publishable (anon) key / shop code / auto-sync checkbox (`data-form="cloud"`),
status block, **Upload now**, **Load from cloud**, **Check data**, plus the one-time setup SQL
(`CLOUD_SQL`, app.js ~414, rendered into `<pre id="cloudSql">` with a copy button).

---

## 8. Invoice / estimate document pipeline

One HTML builder feeds every output; this is deliberate — screen, print and PDF must look
identical.

```
BILL_LAYOUTS (app.js ~7483)
  a5      'Sales invoice (A5 landscape)'   paper: a5
  modern  'Modern band (A4)'               paper: full
  gst     'Detailed tax invoice (A4)'      paper: full
  receipt 'Small receipt (80 mm)'          paper: receipt

billStyle(style) → normalises to a valid id (fallback 'a5')
billPaper / billIsReceipt / billLayoutName / billShortName

billDocHTML(inv, style)  ~7989   → the document markup inside <div class="inv">
docWidthPx(style)        ~8058   → 302 (receipt) / 703 (A5 & A4)
buildTextPdf(inv, style) ~8077   → vector jsPDF (text-based, selectable, small)
buildDocCanvas(inv, style) ~8376 → html2canvas render of billDocHTML
pdfFromCanvas(canvas, style) ~8460
buildBillPdf(inv, style) ~8486   → chooses text PDF, falls back to canvas PDF
pdfFor(invId, style)     ~8510   → builds and caches the PDF for preview (ui.pdf)
downloadPdf / sharePdf / shareWhatsApp   ~8714 / 8724 / 8741
renderBillPreview(inv)   ~8787   → modal: .paper frame + fitPaper() + actions
printInvoice(id, style)  ~8846   → injects @page rule + #print markup, window.print()
```

- Preview modal actions: `pdf-share`, `pdf-download`, `pdf-print`, `pdf-wa`; layout select
  `data-change="pdf-style"` (per-invoice, remembers `ui.previewStyle`).
- Print sizing: receipt → `@page{size:80mm auto}`, A5 → `@page{size:A5 landscape}`,
  A4 → `@page{size:A4}`, with matching `#print` classes `print-receipt` / `print-full print-a5`
  / `print-full`. Print CSS lives at the end of `styles.css`.
- Estimates reuse `billDocHTML` with quote wording — if you change the document, both a bill and
  an estimate must still render (there is no separate estimate template).
- A QR code (UPI) is generated with `qrcode.min.js` when `showUpiQrOnInvoice` is on; the logo is a
  stored data URL.
- Sharing uses `navigator.share` with the PDF file when available, otherwise download; WhatsApp
  opens `wa.me` with text. Permissions/availability are feature-detected — keep the fallbacks.

---

## 9. Cloud sync (Supabase, optional)

Local-first: the app is fully usable with cloud off. When configured, `save()` pushes
straight away (`cloudSchedule`, 300 ms — only enough to batch the handful of saves one action
makes) if `cloud.auto`; the connection watchdog (§9.1) and a retry timer (`cloudRetrySoon`:
5 s, 10 s, 20 s, 40 s, then every minute) catch up after a failure, and `flushCloud()` sends what
is left when the page is hidden or closed. A save that lands while an upload is running sets
`cloudWait` and goes out as soon as that upload finishes — it is never dropped.
- **Every reload syncs by itself.** `cloudAutoSync()` (called from `boot()`) restores the cloud
  copy on a fresh browser, and on a browser that already has data it first pushes changed
  records, then pulls the cloud copy (`cloudPull(true)`, silent) and redraws, so a refresh always
  shows the newest shop. "Load from cloud" in Settings stays as the manual fallback. Auto sync is
  skipped when `cloud.auto` is off or offline.
- **A pull merges, it never replaces the database** (`cloudApplyCopy`). A bill saved here is in
  `localStorage` first and reaches Supabase a moment later; the old "download and swap" made such
  a bill disappear for good when a refresh or catch-up landed in between. Now: a row this device
  changed and has not uploaded wins and is sent; a row uploaded before and missing from the cloud
  was deleted on another device and is dropped; a row queued for deletion is not resurrected; a
  table that could not be read (or reads back completely empty while this device has uploaded
  rows) is left untouched. Collections the cloud does not carry (`cats`, `branchArchive`) and the
  document counters (kept at `max(local, cloud)`) survive a pull.

- Config lives in `db.settings.cloud` (`url`, `key`, `shop`, `auto`, `syncedAt`, `lastError`), see
  `cloudConf()` / `cloudReady()` / `cloudConfSave()`; metadata in `localStorage['cloud_sync_v1']`.
- `CLOUD_TABLES` (app.js ~736) maps local collections to tables, each with a `row()` that flattens
  a few searchable columns and keeps the full object in `data`:
  `branches, staff, items, customers, suppliers, invoices, estimates, purchases, sreturns,
  preturns, transfers, damages, complaints, expenses, staffLedger → staff_ledger, activity`,
  plus `stockcounts` and a single `app_settings` row. `supabase-schema.sql` must contain them all (the owner pastes
  it once in the SQL editor).
- Rows are scoped by a **shop code** column (the "password" shared by devices) — there are no
  Supabase auth users, so anyone with URL + anon key + shop code can read that shop.
- Push = upsert by id per table, each table's hash map saved as soon as it lands; pull =
  download and **merge** per table, page by page (`cloudFetchTableRows`, 1000 rows a request —
  PostgREST's cap would otherwise look like "the older bills were deleted"); "Check data" verifies
  tables exist. **One failing table no longer blocks the rest** — a missing table (e.g. PostgREST
  `PGRST205` "Could not find the table 'public.estimates'") used to stop every table after it, so
  bills never reached the cloud. The first error is kept, surfaced as `lastError` in the Cloud
  card and retried; it is an external-DB problem, not something a code change fixes.
- Do not add a table without: an entry in `CLOUD_TABLES`, a matching block in
  `supabase-schema.sql`, and inclusion in the pull/normalise path.

### 9.1 Connection watchdog (offline → online sync)

Billing must never wait for the internet: every change is written to `localStorage`
first, and the cloud copy is a mirror that catches up. The watchdog makes that visible
and automatic.

| Piece | Where | What it does |
| --- | --- | --- |
| Header pill | `#netPill` in `index.html`, `.net-pill` in `redesign.css` | One word and no dot: **Live** (green) while the internet is up *and* the realtime channel is subscribed, **Offline** (red) otherwise — no internet, cloud not configured, or live updates not running. The reason is in the `title`/`aria-label`. Tapping it re-checks (`data-act="net-refresh"`). |
| `netState()` | app.js, `ui.net { online, at }` | Last known connection. `at` doubles as the "have we checked yet" flag. |
| `netPaint()` | app.js | Repaints the header word and its title. Takes no argument: it reads `ui.net.online` and `rt.state`, so `cloudSetStatus`, `netApply` and `rtPaint` all end up calling it and the pill can never contradict the socket. |
| `netProbe()` | app.js | `HEAD manifest.json?net=<ts>` with `cache:'no-store'`. **HEAD is not handled by `sw.js`**, so a cached answer cannot fake connectivity (a wifi with no internet reports `navigator.onLine === true`). 6 s abort. |
| `netPendingCount()` | app.js | `cloudPlan()` diff count = local changes not yet in Supabase. |
| "N bills waiting" pill | `#syncWait` in `index.html`, `.sync-wait` in `redesign.css`, `cloudWaiting` / `syncWaitPaint` / `syncWaitSoon` in app.js | Amber pill beside Live/Offline, **only while something saved here has not reached Supabase** (v180). It names bills first (`3 bills waiting`), falls back to `N changes waiting` for anything else, and hides at zero. On phones it shrinks to the number and an up arrow. Tapping it runs the same `net-refresh` action as the Live pill: re-check the connection and send what is waiting. `syncWaitSoon` throttles the recount (hashing the whole database) to one pass per burst of saves; `syncWaitPaint` runs again as soon as an upload finishes. |
| `netApply(ok, opts)` | app.js | Stores the result, paints the dot, toasts the transition, and on offline → online calls `cloudPush(true)` to upload everything that piled up. |
| `netCheck` / `netTick` / `netStart` | app.js | One probe; probe + push when online; starts the 20 s poll (`NET_POLL_MS`) and the `online`/`offline`/`visibilitychange` listeners from `boot()`. |

Behaviour rules to keep:

- `cloudSchedule()` refuses to queue a push while offline, sets `cloud.lastError` and shows
  one toast per offline session (`netOffToasted`). The changes stay queued via the
  `cloud_sync_v1` hash map — there is no separate outbox to drain.
- `cloudPush()` success always toasts `N change(s) saved to the cloud` (staff must see that
  the work left the device); failures toast once per distinct message (`cloudErrShown`), schedule
  a probe so a network drop is noticed even if the browser never fires `offline`, and arm
  `cloudRetrySoon()`.
- A response with no body (201/204 from `Prefer: return=minimal`) is not an error: `cloudReq`
  returns `null` instead of parsing an empty string as JSON.
- `cloudSettingRow()` leaves `cloud.syncedAt` / `cloud.lastError` out of the uploaded settings. Sent
  along, every upload changed the row it had just written, so one record always looked pending:
  the app re-uploaded it (and toasted about it) after every sync and the waiting pill never went
  away. Keep them out of the row; they are this device's bookkeeping, not shop settings.
- The watchdog only pushes when `cloud.auto` is on and `cloudReady()`; with no Supabase
  config it still shows the dot and the offline/online toasts.
- Never replace the probe with `navigator.onLine` alone, and never let the probe be answered
  from the service-worker cache (that is why it is a HEAD request).

---

### 9.2 Live updates (Realtime, v175)

`supabase.min.js` (vendored supabase-js v2 UMD) keeps one websocket per open device so
row changes arrive without a reload, a save or the 20 s watchdog poll. The code sits right
after `cloudAutoSync()` in app.js (`RT_CHANNEL`, `rt`, `rtStart/rtStop/rtPaint/rtIncoming/
rtPersist/rtQueueRender/rtFlush/rtResyncSoon/rtResync`).

- `rtStart()` runs at the end of `boot()`, when the Cloud form is saved, and when the internet
  comes back (`netApply`). It follows the **Sync automatically** switch; with auto off the
  channel is closed. One channel subscribes `postgres_changes` (`event: '*'`, `schema: 'public'`)
  for every table in `CLOUD_TABLES` plus `app_settings`.
- **Echo suppression:** an incoming row is merged into `db` and its hash is written into the
  `cloud_sync_v1` map that `cloudPlan()` compares against, so the row is never pushed back.
  A locally saved-but-not-yet-uploaded row wins over an incoming copy (the cashier's bill is
  never replaced under them).
- **Redraw:** `rtQueueRender` batches for 400 ms, then `render()` — which already preserves
  focus, caret and scroll. A queued redraw waits while `<dialog id="modal">` is open, and one
  toast per ~6 s (`Updated from another device`) tells staff the screen moved by itself.
- **Header:** the topbar pill shows **Live** as soon as the channel reports `SUBSCRIBED`, and **Offline** for every other state or with no internet. `rtPaint()` calls `netPaint()`, so the word follows the socket instead of waiting for the 20 s probe.
- `app_settings` changes are applied by `rtResync()`, which reads every table with
  `cloudFetchCopy({strict:true})` (a failed table aborts instead of looking empty) and merges the
  copy with `cloudApplyCopy` — pushing local pending rows first. The same catch-up runs after a
  reconnect, so events missed while the socket was down are not lost. The merge keeps any row
  saved here that has not been uploaded yet, so a catch-up can no longer hide a bill.
- **Setup:** the tables must be in Supabase's `supabase_realtime` publication. The last statement
  of `CLOUD_SQL` / `supabase-schema.sql` is a plain
  `alter publication supabase_realtime set table public.…, …;` — deliberately not a
  `do $$ … foreach … $$` block, because the Supabase SQL editor fails such a block with
  `syntax error at or near "["`. Listing the whole set makes it safe to run again after an upgrade;
  `set table` **replaces** the publication's list, so a project that publishes other tables must
  add them to that list. The Cloud card's `#rtStatus` row shows Live / Connecting / Reconnecting /
  Off, with the realtime error message when a table is missing.
- **Multiple staff and branches:** every merge and every cloud copy runs `syncSession()` — `Store.revalidateSession()` clears the session when the signed-in record was switched off or deleted elsewhere (then `showLogin()` + a toast), and a branch that is no longer in `S.visibleBranches()` falls back to `startBranchId()`. Permission changes land on the same redraw: the nav, the tab guard (`tabAllowed`) and every `can()` read `db`, so a screen that just became forbidden moves to the first allowed one. `render()` already refuses to draw without `S.currentStaff()`.
- **CSP:** `index.html` allows `wss://*.supabase.co` (an `https://` source does not cover `wss:`).

## 10. Theme and styling

- `<html data-theme="light|dark" data-color="red|…">`; `applyTheme(mode, color)` (app.js) sets the
  attributes, the meta `theme-color`, and persists via `Store.setTheme` +
  `settings.appearance`.
- `redesign.css` owns the **tokens**: `:root` (light) and `html[data-theme="dark"]` (~line 84).
  Anything hard-coded (hex, `#fff`, `rgba(255,…)`) breaks dark mode. Panels must use
  `var(--card)` — a missing `--card` in the dark block is exactly what made the sale page's
  "Billed Items" panel stay white.
- Accent palettes are per `data-color` (`--primary` and friends).
- Some older screens (`styles.css`) still carry **screen-specific dark overrides** near their
  rules, e.g. `html[data-theme="dark"] .dc-check-row .dc-val { color: var(--text) }` at ~1901.
  Prefer tokens in `redesign.css`; add a local override only when a component has a hard-coded
  colour you must not refactor.
- `--card` is the canonical panel background for new components (light and dark).

---

## 11. PWA, caching, versioning

- `manifest.json`: standalone, portrait, `start_url ./index.html`, icons 192/512 (+maskable).
- `sw.js`: `VERSION` names the cache (`bill-app-v168`); install pre-caches `CORE`; fetch is
  network-first online, cache fallback offline; activate deletes old `bill-app-*` caches and
  claims clients.
- **Bumping the version is a release step, not optional.** When app files change:
  1. `APP_VERSION` in `app.js` (~12),
  2. `VERSION` in `sw.js`,
  3. the `?v=` query strings in `index.html` (currently `bill-count168` on two stylesheets and
     `app.js`).
  Without this, phones keep serving the old CSS/JS from cache.
- CSP (in `index.html`) forbids inline scripts and third-party origins; everything is bundled
  locally. Add any new remote origin to `connect-src` deliberately.
- No analytics, no external fonts, no network calls except Supabase.

---

## 11.1 Android app (Capacitor)

The same web app ships as a native Android app through **Capacitor**. The web files at
the repo root stay the only source; nothing is edited inside `android/` except the
project settings listed here.

| Piece | What it does |
| --- | --- |
| `package.json` (root) | Capacitor 9 tooling and the scripts below. |
| `capacitor.config.json` | `appId com.billinginventory.app`, `appName Billing & Inventory`, `webDir www`, `androidScheme https`. |
| `scripts/copy-web.js` | Copies the web files into `www/` (git-ignored). Script order: `npm run web:copy`. |
| `scripts/make-icons.js` | Draws `ic_launcher`, `ic_launcher_round`, `ic_launcher_foreground` (adaptive) and every `splash.png` from `logo-icon-512.png`, on `#f5f7fb`. Run `npm run icons` after a logo change. |
| `android/` | The native project made by `npx cap add android`. Committed, so a build needs no scaffold step. |
| `.github/workflows/android.yml` | Builds a debug APK in the cloud on every push to `newfix1` (Actions → Artifacts → `app-debug-apk`). |

Scripts: `npm run android:sync` (copy web files + `cap sync`), `npm run android:open`
(Android Studio), `npm run android:build` (`gradlew assembleDebug`), `npm run android:apk`
(both). Output: `android/app/build/outputs/apk/debug/app-debug.apk`.

Rules to keep:

- **The web app is the app.** A screen change needs no Android work: run
  `npm run android:sync` (or push, and the workflow does it) and rebuild.
- **The service worker is off in the native app.** `boot()` skips `sw.js` registration when
  `window.Capacitor.isNativePlatform()` is true, because the files already sit in the APK;
  a cache there would only serve an old copy after an app update.
- `android/app/src/main/AndroidManifest.xml` carries `INTERNET` and `VIBRATE` (haptics).
  Add a permission there when a new feature needs one.
- Building needs **Node 24+** (the Capacitor CLI refuses older), JDK 21 and the Android SDK
  (`compileSdk`/`targetSdk` 37, `minSdk` 26, in `android/variables.gradle`). The Freebuff VM has
  no JDK and no SDK, so `gradlew` cannot run here — use the Actions workflow or Android Studio.
- The workflow runs `npx cap sync android` (which registers the native plugins in Gradle) and
  uploads `app-debug-apk`. The same file is published on the Releases page under the fixed tag
  `apk-latest`, so the download link never changes. A debug APK installs on a phone after
  "install unknown apps" is allowed.
- **Bill notification (v293).** `@capacitor/local-notifications` is a dependency. `notifyInvoice(inv)`,
  called at the end of `saveBill`, posts on the channel `bills`: title `Bill INV-1041 · ₹ 1,530.00`,
  body `customer · N items · ₹ due|fully paid`, and `extra.invoiceId`. `nativeNotificationsStart()`
  (top level, just before the service-worker block) makes the channel, asks for permission and
  listens for `localNotificationActionPerformed`; a tap runs `openInvoiceFromNotification(id)`, which
  switches to that bill's branch, opens **Invoices** and shows the bill preview. The manifest carries
  `POST_NOTIFICATIONS`. A browser tab has no plugin, so every call is a guarded no-op there.
  Only **new** bills notify — an edit through `updateInvoice` does not.
- **A bill from another phone (v295).** `rtIncoming` calls `remoteBillNotify(data)` when an
  `invoices` INSERT arrives over the live link: a toast here, plus a phone notification when the app
  is Android. This only works while this phone has the app open and the live link is joined; a phone
  whose app is closed needs a real push service (Firebase), which the project does not use.
- **Status bar (v294).** `@capacitor/status-bar` is a dependency; `nativeStatusBar()` sets
  `overlaysWebView:false`, `style` `DARK` on the light theme and `LIGHT` on the dark theme, and the
  bar colour `#f5f7fb` / `#0a0f19`. `applyTheme` calls it, so the bar follows a theme switch.
  `capacitor.config.json` carries the same values in `plugins.StatusBar`. The page gets
  `html.native-app` and the end of `redesign.css` adds the safe-area padding, so an edge-to-edge
  screen (Android 15+) never hides the header under the clock.
- **Network state (v294).** The app is served from the phone, so the `HEAD manifest.json` probe
  always failed and the app said **Offline** with the internet on. `netProbe()` now asks
  `@capacitor/network` (`nativeNetworkProbe`) when it runs inside the app, and
  `nativeNetworkStart()` listens to `networkStatusChange` to run `netApply`. The browser keeps the
  HEAD probe. **Offline with cloud not set up is correct** — the pill means "live updates are not
  running"; enter the Supabase URL, key and shop code in Settings → Cloud on the phone to get
  **Live**.
- A blob download (`pdf-download`, `pdf-share`) may not open inside the Android WebView.
  Test those two buttons on the phone after an app change.
- Bump `versionCode` / `versionName` in `android/app/build.gradle` before a Play Store
  release; a debug APK installs over the old one without that.

---

## 12. Where to change what (cheat sheet)

| I want to… | Go to |
| --- | --- |
| Add/rename/reorder a top-level screen | `TABS` (app.js ~1126), `render()` (~1560), `fabFor` (~1149), add a `viewX()` |
| Add an action inside a screen | `data-act="my-act"` in the view HTML + a branch in `act()` (~8872) |
| Add a form/modal | `data-form="kind"` + a branch in `submit()` (~10158); open with `openModal` |
| Add a permission | `ALL_PERMS`, `PERM_LABELS`, `PERM_GROUPS`, `ROLE_PERMS` in store.js (~39) |
| Change the stock count sheet | `viewStockCount`/`scSend`/`scReqModal`, `sc-*` and `sc-req-*` actions in `act()`, and the `.sc-*` block in `redesign.css` |
| Change the profile page, or what a person can change about themselves | `viewProfile` + `profState()`/`profLedgerTab`/`profSalesTab`/`profPurchasesTab`/`profDamageTab`/`profAccountTab`, `profEntryView`/`profDamageView`, the `prof-tab`/`prof-more`/`prof-search`/`prof-search-close`/`prof-entry`/`prof-damage` actions in `act()`, `data-input="prof-q"` in `onInput()` and `.prof-search*` in `redesign.css`, `data-form="profile-password"` in `submit()`, the `profile` row in `TABS` (`tabAllowed` allows it for everyone), `.prof-*`/`.plist`/`.prow`/`.ptile` in `redesign.css` |
| Change the logo cropper | `handleLogoUpload` → `logoCropOpen`/`logoCropWire`/`logoCropApply`, `.lc-*` in `redesign.css` |
| Add or change a dashboard shortcut | `QK_ITEMS` (+ `QK_ICONS`, its `tone`, `tab` and `need`) and the `.qk-*` block in `redesign.css` (`.qk-card` panel, opened for editing by a long press → `.qk-row` grid → `.qk` buttons); defaults are `QK_DEFAULT` |
| Change the dashboard section order | `DASH_ORDER` / `dashOrder()` in app.js; each person’s own drag order is `staff.dash.order` |
| Add a database collection | `defaults()` + `normalize()` in store.js, a `view` that reads it, and `CLOUD_TABLES` + SQL if it must sync |
| Change bill maths | `computeRaw` in store.js — update every caller through `Store.compute` |
| Change what prints | `billDocHTML` (~7989) + the print switches in `settings` and the invoice settings tab |
| Change the PDF | `buildTextPdf` (~8077) and/or `buildCanvas`/`pdfFromCanvas` |
| Change colours / dark mode | tokens in `redesign.css` (`:root`, `html[data-theme="dark"]`) |
| Add storage/backup fields | `defaults()`, `normalize()`, the backup/import path, and `CLOUD_TABLES` |
| Release | bump `APP_VERSION`, `sw.js VERSION`, `index.html ?v=` |

---

## 13. Conventions and gotchas

1. **ES5-flavoured browser JS.** `var`, `function`, `'use strict'` inside IIFEs; template literals
   are used for HTML only. No modules, no `import`, no transpiler, no `npm`. Keep it that way.
2. **Escape everything.** User text goes through `esc()` (and `money()`/`fmtDate()` for numbers and
   dates) before it reaches HTML. There is no sanitizer beyond that.
3. **One render per action.** `save(); render();` — do not mutate the DOM directly except for the
   deliberate exceptions (caret restore, print markup, paper fitting, toasts).
4. **Never trust `ui` to survive page reloads.** Only `db` (and the few keys in §6) persist.
5. **Branch scoping:** every list/dashboard/report filters by `ui.branch` (`branchInvoices()`,
   `branchExpenses()`, `stockOf(item, branchId)`), except reports with `scope = 'all'`. Forgetting
   the branch filter is the most common logic bug in this codebase.
6. **Permissions are UX only.** Hiding a button is not security. Also check inside `act()` /
   `submit()` before mutating (`if (!can('x')) return toast('No permission')`).
7. **Money** is stored as numbers, displayed with `money()`, rounded with `r2()`; comparisons use a
   `0.009` epsilon (`due <= 0.009` means paid). Do not compare floats with `=== 0`.
8. **Dates** are `YYYY-MM-DD` strings, so `a.date >= from && a.date <= to` is the range test.
9. **Stock** lives in `item.stock[branchId]`; use `Store.stockOf/addStock/totalStock`. Overselling
   is handled by `stockOverLines()` + `allowOversell()` and the `stockPolicy` setting.
10. **Document numbers** come from `nextDocNo()` — never build `INV-…` strings by hand.
11. **IDs** come from `uid()` (time + random base36). Ids are referenced across invoices,
    returns, ledger entries and activity; do not renumber on import.
12. **The document is shared** by bill, estimate, preview, print and PDF. A change there must be
    checked in all four (A5, A4 modern, A4 detailed tax, 80 mm receipt).
13. **Dark mode regressions** come from hex colours and from tokens missing in the dark block.
    Add new surfaces with `var(--card)` / `var(--text)` / `var(--line)`.
14. **Service-worker copies** make fixes look "not applied". Bump the version, or unregister the SW
    and clear caches while developing.
15. **`redesign.css` has a pre-existing stray `}`** near line 1080 (brace balance −1). Browsers
    recover; do not "clean it up" as part of an unrelated change unless you re-verify every screen.
16. Two data quirks to preserve: `normalize()` accepts legacy invoices with `items` instead of
    `lines`; `load()` calls `repairDocNumbers()` to fix duplicated document numbers.
17. There is **no test suite and no linter**. Verification is manual: serve the folder, sign in as
    `owner`, exercise the screen you touched in light and dark mode, and watch the console.

---

## 14. Known limitations / out of scope

- No server-side auth or database: data is per browser, protected only by the shop code when cloud
  sync is on.
- Customer portal, e-invoicing, GST filing, barcode scanning and multi-currency are not
  implemented.
- Purchase approvals use role, not a separate workflow engine: non-owner submissions wait for the
  owner, and restricted users see status but not amounts.
- Cloud sync is a mirror, not collaborative editing: conflicts resolve last-write-wins per row (a locally saved record that has not been uploaded yet is kept over the incoming copy).
- The app is phone-first; wide layouts reuse the same markup with CSS only.
