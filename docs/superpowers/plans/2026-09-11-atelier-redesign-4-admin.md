# Atelier Redesign — Plan 4: Admin

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the admin area as the "branded workspace" of spec §5: an Espresso Night shell with grouped navigation, a dashboard of stats and charts, `DataGrid` list pages that search, sort and page on the client, `SortableList` ordered lists, and sectioned forms with a sticky save bar. On the way, fix admin bugs B5–B13. The work is frontend only.

**Architecture:** Foundations first. Task 1 fixes the API layer: narrow client response schemas (B5), `getAdminProduct` (B12), trimmed product filters (B11), and a `fetchAllPages` helper that loads every row of an admin list. Task 2 adds the shared building blocks in `components/admin/`: `AdminPageHeader`, `FormSection`, `StickyActionBar` and `SortableList`. Task 3 rebuilds the shell, `AdminLayout`. Tasks 4–12 then rebuild one page each on those blocks, test-first. Every task leaves the suite green and the app building.

**Tech Stack:** React 18 + TypeScript (strict), Vite, `@shehandon/vcs-ui` 0.31.1, react-router-dom 6.30, zod 3.25, lucide-react, CSS Modules, Vitest 4 + Testing Library + user-event + jsdom.

**Spec:** `docs/superpowers/specs/2026-09-11-atelier-redesign-design.md`: §5 Admin, §1 visual system, §2.1 theme layer, §6 data flow and errors, §8 testing.

**This is Plan 4 of 5.** Plans 1–3 are complete on branch `feat/atelier-redesign`. Plan 5 covers cleanup and release.

**Starting point:** `feat/atelier-redesign` at `00920ba`.
- From `frontend/`: `npx vitest run` gives `Tests  276 passed (276)` and `Test Files  55 passed (55)`, with clean output; `npm run build` passes.
- From the repo root: `pytest` gives `1 failed, 29 passed, 93 skipped`. The failure is the known, out-of-scope `tests/test_image_processor.py::test_thumbnail_is_300x300`. Plan 4 changes no backend code, so these numbers must not change.
- macOS has no `timeout` command.

## Global Constraints

- Branch: `feat/atelier-redesign`. Never commit to `main`.
- vcs-ui version: `@shehandon/vcs-ui` `0.31.1` exactly (already installed; `package.json` range `^0.31.1`).
- Palette (hex, exact): Ivory `#F4F1EA`, Parchment `#FBF9F4`, Sand `#D9CFBD`, Stone `#6B6258`, Espresso `#1A1714`, Espresso Night `#171411`, Cream `#EDE6D8`, Champagne `#A8864F`, Bronze `#7A5F30`, Gold on Night `#C9AD78`, strong border `#BFB29B`, dark border `#2A2622`.
- Champagne is decorative only (lines, headings ≥ 1.5rem) — never small text. Small gold text uses Bronze.
- Every text colour must meet WCAG AA (≥ 4.5:1).
- Fonts: `--font-display` Cormorant, `--font-sans` Urbanist. Font sizes in `rem` only. **Admin page and section titles use Urbanist 600, not Cormorant** (spec §1.2 and decision 5, "sans titles").
- Square corners: `--radius-base: 0px`. No `border-radius` on product imagery.
- Components: functional, named exports, `readonly` props, theme tokens only (no hard-coded colours in component CSS; a colour swatch's hex from the API is the only inline colour, because it is data).
- CSS: CSS Modules, BEM-free camelCase class names (existing convention), mobile-first `min-width` media queries, breakpoint `768px` = `md`, `1024px` = `lg`.
- Tests first for every behaviour; run with `npx vitest run <path>` from `frontend/`.
- Every commit message ends with:
  ```
  Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
  ```
- `CLAUDE.md` must stay in sync with every change (project rule). Never touch its context-mode block or the migrations list (Plan 5). Never stage `frontend/CLAUDE.md` or `frontend/src/pages/admin/CLAUDE.md`. Never read, print or stage `frontend/.npmrc` (it holds a token). Stage explicit paths only — never `git add -A` or `git add .`.
- **D1 (Plan 2):** the dark-surface accent is in `theme.css`; use `data-mode="dark"` on dark surfaces, never re-derive it.
- **D2 — Frontend only.** Plan 4 makes **no backend, API route, SQL or migration changes**.
  - Where a backend response is incomplete, the frontend adapts: the enquiry update keeps its B13 merge of product fields, and the dashboard drops the storage "used" figure (B6).
  - Only existing endpoints are called.
- **D3 Preserve behaviour.** Every behaviour in the "Behaviour inventory" below keeps working, unless the inventory marks it as an owner-visible change; the task that moves a behaviour tests it.
- **D4 No dead code.** The task that replaces a component deletes the old component, its CSS module and its tests in the same task and updates every import.
- **D5 Tests.**
  - Tooling: Vitest + Testing Library + user-event + jsdom.
  - Mock API modules with `vi.mock`. Wrap components that use vcs-ui `useToast` in vcs-ui `ToastProvider`, and routing components in `MemoryRouter`.
  - Page tests are updated, not deleted, unless their subject is deleted.
  - **Every admin page ends Plan 4 with a test file.** Today only `ProductsPage` (1 test) and `SettingsPage` (3 tests) have tests; keep and update those.
  - Test output must be pristine: no `act()` warnings, no jsdom "Not implemented" errors, and no `console.error` from Zod. The React Router v7 future-flag notices printed once per file are pre-existing and left to Plan 5; nothing beyond them is allowed.
  - The suite stays green after every task. Each task's full-suite step states the exact cumulative counts, with that task's net change in brackets.
  - `npm run build` runs `tsc` over `src`, test files included, with `noUnusedLocals` and `noUnusedParameters`. Test code must type-check too.
- **D6 Verify, don't assume.** Every vcs-ui behaviour relied on below is in "Verified facts"; see that section for how each was checked.
- **D7 Browser checks are controller steps.**
  - Steps marked "(controller)" run in the shared browser session against the already-running dev servers (Vite `http://localhost:5173`, FastAPI `http://localhost:8000`). Never start, stop or restart them.
  - Browser widths: 390, 768 and 1440 px.
  - If a value differs from the expected one, stop and report. Never edit the expected value.
- **D8 "See more" never alone.** `ProductGrid` shows only an odd number of products beside the "See more" tile, so the tile always shares a row at 2 and 4 columns (Plan 3, Task 6).
- **D9 Copy (verbatim).** Hero kicker `New Season`; headline `Quiet Luxury, ` + italic `Made to Move`; hero CTA `Shop the edit` → `/shop`; brand statement `Designed for those who move differently.`; Not-found heading `This page has moved on` with a button to `/shop`; product-page CTA `Enquire about this piece`.
- **D10** Product, category, colour, size, attribute, collaborator and client names are data: render them exactly as received — no `text-transform`, no string changes.
- **D11 Copy (verbatim, Plan 3).**
  - Auth headline `Curated luxury` / `for the discerning few.`; default auth subtitle `Sign in to access your account, orders and wishlist.`; footer `© {year} The Alienz`.
  - Account heading `My Account`; tabs `Overview`, `Enquiries`, `Wishlist`, `Profile`; greeting `Welcome back, {first_name}`.
  - Enquiries empty `No enquiries yet` / `When you enquire about a piece, it appears here.`; wishlist empty `Your wishlist is empty` / `Tap the heart on any piece to save it here.`; both actions `Explore the collection` → `/shop`.
  - Toasts `Profile updated.`, `Address saved.`, `Password changed.`.
- **D12 Copy (Plan 4).** New copy uses British spelling (`Colours`). Existing admin strings stay verbatim unless the Behaviour inventory marks them as changed.
- **Async test hygiene:** a test that renders a component which fetches must let every mocked request settle inside `act()` before it ends. Either `await screen.findBy…` on the final state, or `await settle()` from `frontend/src/test-utils.ts`.
- **Production database:**
  - The dev backend (`uvicorn` on :8000) uses the production Supabase database.
  - Admin browser checks **load and read only**. They never create, edit, delete, reorder, toggle, change a status, promote, enable or disable anything, or save settings.
  - Any check of a write flow first installs an XHR guard in the page that blocks every non-GET request, then asserts on the attempted request; the request never goes through. Drag and keyboard reorder checks use the guard as well.
  - SQL checks run read-only (`conn.set_session(readonly=True)`) and print aggregates or booleans only, never personal data.
- **Signed-in checks:** admin pages need an admin or owner. The owner's session from Plan 3's C3 and C4 may still be valid. If the automation browser has no session, the controller asks the owner to sign in; it never types a password.
- **Screen-reader-only text** uses the global `.visually-hidden` utility (`styles/global.css`); it is the only such mechanism.

## Verified facts

These facts come from three sources:
- vcs-ui 0.31.1's type definitions (`node_modules/@shehandon/vcs-ui/dist/types`), its `dist/index.js` and its `dist/style.css`;
- this repository's code at `00920ba`;
- the Plan 4 spikes (`frontend/src/__spike_A__` … `__spike_D__`, run with `npx vitest run` and type-checked with `npx tsc --noEmit`, then deleted).

Tasks that depend on a fact repeat it in a "Verified in spike" note.

| Area | Verified fact |
|---|---|
| vcs-ui `Sidebar` | `Sidebar` (`as?`, default `aside`; `groups?`; `renderLink?`; HTML attributes) with `Sidebar.Group` (`title?` rendered as a plain `<div>`, not a heading; HTML attributes pass to the group `<div>`, so `role="group"` + `aria-label` work) and `Sidebar.Item` (`href?`, `icon?`, `active?`, `disabled?`, `asChild?`). There is no footer prop and no badge field on `NavItem`, but `NavItem.label` is a `ReactNode`. Base `.sidebar` paints `background: var(--bg-subtle)`, `border-right: 1px solid var(--border)` and `width: var(--sidebar-width)` (220px). |
| `Sidebar.Item asChild` (spike A) | With `<Sidebar.Item asChild active><Link to="/admin/products">…</Link></Sidebar.Item>`, the rendered `<a href="/admin/products">` itself carries the item class, `data-active="true"` and `aria-current="page"`; inactive items get neither attribute. The `icon` prop is **ignored** with `asChild` (the child's own content is rendered), so the icon goes inside the `Link`. The slot joins the child's `className` as a string, so a `NavLink` with a `className` function breaks; use `Link` and compute `active`. `.item` is `display: flex; gap: var(--sp-2)`, so an icon, label and badge inside the link line up, and `.item:focus-visible` puts the focus ring on the link. |
| `Sidebar` `groups` + `renderLink` (spike A) | The item class and `data-active` go on a wrapping `<span>`, and `aria-current` goes on the rendered `<a>`, so the focus ring (`.item:focus-visible`) never shows on the link. Plan 4 uses `asChild` instead. |
| Badge accessible name (spike A) | vcs-ui `Badge` renders a `<span>`; an `aria-label` on it does **not** name it (a generic element), and a link containing `Enquiries` + `<Badge>3</Badge>` is named `Enquiries3`. With the badge `aria-hidden="true"` followed by `<span className="visually-hidden">, 3 new</span>`, the link is named `Enquiries, 3 new`. Task 3 uses that instead of P4-3's `aria-label`. |
| vcs-ui `AppShell` | Props `header?`, `sidebar?`, `footer?`, `mobileMenu?`, `collapseBelow?` (default `md`), `mobileOpen?`, `defaultMobileOpen?`, `onMobileOpenChange?`; no `className`. It renders a grid `<div>` (min-height `100vh`) with a header region (shown at every width), a sidebar region hidden below `collapseBelow`, **its own `<main>`**, and the mobile menu. The sidebar region is `position: sticky; top: var(--nav-height); max-height: calc(100vh - var(--nav-height)); overflow: auto`. vcs-ui's `--nav-height` is `52px`. `<main>` has `min-width: 0; overflow: auto`. |
| `<main>` and `position: sticky` (read from `dist/style.css`) | `overflow: auto` makes AppShell's `<main>` the scroll container of anything inside it. `<main>` never scrolls itself (its grid row grows with the page and the window scrolls), so a `position: sticky; bottom: 0` bar inside it would never stick. Task 3 sets `overflow-x: clip; overflow-y: visible` on it (`.root main`, specificity 0,1,1, beats `._main_…` at 0,1,0). `clip` keeps a wide grid from pushing the page sideways without creating a scroll container. |
| vcs-ui `Navbar.Toggle` + `MobileMenu` (spike A) | Inside `AppShell`, `Navbar.Toggle` (`aria-label="Open menu"`) calls the shell's `setMobileOpen(true)`, which calls `onMobileOpenChange(true)` when `mobileOpen` is controlled. The toggle is hidden from `collapseBelow` up through `--vcs-navbar-toggle-display`. `MobileMenu` (`open?`, `onClose?`, `title?`, `footer?`, `fullScreen?`, `items?` or `children`) falls back to the shell's open state and close handler, forwards its ref to its `Drawer`, and renders `role="dialog"` named by `title`, with `footer` inside the dialog. |
| Density (read from `dist/style.css` and `dist/index.js`) | `[data-density=compact]{--density:.8}` is unscoped, but every token that uses it is declared **on `:root` only**: `--sp-1`…`--sp-12` (`calc(<n>rem * var(--density))`) and `--control-h`, `--control-h-sm`, `--control-h-lg`. A custom property's `var()` is resolved where it is declared, and descendants inherit the resolved value, so `data-density="compact"` on a subtree changes `--density` there and nothing else. DataGrid's row height reads `--control-h` from `document.documentElement`. **So the attribute on the admin root has no effect; Task 3 leaves it out** (P4-3's fallback). Task 3's controller step confirms this in the browser. |
| `useDragSort` (`hooks/useDragSort.ts`) | `useDragSort<T extends { id: string }>(initial: T[], onReordered: (items: T[]) => void)` returns `{ items, sync, draggingId, overId, onDragStart(index), onDragOver(e, index), onDragEnd() }`. `initial` is read only on mount; `sync(next)` replaces the items and is stable (`useCallback`). `onDragOver` reorders `items` live while dragging. `onDragEnd` calls `onReordered(items)` **even after a drop in place**. `onReordered` is the callback from the latest render. |
| Drag events in jsdom (spike A) | `fireEvent.dragStart(li)`, `fireEvent.dragOver(otherLi)`, `fireEvent.dragEnd(li)` drive `useDragSort`: the order changes and `onReordered` receives the new items. |
| `components/ui/Button` (spike A) | Forwards its ref to the rendered `<button>`; `disabled` renders a disabled button (`toBeDisabled()`); `variant="secondary" shape="square" size="sm"` renders vcs-ui's outline square small button. |
| vcs-ui `Card` | Root `<div>` that passes HTML attributes (`role`, `aria-labelledby`); `padding` `none` / `sm` / `md` / `lg` (`lg` = `var(--sp-6)`); background `var(--glass-bg)`, which the gilded skin leaves at `var(--surface)` = Parchment. `href` renders a plain `<a>` (SPA reload — never used). |
| vcs-ui `useToast` | `useToast()` → `{ toast, dismiss }`; `toast({ title: string, description?: string, variant?: 'default' \| 'success' \| 'warning' \| 'danger' \| 'info' \| 'highlight' })`. Inside `ToastProvider` the title and description are findable with `findByText`. |
| vcs-ui `DataGrid` | `DataGrid<TRow extends Row>` with `Row = Record<string, unknown> & { id: string }`; `rows`, `columns` (`field`, `header?`, `renderCell?(value, row, field)`, `sortable?`, `width?`, `align?` …), `options` (`pagination?`, `pageSize?`, `pageSizeOptions?` default `[10, 25, 50, 100]`, `rowHeight?`, `onRowClick?(row)`, `rowActions?`, `emptyMessage?` …), `isLoading?`. Sort, filter and paging are **client-side only**; there is no server callback and no option to hide the toolbar search. `onRowClick` does not fire from row action buttons. Not a `<table>`, and (spike B) **no `grid` / `gridcell` roles**: rows are `role="row"` and are not keyboard-focusable or openable, so each list's main cell holds a real link or button (Tasks 5–7) and tests query rows by `row`. Search matches only a column's own raw field (columns with no `type` or `type: 'string'`); sorting needs `sortable: true`; pass `height="auto"` or jsdom renders only 22 of 25 rows. `PieChart` / `BarChart` need a `ResizeObserver` stub and an immediate `requestAnimationFrame` in jsdom (Task 4). Domain types need `type XRow = X & Record<string, unknown>` (see `ProductsPage.tsx`). |
| vcs-ui `Stat`, charts, `Drawer`, `Tabs`, `Select`, `Switch` | `Stat`: `{ label, value, trend?, invert?, size?, sublabel? }`, no `icon`. `PieChart` / `BarChart`: inline SVG with `role="img"` + `aria-label`, render in jsdom, no data-table fallback. `Drawer`: `role="dialog" aria-modal="true" aria-label={title}`, traps Tab, closes on Esc, never focuses its panel (use `useDrawerFocus`). `Tabs`: `items: { value, label, content }[]`, renders only the active panel. `Select`: `options`, `value`, `onChange`, `label`. `Switch`: `label?` plus input attributes. Full props: `.superpowers/sdd/2026-09-11-atelier-redesign-4-admin/vcs-ui-admin-facts.md`. |
| Client endpoints (`api/routers/admin_clients.py`) | `PUT /admin/clients/{id}/disable` and `/enable` (admin) return `RETURNING id, email, is_active`. `POST /admin/clients/{id}/promote` (**owner only**, `require_owner`) returns `RETURNING id, email, role`. `GET /admin/clients` returns `id, email, role, first_name, last_name, is_active, created_at` (no `phone`; `AdminUserSchema` defaults it to `''`) and always excludes owners. Today `api/admin.ts` parses the enable/disable/promote responses with the full `UserSchema`, which throws a `ZodError` after every successful write (B5, reproduced by Task 1's tests). |
| Admin list parameters and caps | `GET /admin/products`: `page`, `page_size` only (`le=100`). `GET /admin/enquiries`: `page`, `page_size` (`le=500`), `status`, `search`, `order_by` (`created_at`, `name`, `status`, `email`), `order_dir`. `GET /admin/clients`: `page`, `page_size` (`le=100`), `search`. `GET /admin/products/{id}` returns the normalised product without `category`. |
| Current consumers of `api/admin.ts` | `ClientsPage.tsx` uses the return value of `toggleClientActive` / `promoteToAdmin` as a whole `User` in its row map, so Task 1 must change those two lines too. `ProductFormPage.tsx` loads the product with `getApiClient().get('/admin/products/${id}')` + `ProductSchema.parse` (B12; Task 11 switches it). `ProductsPage.test.tsx` and `SettingsPage.test.tsx` mock `../../api/admin` with factories. |
| Auth and confirm | `useAuth()` (re-export of `useAuthContext`) gives `user`, `logout(): Promise<void>` (clears local state first and never rejects). `useConfirm()` returns `confirm(message, { title?, confirmLabel?, variant? }): Promise<boolean>`. `SiteHeader` logs out with `confirm('Log out of your account?', { title: 'Log Out', confirmLabel: 'Log Out' })`, then `logout()`. `RequireAdmin` redirects to `/` (replace) as soon as `user` is null. |
| `useDrawerFocus` / `useIsBelowMd` | `useDrawerFocus(open)` returns a `RefObject<HTMLDivElement>` for `Drawer` / `MobileMenu`: focus into the panel one frame after open, back to the previous element one frame after close. `useIsBelowMd()` (`hooks/useMediaQuery.ts`) is `false` in jsdom (`window.matchMedia` is undefined). |
| Theme (`styles/theme.css`, `styles/global.css`) | `:root[data-skin='gilded']` sets `--bg` Ivory, `--bg-subtle` / `--surface` Parchment, `--border` Sand, `--text` Espresso, `--text-muted` Stone, `--brand-night`, `--brand-taupe`, fonts and `--radius-base: 0px`. `[data-mode='dark']` inside it sets `--bg` Night, `--text` Cream, `--text-muted` Gold on Night, `--border` `#2a2622` and the champagne accent; it does not set `--bg-subtle`, so dark surfaces paint `var(--brand-night)` themselves. `global.css` resets margins and paddings but not `list-style`, and styles `h1`–`h6` with `--font-display` (admin titles override the family). `index.html` and `applyBrandTheme()` set `data-density="comfy"` on `<html>`. |
| jsdom / Node | `window.matchMedia` is undefined. `requestAnimationFrame` exists. Node's ICU writes the en-GB short month for September as `Sept`, so date tests avoid September. |
| TypeScript | `npm run build` = `tsc && vite build`; `tsconfig.json` includes `src`, so test files are type-checked. `strict`, `noUnusedLocals` and `noUnusedParameters` are on; `noUncheckedIndexedAccess` is off. Vitest `globals: true`. A `// @ts-expect-error` whose line compiles fails the build (`TS2578: Unused '@ts-expect-error' directive`), so Task 1 uses one to pin the trimmed `AdminProductFilters` type. |
| Test setup | `src/test-utils.ts` exports `settle()`. `src/test-fixtures.ts` exports `makeProduct`, `makeImage`, `makeProducts`. `SiteHeader.test.tsx` mocks `useAuth` with a hoisted mutable `auth` state and `useConfirm` with a hoisted `mockConfirm`; Task 3 copies that pattern. |
| Production (from the decisions file) | 15 products (`max_products` 15), 3 enquiries, a handful of clients. |
| Spec vs decisions | P4-2 says `AdminPageHeader`'s `h1` is Cormorant, but the binding spec says admin titles are sans (§1.2: "Admin page titles use Urbanist 600 (decision 5), not Cormorant"). Task 2 follows the spec. The props are unchanged. |

## Behaviour inventory (D3)

Paths are under `frontend/src/`. "**Owner-visible**" marks a change the shop owner will notice; everything else keeps working as it does today.

| Behaviour today | Where it lives now | Moved/kept by | Covered by |
|---|---|---|---|
| `/admin/*` inside `RequireAdmin` (non-staff → `/`); `/admin/settings` also inside `RequireOwner`; all admin routes inside the `AdminLayout` layout route | `App.tsx`, `components/guards/*` | Kept unchanged (no route changes in Plan 4) | `components/guards/guards.test.tsx` |
| Shell: `AppShell` with a Parchment sidebar of 8 flat links (Dashboard, Products, Categories, Collaborators, Colors & Sizes, Attributes, Enquiries, Clients) plus Settings for the owner; active item by path prefix; a "Shop" link to `/`; a mobile bar reading "Admin" with a menu toggle and a `MobileMenu` of the same links | `components/layout/AdminLayout.tsx` | Task 3: Espresso Night sidebar with the inverted logo (→ `/admin`); groups Dashboard / Catalogue / Customers / Brand / Settings (owner only); the same links in one definition for the sidebar and the mobile menu (now with `useDrawerFocus`, closed on navigation). **Owner-visible:** new order and grouping; the label `Colors & Sizes` becomes **`Colours & Sizes`** (route unchanged); "Shop" becomes `View shop`; **a `Log out` button is added** (B8), with the storefront's confirm; **a new-enquiry count badge** on Enquiries; the desktop "Admin" top bar is gone. | `components/layout/AdminLayout.test.tsx` (new) |
| Admin `data-density` | Inherited `comfy` from `<html>` | Task 3: unchanged. Spec §1.3 asks for `compact` on the admin root, but vcs-ui computes its spacing tokens on `:root` only, so a subtree attribute does nothing (Verified facts). Recorded for Plan 5. | Task 3 controller step |
| Dashboard: Stats Products (total, "N active / M max"), New Enquiries ("N total"), Clients (total, trend, "N new in 30 days"), Storage ("Quota (used: N/A)"); donut "Enquiries by status"; "Acceptance Rate" gauge; 14-day line chart; loading; `Failed to load dashboard. Please try again.` | `pages/admin/AdminDashboardPage.tsx` | Task 4: `Active products` `{active} / {max}`, `New enquiries`, `New clients (30 days)` with trend, `Storage quota` `{quota_mb} MB`; donut with text equivalent; 14-day **bar** chart with text equivalent; recent enquiries list with `View all`; `Skeleton` loading; same error copy. **Owner-visible:** **the Acceptance Rate gauge is removed** (not in spec §5); **storage "used" is removed** (B6, never returned); Stat labels and the chart type change; recent enquiries added. | `pages/admin/AdminDashboardPage.test.tsx` (new) |
| Products list: DataGrid Name / Price / Active / Featured icons; server paging 20 per page with external `Pagination`; `Add Product` button; row Edit / Delete; delete confirm `Delete this product? This cannot be undone.` (title `Delete Product`, `Delete`); toasts `Product deleted.` / `Failed to delete product. Please try again.`; `No products found.`; `Failed to load products. Please try again.` | `pages/admin/ProductsPage.tsx` | Task 5: every product via `fetchAllPages` (100 per request); columns Photo / Name / Category / Price / Status badges; built-in search, sort, pagination (25); row click → edit; same delete confirm, toasts and copy. **Owner-visible:** `Add Product` becomes `New product`; search and sort added; photo and category columns. | `pages/admin/ProductsPage.test.tsx` (existing test kept) |
| Product form: Name, Description, Price €, Categories (`Chips`), Colours (`ui/Chip`), Sizes, Model / Fit / Material / Accessory style, `ImageUploader` (queued uploads, delete, set primary), Active / Featured switches; `Edit Product` / `New Product`; `Failed to load product. Please try again.`, `Failed to save product. Please try again.`, `Product saved but some images failed to upload.`, `Product updated.` / `Product created.`; Cancel / Save; edit-load through `getApiClient()` directly | `pages/admin/ProductFormPage.tsx`, `components/ui/Chip.tsx`, `components/ui/ImageUploader.tsx` | Task 1 adds `getAdminProduct(id)` (B12). Task 11: four `FormSection`s (Details, Pricing & variants, Images, Visibility), colours through brand `ColorSwatches`, `StickyActionBar` Cancel / Save, edit-load via `getAdminProduct`; every message kept; `ui/Chip` deleted; `ImageUploader` restyled (square, 3:4), same behaviour. **Owner-visible:** titles become `New product` / `Edit product` with the description `Changes are saved when you press Save.`; sectioned layout; sticky save bar. | `api/admin.test.ts` (new), `pages/admin/ProductFormPage.test.tsx` (new) |
| Enquiries: server-paged, server-sorted (custom `SortHeader`s), debounced server search, status `Select`, DataGrid (Date, Customer, Item, Message, Status, Actions); row actions `Mark read` / `Accept` / `Reject`; reject `Modal` (`Reject enquiry`, reason); product fields merged back after an update (B13); `No enquiries found.`; `Failed to load enquiries. Please try again.`; `Failed to update enquiry. Please try again.`; toolbar search hidden with a `[class*="topBar"]` selector (B10) | `pages/admin/EnquiriesPage.tsx` | Task 6: every enquiry via `fetchAllPages` (500 per request); `Status` select filters on the client; built-in search, sort, paging; row click opens a `Drawer` with the full enquiry and `Mark read` / `Accept` / `Reject` (reject reveals `Reason` + `Confirm rejection`); B13 merge kept; same copy; `SortHeader`, `Pagination`, debounce, topBar CSS and the reject `Modal` deleted. **Owner-visible:** **enquiry actions move from the row into the drawer**; the grid's own search replaces the server search. | `pages/admin/EnquiriesPage.test.tsx` (new) |
| Clients: DataGrid Name / Email / Role / Active; server search on submit; server paging; row actions Disable / Enable / Promote to Admin (Promote shown to every admin, B7); promote confirm `Promote this client to admin? This grants full admin access.` (title `Promote to Admin`, `Promote`); toasts `Client disabled.` / `Client enabled.` / `Failed to update client status. Please try again.` / `Client promoted to admin.` / `Failed to promote client. Please try again.`; the success toasts never show, because the response parse throws (B5); `No clients found.`; `Failed to load clients. Please try again.` | `pages/admin/ClientsPage.tsx`, `api/admin.ts` | Task 1 fixes B5 (narrow schemas; `ClientsPage` merges the result into the row). Task 7: every client via `fetchAllPages` (100 per request), grid search replaces the server search, role and status badges, joined date, same actions, confirm and toasts. **Owner-visible:** the success toast and in-place row update now work; **Promote is hidden from non-owner admins** (B7). | `api/admin.test.ts` (new), `pages/admin/ClientsPage.test.tsx` (new) |
| Categories: add form (`Category name`, Add) with `Category created.` / `Failed to create category. Please try again.`; draggable table (Name, Navbar switch, Delete); delete confirm `Delete this category?` (title `Delete Category`); `Category deleted.` / `Failed to delete category. Please try again.`; `No categories found.`; `Failed to load categories. Please try again.`; reorder via `reorderCategories`, **errors swallowed** (B9); navbar toggle errors swallowed | `pages/admin/CategoriesPage.tsx`, `hooks/useDragSort.ts` | Task 2 adds `SortableList` (keyboard move buttons, announcements, revert + toast on a failed save). Task 8: `SortableList` with the name, `Show in navbar` switch and Delete; same toasts and confirm. **Owner-visible:** reorder failures now show `Couldn't save the new order.` and restore the order; move up / down buttons added. | `components/admin/SortableList.test.tsx` (new), `pages/admin/CategoriesPage.test.tsx` (new) |
| Collaborators: draggable table; `Dialog` add/edit form (Name, Instagram URL, type `Chips`, `Featured — show as hero card`, image `FileUpload`); `Add Collaborator` / `Edit Collaborator`; `Save Changes`; toasts `Collaborator added.` / `Collaborator updated.` / `Failed to save collaborator. Please try again.` / `Collaborator deleted.` / `Failed to delete collaborator. Please try again.` / `Failed to upload image. Please try again.`; confirm `Delete this collaborator?`; `No collaborators yet.`; `Failed to load collaborators. Please try again.` | `pages/admin/CollaboratorsAdminPage.tsx`, `components/ui/Dialog.tsx` | Task 9: `SortableList` (thumbnail, name, type badge, Featured, Edit / Delete); form moves to a `Drawer` with `Save`; same toasts and confirm; `ui/Dialog` deleted. **Owner-visible:** the form opens as a side drawer; titles `Add collaborator` / `Edit collaborator`. | `pages/admin/CollaboratorsAdminPage.test.tsx` (new) |
| Attributes: four stacked draggable sections (Model, Fit, Material, Accessory Style) each with an add form; `No {label lowercase} options yet.`; `Failed to add. Please try again.`; confirm `` `Delete this ${label lowercase}?` `` (title `` `Delete ${label}` ``); `Failed to load attributes.` | `pages/admin/AttributesPage.tsx` | Task 10: `Tabs` (`Models`, `Fits`, `Materials`, `Accessory styles`), each tab loaded on first view and cached, with an add form and `SortableList`; same API calls and confirm copy. **Owner-visible:** tabs instead of four stacked sections; empty copy `No {type label lowercase} yet.` | `pages/admin/AttributesPage.test.tsx` (new) |
| Colors & Sizes: `Colors & Sizes` heading; Colors section (name + native colour picker + Add, swatch list) and Sizes section, both draggable; `No colors added yet.` / `No sizes added yet.`; `Failed to add color.` / `Failed to add size.`; confirms `Delete this color?` (title `Delete Color`) / `Delete this size?` (title `Delete Size`); `Failed to load data.` | `pages/admin/ColorsAndSizesPage.tsx` | Task 10: `Colours & Sizes` header; two `FormSection`s side by side from `lg`, each with an add form and `SortableList` (colours show a swatch with a taupe boundary); confirms kept. **Owner-visible:** **the heading becomes `Colours & Sizes` and `No colors added yet.` becomes `No colours added yet.`** (British); side-by-side layout. | `pages/admin/ColorsAndSizesPage.test.tsx` (new) |
| Settings (owner only): `Site Settings`; a key / value table with a Save button per row (`updateSiteConfig` per key); inline `Setting saved successfully.`; inline `` `Failed to save setting "${key}". Please try again.` ``; `No settings found.`; `Failed to load settings. Please try again.` | `pages/admin/SettingsPage.tsx` | Task 12: `Site settings` header with `Store-wide limits and switches.`; one `FormSection` of labelled fields (switches for `true` / `false`); a `StickyActionBar` `Save changes` that **saves only the changed keys, one request per key in sequence**; toast `Settings saved.`; the per-key failure copy kept inline; load and empty copy kept. **Owner-visible:** **settings are saved in a batch** with one button instead of a Save per row; the success message becomes a toast. | `pages/admin/SettingsPage.test.tsx` (3 existing tests updated) |
| `AdminProductFilters` declares `category`, `search`, `is_active`, which nothing sends and the backend ignores (B11) | `api/admin.ts` | Task 1: trimmed to `{ page?, page_size? }` | `api/admin.test.ts` (a `@ts-expect-error` checked by `npm run build`) |

**Pre-existing issues this plan fixes on the way:** B5 client toasts (Task 1), B6 storage "used" (Task 4), B7 Promote for non-owners (Task 7), B8 no admin logout (Task 3), B9 swallowed reorder errors (Tasks 2, 8–10), B10 topBar selector (Task 6), B11 unused product filters (Task 1), B12 form bypassing the API module (Tasks 1, 11).

**Kept as is:** B13 (the enquiry update response has no product fields, so Task 6 keeps the merge), because Plan 4 is frontend only.

**Out of scope:** `data-density="compact"` for admin, which would need the spacing tokens re-declared for a subtree (theme layer, Plan 5); the known backend test failure.

## File Structure

All paths are under `frontend/src/` except `CLAUDE.md`. Each task's **Files** block is authoritative for its own rows.

| File | Status | Task | Responsibility |
|---|---|---|---|
| `api/schemas/admin.ts` | Modify | 1 | `ClientActiveResultSchema`, `ClientRoleResultSchema` (B5) |
| `types/index.ts` | Modify | 1 | `ClientActiveResult`, `ClientRoleResult` |
| `api/admin.ts` | Modify | 1 | Narrow client results (B5); `getAdminProduct(id)` (B12); `AdminProductFilters` = `{ page?, page_size? }` (B11) |
| `api/admin.test.ts` | Create | 1 | Contract tests for the client writes, `getAdminProduct`, `getAdminProducts` |
| `api/fetchAllPages.ts` (+ `fetchAllPages.test.ts`) | Create | 1 | Load every row of a paginated admin list |
| `pages/admin/ClientsPage.tsx` | Modify | 1, 7 | Task 1: merge the narrow results into the row. Task 7: rebuild |
| `components/admin/AdminPageHeader.tsx` (+ `.module.css`, test) | Create | 2 | The admin page header and its only `h1` |
| `components/admin/FormSection.tsx` (+ `.module.css`, test) | Create | 2 | Titled Parchment card region for form fields |
| `components/admin/StickyActionBar.tsx` (+ `.module.css`, test) | Create | 2 | Sticky Cancel / Save bar |
| `components/admin/SortableList.tsx` (+ `.module.css`, test) | Create | 2 | Drag and keyboard reorderable list with save, revert and announcements |
| `components/layout/AdminLayout.tsx`, `AdminLayout.module.css` | Rewrite | 3 | Admin shell (spec §5 "Shell") |
| `components/layout/AdminLayout.test.tsx` | Create | 3 | Shell tests |
| `pages/admin/AdminDashboardPage.tsx`, `.module.css` (+ new test) | Rewrite | 4 | Dashboard |
| `test-fixtures.ts` | Modify | 4 | Adds `makeEnquiry` (used by Tasks 4 and 6) |
| `pages/admin/ProductsPage.tsx`, `.module.css`, `ProductsPage.test.tsx` | Rewrite / Modify | 5 | Products list |
| `pages/admin/EnquiriesPage.tsx`, `.module.css` (+ new test) | Rewrite | 6 | Enquiries list |
| `pages/admin/EnquiryDetailDrawer.tsx`, `.module.css` | Create | 6 | The enquiry drawer: details and status actions |
| `pages/admin/ClientsPage.module.css` (+ new `ClientsPage.test.tsx`) | Rewrite / Create | 7 | Clients list |
| `utils/reorder.ts` (+ `reorder.test.ts`) | Create | 8 | `orderByIds`, `toSortOrders`: ids → the `{id, sort_order}` reorder payloads (used by Tasks 8–10) |
| `pages/admin/CategoriesPage.tsx`, `.module.css` (+ new test) | Rewrite | 8 | Categories on `SortableList` |
| `pages/admin/CollaboratorsAdminPage.tsx`, `.module.css` (+ new test) | Rewrite | 9 | Collaborators on `SortableList` + drawer form |
| `components/ui/Dialog.tsx` | Delete | 9 | Replaced by the collaborator `Drawer` |
| `pages/admin/AttributesPage.tsx`, `.module.css` (+ new test) | Rewrite | 10 | Attributes in tabs |
| `pages/admin/ColorsAndSizesPage.tsx`, `.module.css` (+ new test) | Rewrite | 10 | Colours & Sizes, two lists |
| `pages/admin/ProductFormPage.tsx`, `.module.css` (+ new test) | Rewrite | 11 | Sectioned product form |
| `components/ui/Chip.tsx`, `components/ui/Chip.module.css` | Delete | 11 | Replaced by `ColorSwatches` |
| `components/ui/ImageUploader.tsx`, `ImageUploader.module.css` | Modify | 11 | Restyle only (tokens, square, 3:4) |
| `pages/admin/SettingsPage.tsx`, `.module.css`, `SettingsPage.test.tsx` | Rewrite / Modify | 12 | Settings with a batch save |
| `CLAUDE.md` | Modify | 1–12 | Kept in sync per task |

`hooks/useDragSort.ts` is not modified: `SortableList` adapts to its API, and after Tasks 8–10 it is its only consumer.

---

### Task 1: API layer — narrow client results (B5), `getAdminProduct` (B12), product filters (B11), `fetchAllPages`

Four small API changes that later tasks rely on:
- **B5.** `toggleClientActive` and `promoteToAdmin` parse their responses with the full `UserSchema`, but the endpoints return only `id, email, is_active` (enable / disable) and `id, email, role` (promote). Zod throws after every successful write, so `ClientsPage` shows the failure toast. Each call gets a narrow schema that matches its `RETURNING` clause exactly. They return `ClientActiveResult` and `ClientRoleResult`, which the page merges into its row: `{ ...row, is_active }` and `{ ...row, role }`. Task 1 changes those two lines in today's `ClientsPage` so the build stays green; Task 7 rebuilds the page with the same merge.
- **B12.** `getAdminProduct(id)` loads one product (`GET /admin/products/{id}`, `ProductSchema`). Task 11 switches the product form to it.
- **B11.** `AdminProductFilters` becomes `{ page?, page_size? }`, the only parameters `GET /admin/products` reads. A `@ts-expect-error` in the test pins it: `npm run build` fails if the type accepts `search` again.
- **P4-1.** `fetchAllPages(fetchPage, pageSize)` requests page 1, 2, … and stops when the rows collected reach `total` or a page comes back empty. It throws `Error('fetchAllPages: more than 50 pages')` instead of requesting a 51st page. Tasks 5–7 use it with page sizes 100 (products), 500 (enquiries) and 100 (clients).

**Verified (spike A, against today's code):** the three client tests fail with a `ZodError` naming the missing `role` / `first_name` / `last_name` / `created_at` (or `is_active`) fields, and `getAdminProduct is not a function`. The `getAdminProducts` test passes at runtime; the build catches B11.

**Files:**
- Modify: `frontend/src/api/schemas/admin.ts`, `frontend/src/types/index.ts`, `frontend/src/api/admin.ts`, `frontend/src/pages/admin/ClientsPage.tsx`
- Create: `frontend/src/api/fetchAllPages.ts`, `frontend/src/api/fetchAllPages.test.ts`, `frontend/src/api/admin.test.ts`
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes: `getApiClient()` (`api/client.ts`); `ProductSchema`, `PaginatedProductsSchema` (`api/schemas/products.ts`); `RoleSchema` (`api/schemas/auth.ts`); `PaginatedResponse<T>`, `Product`, `Role` (`types/index.ts`); `makeProduct`, `makeImage` (`test-fixtures.ts`).
- Produces (exact; Tasks 5, 7 and 11 use these):
  - `export async function fetchAllPages<T>(fetchPage: (page: number, pageSize: number) => Promise<PaginatedResponse<T>>, pageSize: number): Promise<T[]>` in `api/fetchAllPages.ts`.
  - `export interface ClientActiveResult { readonly id: string; readonly email: string; readonly is_active: boolean }` and `export interface ClientRoleResult { readonly id: string; readonly email: string; readonly role: Role }` in `types/index.ts`.
  - `toggleClientActive(id: string, is_active: boolean): Promise<ClientActiveResult>`: `is_active` is the **new** state (`true` → `PUT …/enable`, `false` → `PUT …/disable`).
  - `promoteToAdmin(id: string): Promise<ClientRoleResult>` (`role` is `'admin'` after a successful promote).
  - `getAdminProduct(id: string): Promise<Product>`.
  - `getAdminProducts(params?: { page?: number; page_size?: number }): Promise<PaginatedResponse<Product>>`.
  - `ClientActiveResultSchema`, `ClientRoleResultSchema` in `api/schemas/admin.ts` (also re-exported by `api/schemas/index.ts`).
  - Unchanged: `getDashboard`, `getClients(params?: { page?; page_size?; search? })`, `createProduct`, `updateProduct`, `deleteProduct`, `getSiteConfig`, `updateSiteConfig`, `getImageConfig`, `uploadProductImage`, `deleteProductImage`, `setPrimaryImage`.

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/api/admin.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { makeImage, makeProduct } from '../test-fixtures'
import { getAdminProduct, getAdminProducts, promoteToAdmin, toggleClientActive } from './admin'

const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), post: vi.fn() }))
vi.mock('./client', () => ({ getApiClient: () => api }))

const CLIENT_ID = '00000000-0000-0000-0000-0000000000b1'

beforeEach(() => {
  api.get.mockReset()
  api.put.mockReset()
  api.post.mockReset()
})

describe('admin API', () => {
  it('disables a client and returns the fields the endpoint sends back', async () => {
    // api/routers/admin_clients.py: RETURNING id, email, is_active
    api.put.mockResolvedValue({ data: { id: CLIENT_ID, email: 'ada@example.com', is_active: false } })
    await expect(toggleClientActive(CLIENT_ID, false)).resolves.toEqual({
      id: CLIENT_ID,
      email: 'ada@example.com',
      is_active: false,
    })
    expect(api.put).toHaveBeenCalledWith(`/admin/clients/${CLIENT_ID}/disable`)
  })

  it('enables a client', async () => {
    api.put.mockResolvedValue({ data: { id: CLIENT_ID, email: 'ada@example.com', is_active: true } })
    await expect(toggleClientActive(CLIENT_ID, true)).resolves.toEqual({
      id: CLIENT_ID,
      email: 'ada@example.com',
      is_active: true,
    })
    expect(api.put).toHaveBeenCalledWith(`/admin/clients/${CLIENT_ID}/enable`)
  })

  it('promotes a client and returns the new role', async () => {
    // api/routers/admin_clients.py: RETURNING id, email, role
    api.post.mockResolvedValue({ data: { id: CLIENT_ID, email: 'ada@example.com', role: 'admin' } })
    await expect(promoteToAdmin(CLIENT_ID)).resolves.toEqual({ id: CLIENT_ID, email: 'ada@example.com', role: 'admin' })
    expect(api.post).toHaveBeenCalledWith(`/admin/clients/${CLIENT_ID}/promote`)
  })

  it('loads one product for the admin form', async () => {
    const product = makeProduct({ id: 'p7', name: 'Silk Blouse', images: [makeImage({ product_id: 'p7', is_primary: true })] })
    api.get.mockResolvedValue({ data: product })
    const result = await getAdminProduct('p7')
    expect(api.get).toHaveBeenCalledWith('/admin/products/p7')
    expect(result.name).toBe('Silk Blouse')
    expect(result.images).toHaveLength(1)
  })

  it('lists products with only the page parameters the backend reads', async () => {
    api.get.mockResolvedValue({ data: { items: [], total: 0, page: 2, page_size: 100 } })
    await getAdminProducts({ page: 2, page_size: 100 })
    expect(api.get).toHaveBeenCalledWith('/admin/products', { params: { page: 2, page_size: 100 } })
    // @ts-expect-error: GET /admin/products ignores every other filter (B11), so the type has none.
    await getAdminProducts({ page: 1, search: 'silk' })
  })
})
```

Create `frontend/src/api/fetchAllPages.test.ts`:

```ts
import { describe, expect, it, vi } from 'vitest'
import type { PaginatedResponse } from '../types'
import { fetchAllPages } from './fetchAllPages'

/** A fake paginated endpoint over `rows`, reporting `total` (defaults to the real row count). */
function endpoint(rows: readonly string[], total = rows.length) {
  return vi.fn(async (page: number, pageSize: number): Promise<PaginatedResponse<string>> => ({
    items: rows.slice((page - 1) * pageSize, page * pageSize),
    total,
    page,
    page_size: pageSize,
  }))
}

describe('fetchAllPages', () => {
  it('requests page after page and returns every row in order', async () => {
    const fetchPage = endpoint(['a', 'b', 'c', 'd', 'e'])
    await expect(fetchAllPages(fetchPage, 2)).resolves.toEqual(['a', 'b', 'c', 'd', 'e'])
    expect(fetchPage.mock.calls).toEqual([[1, 2], [2, 2], [3, 2]])
  })

  it('stops as soon as the rows collected reach the total', async () => {
    const fetchPage = endpoint(['a', 'b', 'c', 'd'])
    await expect(fetchAllPages(fetchPage, 2)).resolves.toEqual(['a', 'b', 'c', 'd'])
    expect(fetchPage).toHaveBeenCalledTimes(2)
  })

  it('stops at an empty page even when the total promises more', async () => {
    const fetchPage = endpoint(['a', 'b'], 10)
    await expect(fetchAllPages(fetchPage, 2)).resolves.toEqual(['a', 'b'])
    expect(fetchPage.mock.calls).toEqual([[1, 2], [2, 2]])

    const empty = endpoint([])
    await expect(fetchAllPages(empty, 100)).resolves.toEqual([])
    expect(empty).toHaveBeenCalledTimes(1)
  })

  it('throws instead of requesting a 51st page', async () => {
    const fetchPage = endpoint(Array.from({ length: 60 }, (_, i) => `row ${i}`))
    await expect(fetchAllPages(fetchPage, 1)).rejects.toThrow('fetchAllPages: more than 50 pages')
    expect(fetchPage).toHaveBeenCalledTimes(50)
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/api/admin.test.ts src/api/fetchAllPages.test.ts`
Expected: FAIL.
- `admin.test.ts`: `4 failed | 1 passed`. The three client tests fail with `promise rejected "ZodError: [`, because the full `UserSchema` requires fields the endpoints don't send. `loads one product…` fails with `TypeError: getAdminProduct is not a function`.
- `fetchAllPages.test.ts` fails to load: `Failed to resolve import "./fetchAllPages"`.

- [ ] **Step 3: Add the narrow schemas and result types**

In `frontend/src/api/schemas/admin.ts`, replace the first line:

```ts
import { z } from 'zod'
```

with:

```ts
import { z } from 'zod'
import { RoleSchema } from './auth'
```

and insert, directly above `export const PaginatedAdminUsersSchema = z.object({`:

```ts
/** `PUT /admin/clients/{id}/enable|disable` returns only `id, email, is_active` (api/routers/admin_clients.py). */
export const ClientActiveResultSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  is_active: z.boolean(),
})

/** `POST /admin/clients/{id}/promote` returns only `id, email, role`. */
export const ClientRoleResultSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  role: RoleSchema,
})

```

In `frontend/src/types/index.ts`, insert directly above `export interface Address {`:

```ts
/** A client's active flag after `PUT /admin/clients/{id}/enable` or `/disable`. */
export interface ClientActiveResult {
  readonly id: string
  readonly email: string
  readonly is_active: boolean
}

/** A client's role after `POST /admin/clients/{id}/promote`. */
export interface ClientRoleResult {
  readonly id: string
  readonly email: string
  readonly role: Role
}

```

- [ ] **Step 4: Update `api/admin.ts`**

In `frontend/src/api/admin.ts`, replace:

```ts
import {
  AdminDashboardSchema,
  PaginatedAdminUsersSchema,
  SiteConfigSchema,
} from './schemas/admin'
import { ProductSchema, PaginatedProductsSchema } from './schemas/products'
import { UserSchema } from './schemas/auth'
import type { PaginatedResponse, Product, SiteConfig, User } from '../types'

interface AdminProductFilters { page?: number; page_size?: number; category?: string; search?: string; is_active?: boolean }
```

with:

```ts
import {
  AdminDashboardSchema,
  ClientActiveResultSchema,
  ClientRoleResultSchema,
  PaginatedAdminUsersSchema,
  SiteConfigSchema,
} from './schemas/admin'
import { ProductSchema, PaginatedProductsSchema } from './schemas/products'
import type { ClientActiveResult, ClientRoleResult, PaginatedResponse, Product, SiteConfig, User } from '../types'

/** `GET /admin/products` accepts only these two parameters. */
interface AdminProductFilters { page?: number; page_size?: number }
```

Replace:

```ts
  return PaginatedProductsSchema.parse(res.data)
}
```

with:

```ts
  return PaginatedProductsSchema.parse(res.data)
}

export async function getAdminProduct(id: string): Promise<Product> {
  const res = await getApiClient().get(`/admin/products/${id}`)
  return ProductSchema.parse(res.data)
}
```

Replace:

```ts
export async function toggleClientActive(id: string, is_active: boolean): Promise<User> {
  const endpoint = is_active ? `/admin/clients/${id}/enable` : `/admin/clients/${id}/disable`
  const res = await getApiClient().put(endpoint)
  return UserSchema.parse(res.data)
}

export async function promoteToAdmin(id: string): Promise<User> {
  const res = await getApiClient().post(`/admin/clients/${id}/promote`)
  return UserSchema.parse(res.data)
}
```

with:

```ts
export async function toggleClientActive(id: string, is_active: boolean): Promise<ClientActiveResult> {
  const endpoint = is_active ? `/admin/clients/${id}/enable` : `/admin/clients/${id}/disable`
  const res = await getApiClient().put(endpoint)
  return ClientActiveResultSchema.parse(res.data)
}

export async function promoteToAdmin(id: string): Promise<ClientRoleResult> {
  const res = await getApiClient().post(`/admin/clients/${id}/promote`)
  return ClientRoleResultSchema.parse(res.data)
}
```

- [ ] **Step 5: Create `fetchAllPages`**

Create `frontend/src/api/fetchAllPages.ts`:

```ts
import type { PaginatedResponse } from '../types'

const MAX_PAGES = 50

/**
 * Loads every row of a paginated admin list: page 1, 2, … until the rows
 * collected reach `total` or a page comes back empty. Admin lists then let
 * DataGrid search, sort and page on the client. Throws rather than silently
 * truncating when a list would need more than 50 pages.
 */
export async function fetchAllPages<T>(
  fetchPage: (page: number, pageSize: number) => Promise<PaginatedResponse<T>>,
  pageSize: number,
): Promise<T[]> {
  const rows: T[] = []
  for (let page = 1; ; page += 1) {
    if (page > MAX_PAGES) throw new Error(`fetchAllPages: more than ${MAX_PAGES} pages`)
    const { items, total } = await fetchPage(page, pageSize)
    rows.push(...items)
    if (items.length === 0 || rows.length >= total) return rows
  }
}
```

- [ ] **Step 6: Merge the narrow results in `ClientsPage`**

In `frontend/src/pages/admin/ClientsPage.tsx`, replace:

```tsx
      const updated = await toggleClientActive(user.id, !user.is_active)
      setData((prev) => {
        if (!prev) return prev
        return { ...prev, items: prev.items.map((u) => (u.id === user.id ? updated : u)) }
      })
```

with:

```tsx
      const { is_active } = await toggleClientActive(user.id, !user.is_active)
      setData((prev) => {
        if (!prev) return prev
        return { ...prev, items: prev.items.map((u) => (u.id === user.id ? { ...u, is_active } : u)) }
      })
```

and replace:

```tsx
      const updated = await promoteToAdmin(user.id)
      setData((prev) => {
        if (!prev) return prev
        return { ...prev, items: prev.items.map((u) => (u.id === user.id ? updated : u)) }
      })
```

with:

```tsx
      const { role } = await promoteToAdmin(user.id)
      setData((prev) => {
        if (!prev) return prev
        return { ...prev, items: prev.items.map((u) => (u.id === user.id ? { ...u, role } : u)) }
      })
```

- [ ] **Step 7: Run the tests to verify they pass**

Run: `npx vitest run src/api/admin.test.ts src/api/fetchAllPages.test.ts`
Expected: PASS — 9 tests (5 + 4), no stderr output.

- [ ] **Step 8: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  285 passed (285)`, `Test Files  57 passed (57)`; build succeeds. (This task: +9 tests, +2 test files.)

New tests:
- `api/admin.test.ts`: `disables a client and returns the fields the endpoint sends back`, `enables a client`, `promotes a client and returns the new role`, `loads one product for the admin form`, `lists products with only the page parameters the backend reads`.
- `api/fetchAllPages.test.ts`: `requests page after page and returns every row in order`, `stops as soon as the rows collected reach the total`, `stops at an empty page even when the total promises more`, `throws instead of requesting a 51st page`.

Removed tests: none.

- [ ] **Step 9: Update `CLAUDE.md`**

In "Frontend patterns", replace:

```
- Every API module (`products.ts`, `auth.ts`, etc.) parses responses with Zod schemas from `api/schemas/`. Schemas use `.default()` and `.passthrough()` to tolerate partial responses from list endpoints
```

with:

```
- Every API module (`products.ts`, `auth.ts`, etc.) parses responses with Zod schemas from `api/schemas/`. Schemas use `.default()` and `.passthrough()` to tolerate partial responses from list endpoints. A write endpoint that returns only some columns gets its own narrow schema, never the full entity schema: `toggleClientActive` parses `ClientActiveResultSchema` (`id, email, is_active`) and `promoteToAdmin` parses `ClientRoleResultSchema` (`id, email, role`), and `ClientsPage` merges the result into its row. `getAdminProduct(id)` loads one product for the admin form. `api/fetchAllPages.ts` loads every row of a paginated admin list (`fetchAllPages(fetchPage, pageSize)`: pages 1, 2, … until `total` or an empty page; it throws rather than request a 51st page), for list pages that search, sort and page on the client.
```

- [ ] **Step 10: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/api/schemas/admin.ts frontend/src/types/index.ts frontend/src/api/admin.ts \
  frontend/src/api/admin.test.ts frontend/src/api/fetchAllPages.ts frontend/src/api/fetchAllPages.test.ts \
  frontend/src/pages/admin/ClientsPage.tsx CLAUDE.md
git commit -F- <<'EOF'
fix: narrow admin client response schemas; add getAdminProduct and fetchAllPages

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 2: Admin building blocks — `AdminPageHeader`, `FormSection`, `StickyActionBar`, `SortableList` (P4-2)

Four components in a new `components/admin/` directory. Tasks 4–12 compose every admin page from them.
- **`AdminPageHeader`** renders `<header>` → the page's only `h1`, an optional description, and an actions slot: stacked below md, on the right from md.
  - The title is Urbanist 600 at `2rem`, `2.5rem` from md (spec §1.2 h1 size). P4-2 said Cormorant; the binding spec says admin titles are sans (see Verified facts).
- **`FormSection`** is a vcs-ui `Card` (`padding="lg"`, Parchment) with `role="region"` named by its `h2` title (`aria-labelledby`), an optional description and the fields.
  - Tests can find a section with `getByRole('region', { name: 'Details' })`.
- **`StickyActionBar`** is a right-aligned bar with `position: sticky; bottom: 0`, a top border and the Ivory `--bg` background.
  - P4-2 asks that nothing be hidden and suggests bottom padding on the page. That padding isn't needed: a sticky element keeps its own space in the page flow, so at the end of the page the bar sits below the last field and covers nothing.
  - Sticky needs a non-scrolling `<main>`. vcs-ui's `AppShell` gives `<main>` `overflow: auto`, so Task 3 sets it to `visible`. Until Task 3 lands, the bar has no consumer.
- **`SortableList`** adapts to `useDragSort`'s real API (Verified facts):
  - It renders the hook's `items`. Drags go through the hook's handlers. The keyboard buttons build the new order and `sync` it.
  - After any move, `commit(next, movedId)` checks whether the order changed. That skips `useDragSort`'s `onReordered` call after a drop in place. It then announces the move and calls `onReorder(ids)`.
  - Two refs track the order: `shownRef` (the order on screen) and `savedRef` (the parent's `items` or the last successful save).
  - A rejected save restores `savedRef` and shows the P4-2 toast, but only while its order is still the one on screen. If a later move is already on its way, that move carries the full order and its own result decides.
  - An effect keyed on `items` re-syncs both refs and the hook. So a page must pass its own state array (not a new array each render), and should put that state into the new order once `onReorder` resolves.
  - After a keyboard move, focus stays on the moved item's pressed button, or on its other button when the pressed one became disabled at the top or bottom.
  - The live region is a `role="status"` `p` with `.visually-hidden`.

**Verified in spike A:** the 13 tests below pass against this code with no stderr, and `npx tsc --noEmit` reports nothing for these files. `fireEvent.dragStart` / `dragOver` / `dragEnd` drive `useDragSort` in jsdom. The `Button` wrapper forwards its ref to the `<button>`.

**Files:**
- Create: `frontend/src/components/admin/AdminPageHeader.tsx`, `AdminPageHeader.module.css`, `AdminPageHeader.test.tsx`
- Create: `frontend/src/components/admin/FormSection.tsx`, `FormSection.module.css`, `FormSection.test.tsx`
- Create: `frontend/src/components/admin/StickyActionBar.tsx`, `StickyActionBar.module.css`, `StickyActionBar.test.tsx`
- Create: `frontend/src/components/admin/SortableList.tsx`, `SortableList.module.css`, `SortableList.test.tsx`
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes: `useDragSort<T extends { id: string }>(initial: T[], onReordered: (items: T[]) => void)` → `{ items, sync, draggingId, onDragStart(index), onDragOver(e, index), onDragEnd() }` (`hooks/useDragSort.ts`, unchanged); `Button` (`components/ui/Button`, `variant="secondary" shape="square" size="sm"`); vcs-ui `Card`, `useToast`; lucide `GripVertical`, `ChevronUp`, `ChevronDown`; `settle()` (`test-utils.ts`).
- Produces (exact, as P4-2; every later task imports these from `components/admin/`):
  - `export function AdminPageHeader(props: AdminPageHeaderProps)` with `export interface AdminPageHeaderProps { readonly title: string; readonly description?: string; readonly actions?: ReactNode }`.
  - `export function FormSection(props: FormSectionProps)` with `export interface FormSectionProps { readonly title: string; readonly description?: string; readonly children: ReactNode }`. Renders `role="region"` named by the `h2` title.
  - `export function StickyActionBar(props: StickyActionBarProps)` with `export interface StickyActionBarProps { readonly children: ReactNode }`.
  - `export function SortableList<T extends { id: string }>(props: SortableListProps<T>)` with `export interface SortableListProps<T extends { id: string }> { readonly label: string; readonly items: readonly T[]; readonly itemName: (item: T) => string; readonly renderItem: (item: T) => ReactNode; readonly onReorder: (orderedIds: string[]) => Promise<void>; readonly emptyMessage: string }`.
  - `SortableList` DOM contract for page tests: `getByRole('list', { name: label })` with one `listitem` per item; buttons `Move {name} up` / `Move {name} down`; `getByRole('status')` holds `{name} moved to position {n} of {total}.`; empty → `getByText(emptyMessage)` and no list. A page's `onReorder` must reject when the save fails (don't catch the error), or the list can't restore the order. Toast on failure: title `Couldn't save the new order.`, description `Please try again.`. Components rendering it need `ToastProvider`.

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/components/admin/AdminPageHeader.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AdminPageHeader } from './AdminPageHeader'

describe('AdminPageHeader', () => {
  it('renders the title as the only h1, with the description and actions', () => {
    render(
      <AdminPageHeader
        title="Site settings"
        description="Store-wide limits and switches."
        actions={<button type="button">New product</button>}
      />,
    )
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'Site settings' })).toBeInTheDocument()
    expect(screen.getByText('Store-wide limits and switches.')).toBeInTheDocument()
    expect(screen.getByRole('banner')).toContainElement(screen.getByRole('button', { name: 'New product' }))
  })

  it('renders only the title when there is no description or action', () => {
    render(<AdminPageHeader title="Clients" />)
    const header = screen.getByRole('banner')
    expect(header.textContent).toBe('Clients')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
```

Create `frontend/src/components/admin/FormSection.test.tsx`:

```tsx
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FormSection } from './FormSection'

describe('FormSection', () => {
  it('renders a region named by its h2 title, holding its fields', () => {
    render(
      <FormSection title="Details">
        <label>
          Name
          <input />
        </label>
      </FormSection>,
    )
    const region = screen.getByRole('region', { name: 'Details' })
    expect(within(region).getByRole('heading', { level: 2, name: 'Details' })).toBeInTheDocument()
    expect(within(region).getByRole('textbox', { name: 'Name' })).toBeInTheDocument()
  })

  it('shows the description under the title', () => {
    render(
      <FormSection title="Visibility" description="Only active products show in the shop.">
        <p>Fields</p>
      </FormSection>,
    )
    expect(
      within(screen.getByRole('region', { name: 'Visibility' })).getByText('Only active products show in the shop.'),
    ).toBeInTheDocument()
  })
})
```

Create `frontend/src/components/admin/StickyActionBar.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StickyActionBar } from './StickyActionBar'

describe('StickyActionBar', () => {
  it('renders its actions in order', () => {
    render(
      <StickyActionBar>
        <button type="button">Cancel</button>
        <button type="submit">Save</button>
      </StickyActionBar>,
    )
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['Cancel', 'Save'])
  })
})
```

Create `frontend/src/components/admin/SortableList.test.tsx`:

```tsx
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ToastProvider } from '@shehandon/vcs-ui'
import { describe, expect, it, vi } from 'vitest'
import { settle } from '../../test-utils'
import { SortableList } from './SortableList'

interface Colour {
  readonly id: string
  readonly name: string
}

const COLOURS: readonly Colour[] = [
  { id: 'c1', name: 'Ivory' },
  { id: 'c2', name: 'Sand' },
  { id: 'c3', name: 'Espresso' },
]

function renderList(items: readonly Colour[], onReorder: (ids: string[]) => Promise<void> = vi.fn().mockResolvedValue(undefined)) {
  const view = (next: readonly Colour[]) => (
    <ToastProvider>
      <SortableList
        label="Colours"
        items={next}
        itemName={(colour) => colour.name}
        renderItem={(colour) => <span>{colour.name}</span>}
        onReorder={onReorder}
        emptyMessage="No colours added yet."
      />
    </ToastProvider>
  )
  const result = render(view(items))
  return { ...result, rerenderWith: (next: readonly Colour[]) => result.rerender(view(next)) }
}

/** The item names in the order the list shows them. */
function shownOrder(): string[] {
  return within(screen.getByRole('list', { name: 'Colours' }))
    .getAllByRole('listitem')
    .map((item) => item.textContent ?? '')
}

describe('SortableList', () => {
  it('renders the items in order, with Up disabled on the first and Down disabled on the last', () => {
    renderList(COLOURS)
    expect(shownOrder()).toEqual(['Ivory', 'Sand', 'Espresso'])
    expect(screen.getByRole('button', { name: 'Move Ivory up' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Move Ivory down' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Move Sand up' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Move Espresso down' })).toBeDisabled()
  })

  it('moves an item down and saves the new order', async () => {
    const onReorder = vi.fn().mockResolvedValue(undefined)
    renderList(COLOURS, onReorder)
    await userEvent.click(screen.getByRole('button', { name: 'Move Ivory down' }))
    expect(shownOrder()).toEqual(['Sand', 'Ivory', 'Espresso'])
    expect(onReorder).toHaveBeenCalledWith(['c2', 'c1', 'c3'])
    await settle()
  })

  it('moves an item up and announces its new position', async () => {
    const onReorder = vi.fn().mockResolvedValue(undefined)
    renderList(COLOURS, onReorder)
    await userEvent.click(screen.getByRole('button', { name: 'Move Espresso up' }))
    expect(shownOrder()).toEqual(['Ivory', 'Espresso', 'Sand'])
    expect(onReorder).toHaveBeenCalledWith(['c1', 'c3', 'c2'])
    expect(screen.getByRole('status')).toHaveTextContent('Espresso moved to position 2 of 3.')
    await settle()
  })

  it("keeps focus on the moved item's controls", async () => {
    renderList(COLOURS)
    await userEvent.click(screen.getByRole('button', { name: 'Move Espresso up' }))
    expect(screen.getByRole('button', { name: 'Move Espresso up' })).toHaveFocus()
    // Now first: its Up is disabled, so focus moves to its Down.
    await userEvent.click(screen.getByRole('button', { name: 'Move Espresso up' }))
    expect(screen.getByRole('button', { name: 'Move Espresso down' })).toHaveFocus()
    await settle()
  })

  it('restores the previous order and shows a toast when the new order cannot be saved', async () => {
    const onReorder = vi.fn().mockRejectedValue(new Error('Network error'))
    renderList(COLOURS, onReorder)
    await userEvent.click(screen.getByRole('button', { name: 'Move Ivory down' }))
    expect(await screen.findByText("Couldn't save the new order.")).toBeInTheDocument()
    expect(screen.getByText('Please try again.')).toBeInTheDocument()
    expect(shownOrder()).toEqual(['Ivory', 'Sand', 'Espresso'])
  })

  it('saves the order after a drag and drop, and not after a drop in place', async () => {
    const onReorder = vi.fn().mockResolvedValue(undefined)
    renderList(COLOURS, onReorder)
    const items = () => within(screen.getByRole('list', { name: 'Colours' })).getAllByRole('listitem')

    fireEvent.dragStart(items()[1])
    fireEvent.dragOver(items()[1])
    fireEvent.dragEnd(items()[1])
    expect(onReorder).not.toHaveBeenCalled()

    fireEvent.dragStart(items()[0])
    fireEvent.dragOver(items()[2])
    fireEvent.dragEnd(screen.getByText('Ivory'))
    expect(shownOrder()).toEqual(['Sand', 'Espresso', 'Ivory'])
    expect(onReorder).toHaveBeenCalledWith(['c2', 'c3', 'c1'])
    expect(screen.getByRole('status')).toHaveTextContent('Ivory moved to position 3 of 3.')
    await settle()
  })

  it('shows the new items when the items prop changes', async () => {
    const { rerenderWith } = renderList(COLOURS)
    rerenderWith([...COLOURS, { id: 'c4', name: 'Stone' }])
    await waitFor(() => expect(shownOrder()).toEqual(['Ivory', 'Sand', 'Espresso', 'Stone']))
    expect(screen.getByRole('button', { name: 'Move Espresso down' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Move Stone down' })).toBeDisabled()
  })

  it('shows the empty message when there are no items', () => {
    renderList([])
    expect(screen.getByText('No colours added yet.')).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/components/admin`
Expected: FAIL. All four files fail to load, with `Failed to resolve import "./AdminPageHeader"` (and likewise `./FormSection`, `./StickyActionBar`, `./SortableList`).

- [ ] **Step 3: Create `AdminPageHeader`**

Create `frontend/src/components/admin/AdminPageHeader.tsx`:

```tsx
import type { ReactNode } from 'react'
import styles from './AdminPageHeader.module.css'

export interface AdminPageHeaderProps {
  readonly title: string
  readonly description?: string
  /** Page-level actions (e.g. "New product"), right-aligned from md, stacked below the title before that. */
  readonly actions?: ReactNode
}

/** The one header (and only h1) of every admin page. */
export function AdminPageHeader({ title, description, actions }: AdminPageHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.text}>
        <h1 className={styles.title}>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  )
}
```

Create `frontend/src/components/admin/AdminPageHeader.module.css`:

```css
/* Admin titles are sans (spec §1.2 and decision 5: Urbanist 600, not Cormorant). */
.header {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
  margin-bottom: var(--sp-6);
  padding-bottom: var(--sp-6);
  border-bottom: 1px solid var(--border);
}

.text {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  min-width: 0;
}

.title {
  font-family: var(--font-sans);
  font-size: 2rem;
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: 0;
  color: var(--text);
}

.description {
  max-width: 40rem;
  font-size: 0.875rem;
  line-height: 1.65;
  color: var(--text-muted);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-3);
}

@media (min-width: 768px) {
  .header {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
  }

  .title {
    font-size: 2.5rem;
  }

  .actions {
    flex-shrink: 0;
  }
}
```

- [ ] **Step 4: Create `FormSection`**

Create `frontend/src/components/admin/FormSection.tsx`:

```tsx
import { useId } from 'react'
import type { ReactNode } from 'react'
import { Card } from '@shehandon/vcs-ui'
import styles from './FormSection.module.css'

export interface FormSectionProps {
  readonly title: string
  readonly description?: string
  readonly children: ReactNode
}

/** A titled Parchment card that groups related admin form fields. A region named by its h2. */
export function FormSection({ title, description, children }: FormSectionProps) {
  const titleId = useId()
  return (
    <Card padding="lg" role="region" aria-labelledby={titleId}>
      <div className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      <div className={styles.body}>{children}</div>
    </Card>
  )
}
```

Create `frontend/src/components/admin/FormSection.module.css`:

```css
/* The Card is Parchment: vcs-ui's --glass-bg, which the gilded skin leaves at --surface. */
.head {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  margin-bottom: var(--sp-5);
}

.title {
  font-family: var(--font-sans);
  font-size: 1.125rem;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: 0;
  color: var(--text);
}

.description {
  font-size: 0.8125rem;
  line-height: 1.6;
  color: var(--text-muted);
}

.body {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}
```

- [ ] **Step 5: Create `StickyActionBar`**

Create `frontend/src/components/admin/StickyActionBar.tsx`:

```tsx
import type { ReactNode } from 'react'
import styles from './StickyActionBar.module.css'

export interface StickyActionBarProps {
  readonly children: ReactNode
}

/**
 * A form's Cancel / Save bar, stuck to the bottom of the viewport while the
 * form scrolls. It stays in the page flow, so at the end of the page it sits
 * below the last field and covers nothing.
 */
export function StickyActionBar({ children }: StickyActionBarProps) {
  return <div className={styles.bar}>{children}</div>
}
```

Create `frontend/src/components/admin/StickyActionBar.module.css`:

```css
/* position: sticky needs a non-scrolling <main>: AdminLayout.module.css sets overflow: visible on it. */
.bar {
  position: sticky;
  bottom: 0;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--sp-3);
  margin-top: var(--sp-6);
  padding-block: var(--sp-4);
  border-top: 1px solid var(--border);
  background: var(--bg);
}
```

- [ ] **Step 6: Create `SortableList`**

Create `frontend/src/components/admin/SortableList.tsx`:

```tsx
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronDown, ChevronUp, GripVertical } from 'lucide-react'
import { useToast } from '@shehandon/vcs-ui'
import { Button } from '../ui/Button'
import { useDragSort } from '../../hooks/useDragSort'
import styles from './SortableList.module.css'

export interface SortableListProps<T extends { id: string }> {
  /** The list's accessible name. */
  readonly label: string
  readonly items: readonly T[]
  /** The item's name in the move buttons' labels and in announcements. */
  readonly itemName: (item: T) => string
  readonly renderItem: (item: T) => ReactNode
  /** Saves the new order. When it rejects, the list returns to the order before the move. */
  readonly onReorder: (orderedIds: string[]) => Promise<void>
  readonly emptyMessage: string
}

type Direction = 'up' | 'down'

interface FocusTarget {
  readonly id: string
  readonly direction: Direction
}

function sameOrder(a: readonly { id: string }[], b: readonly { id: string }[]): boolean {
  return a.length === b.length && a.every((item, i) => item.id === b[i].id)
}

/**
 * An admin list the user can reorder by dragging (useDragSort) or with each
 * item's Move up / Move down buttons. Every move shows at once, is announced
 * politely and is saved with onReorder; a failed save restores the saved
 * order and shows a toast.
 */
export function SortableList<T extends { id: string }>({
  label,
  items,
  itemName,
  renderItem,
  onReorder,
  emptyMessage,
}: SortableListProps<T>) {
  const { toast } = useToast()
  const [announcement, setAnnouncement] = useState('')
  // The order last shown to the user, and the order known to be saved (the parent's items or the last successful save).
  const shownRef = useRef<readonly T[]>(items)
  const savedRef = useRef<readonly T[]>(items)
  const draggedIdRef = useRef<string | null>(null)
  const buttonsRef = useRef(new Map<string, HTMLElement>())
  const focusRef = useRef<FocusTarget | null>(null)

  const { items: ordered, sync, draggingId, onDragStart, onDragOver, onDragEnd } = useDragSort<T>(
    [...items],
    (reordered) => commit(reordered, draggedIdRef.current),
  )

  useEffect(() => {
    shownRef.current = items
    savedRef.current = items
    sync([...items])
  }, [items, sync])

  // After a keyboard move, keep focus on the moved item's control (see move()).
  useEffect(() => {
    const target = focusRef.current
    if (!target) return
    focusRef.current = null
    buttonsRef.current.get(`${target.id}:${target.direction}`)?.focus()
  })

  function commit(next: T[], movedId: string | null) {
    if (sameOrder(shownRef.current, next)) return
    shownRef.current = next
    const position = next.findIndex((item) => item.id === movedId)
    if (position >= 0) {
      setAnnouncement(`${itemName(next[position])} moved to position ${position + 1} of ${next.length}.`)
    }
    onReorder(next.map((item) => item.id)).then(
      () => {
        if (shownRef.current === next) savedRef.current = next
      },
      () => {
        // A later move is already on its way with the full order; its own result decides.
        if (shownRef.current !== next) return
        shownRef.current = savedRef.current
        sync([...savedRef.current])
        toast({ title: "Couldn't save the new order.", description: 'Please try again.', variant: 'danger' })
      },
    )
  }

  function move(index: number, direction: Direction) {
    const target = direction === 'up' ? index - 1 : index + 1
    if (target < 0 || target >= ordered.length) return
    const next = [...ordered]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    // At the top (or bottom) the pressed button is now disabled, so focus its partner.
    const atEnd = direction === 'up' ? target === 0 : target === next.length - 1
    focusRef.current = { id: moved.id, direction: atEnd ? (direction === 'up' ? 'down' : 'up') : direction }
    sync(next)
    commit(next, moved.id)
  }

  function setButton(key: string, node: HTMLElement | null) {
    if (node) buttonsRef.current.set(key, node)
    else buttonsRef.current.delete(key)
  }

  if (ordered.length === 0) return <p className={styles.empty}>{emptyMessage}</p>

  return (
    <>
      {/* role="list": Safari/VoiceOver drops list semantics from a list-style: none list. */}
      <ul role="list" aria-label={label} className={styles.list}>
        {ordered.map((item, index) => {
          const name = itemName(item)
          return (
            <li
              key={item.id}
              className={draggingId === item.id ? `${styles.item} ${styles.dragging}` : styles.item}
              draggable
              onDragStart={() => {
                draggedIdRef.current = item.id
                onDragStart(index)
              }}
              onDragOver={(e) => onDragOver(e, index)}
              onDragEnd={onDragEnd}
            >
              <GripVertical className={styles.handle} size={16} strokeWidth={1.5} aria-hidden="true" />
              <div className={styles.content}>{renderItem(item)}</div>
              <div className={styles.moves}>
                <Button
                  ref={(node) => setButton(`${item.id}:up`, node)}
                  variant="secondary"
                  shape="square"
                  size="sm"
                  aria-label={`Move ${name} up`}
                  disabled={index === 0}
                  onClick={() => move(index, 'up')}
                >
                  <ChevronUp size={14} strokeWidth={1.5} aria-hidden="true" />
                </Button>
                <Button
                  ref={(node) => setButton(`${item.id}:down`, node)}
                  variant="secondary"
                  shape="square"
                  size="sm"
                  aria-label={`Move ${name} down`}
                  disabled={index === ordered.length - 1}
                  onClick={() => move(index, 'down')}
                >
                  <ChevronDown size={14} strokeWidth={1.5} aria-hidden="true" />
                </Button>
              </div>
            </li>
          )
        })}
      </ul>
      <p role="status" className="visually-hidden">
        {announcement}
      </p>
    </>
  )
}
```

Create `frontend/src/components/admin/SortableList.module.css`:

```css
/* Rows styled like the admin DataGrid: hairline rules on Parchment, square corners. */
.list {
  list-style: none;
  border-top: 1px solid var(--border);
}

.item {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  padding: var(--sp-3) var(--sp-2);
  border-bottom: 1px solid var(--border);
  background: var(--surface);
  cursor: grab;
  transition: opacity var(--dur) var(--ease);
}

.dragging {
  opacity: 0.5;
}

.handle {
  flex-shrink: 0;
  color: var(--text-muted);
}

.content {
  flex: 1;
  min-width: 0;
}

.moves {
  display: flex;
  flex-shrink: 0;
  gap: var(--sp-1);
}

.empty {
  padding-block: var(--sp-4);
  font-size: 0.875rem;
  color: var(--text-muted);
}
```

- [ ] **Step 7: Run the tests to verify they pass**

Run: `npx vitest run src/components/admin`
Expected: PASS — 13 tests (2 + 2 + 1 + 8) in 4 files, no stderr output.

- [ ] **Step 8: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  298 passed (298)`, `Test Files  61 passed (61)`; build succeeds. (This task: +13 tests, +4 test files.)

New tests:
- `AdminPageHeader.test.tsx`: `renders the title as the only h1, with the description and actions`, `renders only the title when there is no description or action`.
- `FormSection.test.tsx`: `renders a region named by its h2 title, holding its fields`, `shows the description under the title`.
- `StickyActionBar.test.tsx`: `renders its actions in order`.
- `SortableList.test.tsx`: `renders the items in order, with Up disabled on the first and Down disabled on the last`, `moves an item down and saves the new order`, `moves an item up and announces its new position`, `keeps focus on the moved item's controls`, `restores the previous order and shows a toast when the new order cannot be saved`, `saves the order after a drag and drop, and not after a drop in place`, `shows the new items when the items prop changes`, `shows the empty message when there are no items`.

Removed tests: none.

- [ ] **Step 9: Update `CLAUDE.md`**

In the repository structure block, replace:

```
│       ├── components/  # brand/ (Atelier brand components) + ui/ (Button, Input, PageLoader, ImageUploader, etc.) + layout/ + guards/
```

with:

```
│       ├── components/  # brand/ (Atelier brand components) + admin/ (admin page building blocks) + ui/ (Button, Input, PageLoader, ImageUploader, etc.) + layout/ + guards/
```

In "Frontend patterns", directly after the line:

```
- Drag-and-drop reordering uses `useDragSort` hook (HTML5 DnD, no library); calls a `PATCH .../reorder` endpoint on drop
```

add:

```
- Admin building blocks live in `components/admin/`. `AdminPageHeader` (`title`, `description?`, `actions?`) holds an admin page's only `h1`; admin titles are Urbanist 600, not Cormorant (spec §1.2). `FormSection` (`title`, `description?`, `children`) is a Parchment `Card` with `role="region"` named by its `h2`. `StickyActionBar` is a form's right-aligned Cancel / Save bar with `position: sticky; bottom: 0`; it keeps its own space in the flow, so pages add no padding for it. `SortableList` (`label`, `items`, `itemName`, `renderItem`, `onReorder(ids)`, `emptyMessage`) reorders with `useDragSort` drags or each item's `Move {name} up` / `Move {name} down` buttons, announces `{name} moved to position {n} of {total}.` in a `role="status"` region, and calls `onReorder` with the new id order. If `onReorder` rejects, it restores the saved order and toasts `Couldn't save the new order.`, so a page's `onReorder` must let a failed save reject. It re-syncs when its `items` prop changes, so pass a state array and put it into the new order once the save resolves.
```

- [ ] **Step 10: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/components/admin/AdminPageHeader.tsx frontend/src/components/admin/AdminPageHeader.module.css \
  frontend/src/components/admin/AdminPageHeader.test.tsx frontend/src/components/admin/FormSection.tsx \
  frontend/src/components/admin/FormSection.module.css frontend/src/components/admin/FormSection.test.tsx \
  frontend/src/components/admin/StickyActionBar.tsx frontend/src/components/admin/StickyActionBar.module.css \
  frontend/src/components/admin/StickyActionBar.test.tsx frontend/src/components/admin/SortableList.tsx \
  frontend/src/components/admin/SortableList.module.css frontend/src/components/admin/SortableList.test.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: admin building blocks (page header, form section, sticky action bar, sortable list)

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 3: Admin shell — `AdminLayout` (P4-3, spec §5 "Shell")

`AdminLayout` keeps vcs-ui `AppShell` and the `<Outlet />`, and rebuilds everything around them:
- **Sidebar.** A `data-mode="dark"` wrapper painted `var(--brand-night)` holds three parts:
  - the inverted logo (`/logo.png`, `alt="The Alienz"`), linking to `/admin`;
  - a `<nav aria-label="Admin">` (`Sidebar as="nav"`);
  - a footer with `View shop` (→ `/`) and `Log out`.
- **Groups**, defined once in `NAV_GROUPS`, in this order:
  - Dashboard (no title), active only on exactly `/admin`;
  - **Catalogue**: Products, Categories, Attributes, `Colours & Sizes` (route still `/admin/colors-sizes`);
  - **Customers**: Enquiries, Clients;
  - **Brand**: Collaborators;
  - **Settings**, appended for the owner only.
  - Other links are active on their path and its sub-paths (`/admin/products/p7` → Products).
  - Each titled group is `role="group"` named by its title.
- **Links.** Each is `<Sidebar.Item asChild active>` around a react-router `Link`, with the icon inside the link.
  - vcs-ui puts its item class and `aria-current="page"` on the link itself.
  - A `NavLink` isn't used, because `Sidebar.Item` joins the child's `className` as a string (Verified facts).
- **New-enquiry count.** `getDashboard()` runs on mount and again on every `pathname` change, and gives `enquiries.new`.
  - When the count is above 0, Enquiries shows a `Badge` (`aria-hidden`) followed by `.visually-hidden` text `, {n} new`, so the link is named `Enquiries, {n} new`.
  - This deviates from P4-3's `aria-label` on the badge, which vcs-ui's `<span>` badge can't carry as a name (Verified facts). The visible result is the same.
  - A failed request sets the count to 0, so no badge shows: the badge is decoration.
- **Log out** (B8): `confirm('Log out of your account?', { title: 'Log Out', confirmLabel: 'Log Out' })`, then `await logout()`, then `navigate('/', { replace: true })`.
  - In the app, `RequireAdmin` already redirects to `/` once `user` is null. The explicit navigation keeps the behaviour inside the layout and testable.
- **Mobile.** `AppShell` is controlled (`mobileOpen` / `onMobileOpenChange`). The header bar holds `Navbar.Toggle` and the logo on Espresso Night, and is hidden from md.
  - `MobileMenu` (`title="Admin menu"`, `ref={useDrawerFocus(menuOpen)}`, `fullScreen={useIsBelowMd()}`, `footer` = the same footer) renders the same `AdminNav`.
  - The menu closes whenever `pathname` changes.
- **CSS.**
  - `--nav-height` is `3.25rem` below md and `0px` from md, because there is no top bar there. `AppShell` pins the sidebar region with `top: var(--nav-height)`.
  - `.root main { overflow-x: clip; overflow-y: visible }` lets Task 2's `StickyActionBar` stick to the viewport (Verified facts).
  - The workspace behind the pages is Ivory (`--bg`).
  - Pages keep their own padding (`Box px/py`), as today.
- **Density.** `data-density="compact"` is **not** added. vcs-ui computes `--sp-*` and `--control-h*` from `--density` on `:root` only, so the attribute on a subtree changes nothing (Verified facts). This is P4-3's stated fallback. Step 8 (controller) confirms it in the browser.

**Verified in spike A:**
- `Sidebar.Item asChild` + `Link` renders `<a class="…item… …itemActive…" data-active="true" aria-current="page" href="/admin/products">`, and inactive links carry neither attribute.
- The badge naming above gives `Enquiries, 3 new`.
- A controlled `AppShell` with `Navbar.Toggle` opens `MobileMenu`'s dialog, with `footer` inside the dialog.
- The 11 tests below pass with no stderr, and all 11 fail against today's `AdminLayout`.
- `npx tsc --noEmit` reports nothing for these files.

**Files:**
- Rewrite: `frontend/src/components/layout/AdminLayout.tsx`, `frontend/src/components/layout/AdminLayout.module.css`
- Create: `frontend/src/components/layout/AdminLayout.test.tsx`
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes: `getDashboard(): Promise<z.infer<typeof AdminDashboardSchema>>` (`api/admin.ts`; reads `enquiries.new`); `useAuth()` → `{ user, logout }`; `useConfirm()`; `useDrawerFocus(open)`; `useIsBelowMd()`; vcs-ui `AppShell`, `Sidebar` (`as`, `Sidebar.Group`, `Sidebar.Item asChild active`), `Badge`, `MobileMenu`, `Navbar.Toggle`; lucide icons; `settle()`.
- Produces: `export function AdminLayout()` (layout route, unchanged export and route wiring in `App.tsx`). DOM contract later tasks and controller checks can rely on:
  - the page renders inside AppShell's `<main>`, which has `overflow-x: clip; overflow-y: visible`;
  - `navigation` named `Admin`, with links `Dashboard`, `Products`, `Categories`, `Attributes`, `Colours & Sizes`, `Enquiries` (or `Enquiries, {n} new`), `Clients`, `Collaborators`, and `Settings` for the owner;
  - buttons `Open menu` (below md) and `Log out`; link `View shop`.
  - Pages still render their own `h1` (through `AdminPageHeader`); the layout renders no heading.

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/components/layout/AdminLayout.test.tsx`:

```tsx
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { getDashboard } from '../../api/admin'
import type { User } from '../../types'
import { settle } from '../../test-utils'
import { AdminLayout } from './AdminLayout'

type Dashboard = Awaited<ReturnType<typeof getDashboard>>

const mockGetDashboard = vi.hoisted(() => vi.fn())
const mockLogout = vi.hoisted(() => vi.fn())
const mockConfirm = vi.hoisted(() => vi.fn())
const auth = vi.hoisted(() => {
  const state: { user: User | null; logout: () => Promise<void> } = { user: null, logout: mockLogout }
  return state
})

vi.mock('../../api/admin', () => ({ getDashboard: mockGetDashboard }))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => auth }))
vi.mock('../../contexts/ConfirmContext', () => ({ useConfirm: () => mockConfirm }))

function makeUser(role: User['role']): User {
  return {
    id: 'u1', email: 'ada@example.com', role, first_name: 'Ada', last_name: 'Lovelace',
    phone: '', is_active: true, created_at: '',
  }
}

function dashboard(newEnquiries: number): Dashboard {
  return {
    products: { total: 15, active: 12, max: 15 },
    enquiries: {
      total: 3,
      new: newEnquiries,
      by_status: { new: newEnquiries, read: 0, accepted: 0, rejected: 0 },
      last_14_days: [],
    },
    clients: { total: 4, new_30d: 1, prev_30d: 0 },
    storage: { quota_mb: 1024 },
  }
}

async function renderLayout(path = '/admin') {
  const view = render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<AdminLayout />}>
          <Route path="/admin/*" element={<p>Admin page</p>} />
        </Route>
        <Route path="/" element={<p>Shop home</p>} />
      </Routes>
    </MemoryRouter>,
  )
  await settle()
  return view
}

/** The sidebar's navigation, not the copy in the mobile menu (which exists only while the menu is open). */
function sidebarNav(): HTMLElement {
  const [nav] = screen.getAllByRole('navigation', { name: 'Admin' }).filter((el) => !el.closest('[role="dialog"]'))
  return nav
}

function linkNames(container: HTMLElement): string[] {
  return within(container).getAllByRole('link').map((link) => link.textContent ?? '')
}

beforeEach(() => {
  auth.user = makeUser('admin')
  mockGetDashboard.mockReset()
  mockGetDashboard.mockResolvedValue(dashboard(0))
  mockLogout.mockReset()
  mockLogout.mockResolvedValue(undefined)
  mockConfirm.mockReset()
})

describe('AdminLayout', () => {
  it('groups the links: Dashboard, then Catalogue, Customers and Brand', async () => {
    await renderLayout()
    const nav = sidebarNav()
    expect(linkNames(nav)).toEqual([
      'Dashboard', 'Products', 'Categories', 'Attributes', 'Colours & Sizes', 'Enquiries', 'Clients', 'Collaborators',
    ])
    expect(linkNames(within(nav).getByRole('group', { name: 'Catalogue' }))).toEqual([
      'Products', 'Categories', 'Attributes', 'Colours & Sizes',
    ])
    expect(linkNames(within(nav).getByRole('group', { name: 'Customers' }))).toEqual(['Enquiries', 'Clients'])
    expect(linkNames(within(nav).getByRole('group', { name: 'Brand' }))).toEqual(['Collaborators'])
    expect(within(nav).getByRole('link', { name: 'Colours & Sizes' })).toHaveAttribute('href', '/admin/colors-sizes')
    expect(within(nav).getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/admin')
    expect(within(nav).queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument()
    expect(screen.getByText('Admin page')).toBeInTheDocument()
  })

  it('shows the Settings group to the owner only', async () => {
    auth.user = makeUser('owner')
    await renderLayout()
    const settings = within(sidebarNav()).getByRole('group', { name: 'Settings' })
    expect(within(settings).getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/admin/settings')
  })

  it('shows the new-enquiry count on Enquiries', async () => {
    mockGetDashboard.mockResolvedValue(dashboard(3))
    await renderLayout()
    const enquiries = within(sidebarNav()).getByRole('link', { name: 'Enquiries, 3 new' })
    expect(enquiries).toHaveAttribute('href', '/admin/enquiries')
    expect(within(enquiries).getByText('3')).toBeInTheDocument()
  })

  it('shows no count when there are no new enquiries, or when the count fails to load', async () => {
    const { unmount } = await renderLayout()
    expect(within(sidebarNav()).getByRole('link', { name: 'Enquiries' }).textContent).toBe('Enquiries')
    unmount()

    mockGetDashboard.mockRejectedValue(new Error('Network error'))
    await renderLayout()
    expect(within(sidebarNav()).getByRole('link', { name: 'Enquiries' }).textContent).toBe('Enquiries')
  })

  it('marks only the current section as the current page', async () => {
    await renderLayout('/admin/products/p7')
    const nav = sidebarNav()
    expect(within(nav).getByRole('link', { name: 'Products' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current')
    expect(within(nav).getAllByRole('link').filter((link) => link.getAttribute('aria-current') === 'page')).toHaveLength(1)
  })

  it('marks Dashboard current only on /admin itself', async () => {
    await renderLayout('/admin')
    expect(within(sidebarNav()).getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page')
  })

  it('refreshes the new-enquiry count when the page changes', async () => {
    await renderLayout('/admin')
    expect(mockGetDashboard).toHaveBeenCalledTimes(1)
    mockGetDashboard.mockResolvedValue(dashboard(2))
    await userEvent.click(within(sidebarNav()).getByRole('link', { name: 'Clients' }))
    expect(await within(sidebarNav()).findByRole('link', { name: 'Enquiries, 2 new' })).toBeInTheDocument()
    expect(mockGetDashboard).toHaveBeenCalledTimes(2)
  })

  it('logs out after confirming, then goes to the shop', async () => {
    mockConfirm.mockResolvedValue(true)
    await renderLayout()
    await userEvent.click(screen.getByRole('button', { name: 'Log out' }))
    expect(mockConfirm).toHaveBeenCalledWith('Log out of your account?', { title: 'Log Out', confirmLabel: 'Log Out' })
    expect(await screen.findByText('Shop home')).toBeInTheDocument()
    expect(mockLogout).toHaveBeenCalledTimes(1)
  })

  it('stays signed in when the log out is cancelled', async () => {
    mockConfirm.mockResolvedValue(false)
    await renderLayout()
    await userEvent.click(screen.getByRole('button', { name: 'Log out' }))
    await settle()
    expect(mockLogout).not.toHaveBeenCalled()
    expect(screen.getByText('Admin page')).toBeInTheDocument()
  })

  it('links the logo to the dashboard and View shop to the storefront', async () => {
    await renderLayout('/admin/clients')
    for (const logo of screen.getAllByRole('link', { name: 'The Alienz' })) {
      expect(logo).toHaveAttribute('href', '/admin')
    }
    expect(screen.getByRole('link', { name: 'View shop' })).toHaveAttribute('href', '/')
  })

  it('opens the same navigation in a menu drawer and moves focus into it', async () => {
    await renderLayout()
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    const menu = screen.getByRole('dialog', { name: 'Admin menu' })
    expect(linkNames(within(menu).getByRole('navigation', { name: 'Admin' }))).toEqual(linkNames(sidebarNav()))
    expect(within(menu).getByRole('button', { name: 'Log out' })).toBeInTheDocument()
    await waitFor(() => expect(menu).toHaveFocus())
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/components/layout/AdminLayout.test.tsx`
Expected: FAIL — `11 failed (11)`. Today's layout has no `navigation` named `Admin` (`Unable to find an accessible element with the role "navigation" and name "Admin"`), no `Log out` button, no `View shop` link and no `Admin menu` dialog title.

- [ ] **Step 3: Rewrite `AdminLayout`**

Replace the whole of `frontend/src/components/layout/AdminLayout.tsx` with:

```tsx
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  Palette,
  Settings,
  Sliders,
  Tag,
  Users,
  Users2,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { AppShell, Badge, MobileMenu, Navbar, Sidebar } from '@shehandon/vcs-ui'
import { getDashboard } from '../../api/admin'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useAuth } from '../../hooks/useAuth'
import { useDrawerFocus } from '../../hooks/useDrawerFocus'
import { useIsBelowMd } from '../../hooks/useMediaQuery'
import styles from './AdminLayout.module.css'

interface AdminNavLink {
  readonly to: string
  readonly label: string
  readonly icon: LucideIcon
  /** Active only on exactly `to` (Dashboard); other links are also active on their sub-paths. */
  readonly exact?: boolean
}

interface AdminNavGroup {
  readonly key: string
  readonly title?: string
  readonly links: readonly AdminNavLink[]
}

const ENQUIRIES_PATH = '/admin/enquiries'

const NAV_GROUPS: readonly AdminNavGroup[] = [
  { key: 'overview', links: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true }] },
  {
    key: 'catalogue',
    title: 'Catalogue',
    links: [
      { to: '/admin/products', label: 'Products', icon: Package },
      { to: '/admin/categories', label: 'Categories', icon: Tag },
      { to: '/admin/attributes', label: 'Attributes', icon: Sliders },
      // The route keeps its original path; only the label is British.
      { to: '/admin/colors-sizes', label: 'Colours & Sizes', icon: Palette },
    ],
  },
  {
    key: 'customers',
    title: 'Customers',
    links: [
      { to: ENQUIRIES_PATH, label: 'Enquiries', icon: MessageSquare },
      { to: '/admin/clients', label: 'Clients', icon: Users },
    ],
  },
  { key: 'brand', title: 'Brand', links: [{ to: '/admin/collaborators', label: 'Collaborators', icon: Users2 }] },
]

const OWNER_GROUP: AdminNavGroup = {
  key: 'settings',
  title: 'Settings',
  links: [{ to: '/admin/settings', label: 'Settings', icon: Settings }],
}

function isActive(link: AdminNavLink, pathname: string): boolean {
  return link.exact ? pathname === link.to : pathname === link.to || pathname.startsWith(`${link.to}/`)
}

interface AdminNavProps {
  readonly groups: readonly AdminNavGroup[]
  readonly pathname: string
  readonly newEnquiries: number
}

/** The grouped admin links, shared by the desktop sidebar and the mobile menu. */
function AdminNav({ groups, pathname, newEnquiries }: AdminNavProps) {
  return (
    <Sidebar as="nav" aria-label="Admin" className={styles.nav}>
      {groups.map((group) => (
        <Sidebar.Group
          key={group.key}
          title={group.title}
          role={group.title ? 'group' : undefined}
          aria-label={group.title}
        >
          {group.links.map((link) => (
            <Sidebar.Item key={link.to} asChild active={isActive(link, pathname)}>
              <Link to={link.to}>
                <link.icon size={16} strokeWidth={1.5} aria-hidden="true" />
                <span className={styles.label}>{link.label}</span>
                {link.to === ENQUIRIES_PATH && newEnquiries > 0 && (
                  <>
                    <Badge size="sm" className={styles.badge} aria-hidden="true">
                      {newEnquiries}
                    </Badge>
                    <span className="visually-hidden">, {newEnquiries} new</span>
                  </>
                )}
              </Link>
            </Sidebar.Item>
          ))}
        </Sidebar.Group>
      ))}
    </Sidebar>
  )
}

/** The admin workspace: Espresso Night sidebar (a menu drawer below md) and the page. */
export function AdminLayout() {
  const { user, logout } = useAuth()
  const confirm = useConfirm()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  // MobileMenu forwards the ref to its Drawer; the hook makes the focus moves the Drawer misses.
  const menuRef = useDrawerFocus(menuOpen)
  const menuFullScreen = useIsBelowMd()
  const [newEnquiries, setNewEnquiries] = useState(0)

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  // The badge is decoration: refreshed on every admin page change, and simply hidden if the request fails.
  useEffect(() => {
    let current = true
    getDashboard()
      .then((dashboard) => {
        if (current) setNewEnquiries(dashboard.enquiries.new)
      })
      .catch(() => {
        if (current) setNewEnquiries(0)
      })
    return () => {
      current = false
    }
  }, [pathname])

  const groups = user?.role === 'owner' ? [...NAV_GROUPS, OWNER_GROUP] : NAV_GROUPS

  const handleLogout = () => {
    void confirm('Log out of your account?', { title: 'Log Out', confirmLabel: 'Log Out' }).then(async (ok) => {
      if (!ok) return
      await logout()
      navigate('/', { replace: true })
    })
  }

  const logo: ReactNode = (
    <Link to="/admin" className={styles.logoLink}>
      <img src="/logo.png" alt="The Alienz" className={styles.logo} />
    </Link>
  )

  const footer: ReactNode = (
    <div className={styles.footer}>
      <Link to="/" className={styles.footerAction}>
        <ArrowLeft size={14} strokeWidth={1.5} aria-hidden="true" />
        View shop
      </Link>
      <button type="button" className={styles.footerAction} onClick={handleLogout}>
        <LogOut size={14} strokeWidth={1.5} aria-hidden="true" />
        Log out
      </button>
    </div>
  )

  return (
    <div className={styles.root}>
      <AppShell
        collapseBelow="md"
        mobileOpen={menuOpen}
        onMobileOpenChange={setMenuOpen}
        header={
          <div className={styles.mobileBar} data-mode="dark">
            <Navbar.Toggle />
            {logo}
          </div>
        }
        sidebar={
          <div className={styles.sidebar} data-mode="dark">
            {logo}
            <AdminNav groups={groups} pathname={pathname} newEnquiries={newEnquiries} />
            {footer}
          </div>
        }
        mobileMenu={
          <MobileMenu ref={menuRef} title="Admin menu" fullScreen={menuFullScreen} footer={footer}>
            <AdminNav groups={groups} pathname={pathname} newEnquiries={newEnquiries} />
          </MobileMenu>
        }
      >
        <div className={styles.main}>
          <Outlet />
        </div>
      </AppShell>
    </div>
  )
}
```

Replace the whole of `frontend/src/components/layout/AdminLayout.module.css` with:

```css
/* Admin shell (spec §5): Espresso Night sidebar on an Ivory workspace.
   vcs-ui AppShell places the regions; this styles the surfaces. */

.root {
  /* AppShell pins the sidebar below a --nav-height header. From md there is
     no header bar, so the sidebar starts at the top. */
  --nav-height: 3.25rem;
}

/* vcs-ui gives <main> overflow: auto, which makes it the scroll container for
   position: sticky. It never scrolls itself (the window does), so the
   StickyActionBar would never stick. Clip horizontally (a wide grid can't push the
   page sideways) and let it overflow vertically into the window. */
.root main {
  overflow-x: clip;
  overflow-y: visible;
}

.mobileBar {
  display: flex;
  align-items: center;
  gap: var(--sp-4);
  height: var(--nav-height);
  padding-inline: var(--sp-4);
  background: var(--brand-night);
  color: var(--text);
}

.sidebar {
  display: flex;
  flex-direction: column;
  gap: var(--sp-6);
  min-height: 100vh;
  padding-block: var(--sp-6);
  background: var(--brand-night);
  color: var(--text);
}

.logoLink {
  display: inline-flex;
  align-items: center;
}

.sidebar > .logoLink {
  padding-inline: var(--sp-6);
}

.logo {
  height: 1.5rem;
  width: auto;
  filter: invert(1);
}

/* vcs-ui's sidebar paints --bg-subtle with a right border; the wrapper owns the surface. */
.nav {
  width: 100%;
  background: none;
  border-right: 0;
}

.label {
  flex: 1;
  min-width: 0;
}

.badge {
  flex-shrink: 0;
}

.footer {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  margin-top: auto;
  padding: var(--sp-4) var(--sp-6) 0;
  border-top: 1px solid var(--border);
}

.footerAction {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-2);
  padding: 0;
  font-family: var(--font-sans);
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-muted);
  background: none;
  border: 0;
  cursor: pointer;
  transition: color var(--dur) var(--ease);
}

.footerAction:hover {
  color: var(--text);
}

.main {
  min-height: 100%;
  background: var(--bg);
}

@media (min-width: 768px) {
  .root {
    --nav-height: 0px;
  }

  .mobileBar {
    display: none;
  }
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/components/layout/AdminLayout.test.tsx`
Expected: PASS — 11 tests, no stderr output beyond the React Router notices.

- [ ] **Step 5: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  309 passed (309)`, `Test Files  62 passed (62)`; build succeeds. (This task: +11 tests, +1 test files.)

New tests (`AdminLayout.test.tsx`):
- `groups the links: Dashboard, then Catalogue, Customers and Brand`
- `shows the Settings group to the owner only`
- `shows the new-enquiry count on Enquiries`
- `shows no count when there are no new enquiries, or when the count fails to load`
- `marks only the current section as the current page`
- `marks Dashboard current only on /admin itself`
- `refreshes the new-enquiry count when the page changes`
- `logs out after confirming, then goes to the shop`
- `stays signed in when the log out is cancelled`
- `links the logo to the dashboard and View shop to the storefront`
- `opens the same navigation in a menu drawer and moves focus into it`

Removed tests: none.

- [ ] **Step 6: Update `CLAUDE.md`**

In "Frontend patterns", replace:

```
- Admin pages are gated by `RequireAdmin` route guard; owner-only routes additionally wrapped in `RequireOwner`
```

with:

```
- Admin pages are gated by `RequireAdmin` route guard; owner-only routes additionally wrapped in `RequireOwner`. They render inside `components/layout/AdminLayout`: vcs-ui `AppShell` with a `data-mode="dark"` Espresso Night sidebar. The sidebar holds the inverted logo (→ `/admin`), a `<nav aria-label="Admin">` and a footer with `View shop` and `Log out` (the storefront's confirm, then `logout()`, then `/`). The nav is defined once in `NAV_GROUPS`: Dashboard (active only on `/admin`); Catalogue (Products, Categories, Attributes, Colours & Sizes → `/admin/colors-sizes`); Customers (Enquiries, Clients); Brand (Collaborators); plus Settings for the owner. Titled groups are `role="group"`. Links are `Sidebar.Item asChild` around a react-router `Link`, which puts vcs-ui's item class and `aria-current="page"` on the link. Use `Link`, not `NavLink`: the slot joins `className` as a string. Enquiries shows a badge with the new-enquiry count from `getDashboard()`, refreshed on every admin page change; the badge is `aria-hidden` and followed by `.visually-hidden` `, {n} new`, and a failed request shows no badge. Below md the same nav opens in a `MobileMenu` ("Admin menu", `useDrawerFocus`) from the header toggle and closes on navigation. `AdminLayout.module.css` sets `overflow-x: clip; overflow-y: visible` on AppShell's `<main>`, so `StickyActionBar` sticks to the viewport. Admin has no `data-density="compact"`: vcs-ui computes `--sp-*` and `--control-h*` from `--density` on `:root` only, so the attribute on a subtree has no effect. Admin pages keep their own padding.
```

- [ ] **Step 7: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/components/layout/AdminLayout.tsx frontend/src/components/layout/AdminLayout.module.css \
  frontend/src/components/layout/AdminLayout.test.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: admin shell with grouped navigation, new-enquiry badge and log out

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

- [ ] **Step 8: Browser check of the shell (controller, read-only)**

Signed in as the owner, at `http://localhost:5173/admin`. Nothing in this step sends a non-GET request. Before the log out check, install the XHR guard, so a mistaken confirm is blocked rather than sent:

```js
window.__blocked = []
const open = XMLHttpRequest.prototype.open
XMLHttpRequest.prototype.open = function (method, url, ...rest) {
  this.__method = method; this.__url = url
  return open.call(this, method, url, ...rest)
}
const send = XMLHttpRequest.prototype.send
XMLHttpRequest.prototype.send = function (body) {
  if (this.__method && this.__method.toUpperCase() !== 'GET') { window.__blocked.push([this.__method, this.__url]); this.abort(); return }
  return send.call(this, body)
}
```

1. **1440 px.**
   - The sidebar is Espresso Night with the white logo, the untitled Dashboard link, then Catalogue, Customers, Brand and Settings, in that order.
   - The main area is Ivory, and no top bar is shown.
   - Visit `/admin/products`: Products is highlighted, and `document.querySelector('nav[aria-label="Admin"] [aria-current="page"]').textContent` is `Products`.
   - Visit `/admin/products/new`: still Products.
   - If there are new enquiries, the badge shows their number. Compare it with the Dashboard's `New enquiries` value in Task 4, or with today's Dashboard "New Enquiries" value.
2. **Contrast of the sidebar text.** On one inactive and the active link, read `getComputedStyle(link).color` and the background: the active link's `background-color`, painted over `rgb(23, 20, 17)`. Expected: inactive Gold on Night (`rgb(201, 173, 120)`) on Night; the active link's text/background contrast ≥ 4.5:1. If the active pair is below 4.5:1, stop and report the two colours.
3. **Sticky prerequisite.** `getComputedStyle(document.querySelector('main')).overflowX` → `clip` and `…overflowY` → `visible`.
4. **Density.**
   - Note `getComputedStyle(document.querySelector('main')).getPropertyValue('--sp-4')`. The expected value is `calc(1rem * 1.2)`, or its resolved equivalent: root density comfy.
   - Run `document.querySelector('main').setAttribute('data-density', 'compact')`, a local DOM change only.
   - Read the same property again, and `getPropertyValue('--density')`.
   - Expected: `--density` is now `.8` on `main`, but `--sp-4` is unchanged. This confirms that a subtree density attribute has no effect.
   - Remove the attribute again.
5. **Log out (guarded).** Click `Log out`. Expected: the confirm dialog `Log Out` / `Log out of your account?`. Click **Cancel**. Expected: still on the page, `window.__blocked` is `[]`.
6. **390 px.**
   - The Espresso Night top bar shows the menu toggle and logo; the sidebar is hidden.
   - Tap `Open menu`. Expected: a full-screen `Admin menu` drawer with the same links and `View shop` / `Log out`, focus inside the drawer.
   - Tap `Clients`. Expected: the drawer closes and the Clients page shows.
7. **768 px.** The sidebar is visible and the top bar hidden.
8. The console shows no errors at any width.

---

### Task 4: Dashboard

The dashboard keeps `getDashboard()` and adds the five most recent enquiries. It shows:
- `AdminPageHeader` with title `Dashboard`.
- Four vcs-ui `Stat`s, each in a `Card`, in a `Grid` with 1 column, 2 from `md` and 4 from `lg`:
  - `Active products` `{active} / {max}`;
  - `New enquiries` `{new}`;
  - `New clients (30 days)` `{new_30d}`, with the rounded % change against `prev_30d` as `trend` (omitted when `prev_30d` is 0);
  - `Storage quota` `{quota_mb} MB`. The "used" figure is gone (B6).
- `Enquiries by status`: a donut `PieChart` plus a visually hidden `<table>` with the same numbers.
- `Last 14 days`: a `BarChart` with the dates as `5 Mar`, plus a visually hidden `<table>`.
- `Recent enquiries`: up to 5 links to `/admin/enquiries` (name, product or `General enquiry`, status `Badge`, date), then a `View all` link.
- **Loading:** `Skeleton`s inside `role="status"` with the hidden text `Loading dashboard…`. **Error:** `role="alert"` `Failed to load dashboard. Please try again.`

The "Acceptance Rate" gauge is removed (owner-visible change, P4-4). Chart colours are tokens (`var(--info)` …), never hex; today's hard-coded `STATUS_COLORS` hex array is deleted.

**Verified in spike** (`src/__spike_B__`, deleted):
- vcs-ui `PieChart` and `BarChart` both call `new ResizeObserver(...)` on mount, and jsdom has no `ResizeObserver`. Without a stub the test crashes with `ReferenceError: ResizeObserver is not defined`.
- The charts then set their width inside a `requestAnimationFrame`. When that frame fires outside `act()`, React logs `An update to … inside a test was not wrapped in act(...)`. A test-file stub of `requestAnimationFrame` that runs the callback at once removes the warning; the output is then clean.
- With those two stubs the charts render `<svg role="img" aria-label=…>`, queryable as `getByRole('img', { name })`. The pie legend also prints the slice labels as text, so tests scope label queries with `within`.
- `Stat` renders `<div><span>{label}</span><div><span>{value}</span>{trend}</div></div>`. The trend prints as `33%`, with an `aria-hidden` arrow svg. So `getByText(label).parentElement.textContent` is `label + value + trend`, e.g. `New clients (30 days)433%`.
- A `<table>` with a `<caption>` is found by `getByRole('table', { name: caption })`. A row `<th scope="row">New</th><td>3</td>` is found by `getByRole('row', { name: 'New 3' })`.
- The charts' default colours are `var(--chart-c1, …)` strings, so passing `var(--token)` strings through `colors` is the supported way to theme them.

**Files:**
- Rewrite: `frontend/src/pages/admin/AdminDashboardPage.tsx`, `frontend/src/pages/admin/AdminDashboardPage.module.css`
- Create: `frontend/src/pages/admin/AdminDashboardPage.test.tsx`
- Modify: `frontend/src/test-fixtures.ts` (add `makeEnquiry`)
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes:
  - `AdminPageHeader({ title, description?, actions? })` from `frontend/src/components/admin/AdminPageHeader.tsx` (Task 2).
  - `getDashboard(): Promise<z.infer<typeof AdminDashboardSchema>>` (`api/admin.ts`, unchanged).
  - `getAdminEnquiries(params): Promise<PaginatedResponse<Enquiry>>` (`api/enquiries.ts`, unchanged).
  - `ENQUIRY_STATUS_DISPLAY`, `formatEnquiryDate` (`pages/account/enquiryDisplay.ts`); `ButtonLink` (`components/brand/ButtonLink.tsx`).
  - `AdminLayout` (Task 3) renders the page in its main area **without padding**, as today, so each admin page keeps its own `Box px={{ base: '4', md: '8' }} py={{ base: '6', md: '12' }}` wrapper.
- Produces: `makeEnquiry(overrides?: Partial<Enquiry>): Enquiry` in `frontend/src/test-fixtures.ts`, used by Task 6. Defaults: `id 'e1'`, product `p1` / `Blue Dress` / `blue-dress` / `https://cdn.test/p1-1.webp`, customer `Ada Lovelace` `ada@example.com` `+39 111`, message `Is this available in M?`, size `M`, colour `Blue`, quantity `1`, status `new`, no rejection reason, `created_at '2026-03-05T10:00:00Z'`.

- [ ] **Step 1: Add the `makeEnquiry` fixture**

In `frontend/src/test-fixtures.ts`, replace the first line:

```ts
import type { Product, ProductImage } from './types'
```

with:

```ts
import type { Enquiry, Product, ProductImage } from './types'
```

and append at the end of the file:

```ts

/** A new enquiry from Ada Lovelace about Blue Dress (p1), size M in Blue. Dates avoid September (Node writes "Sept"). */
export function makeEnquiry(overrides: Partial<Enquiry> = {}): Enquiry {
  return {
    id: 'e1',
    user_id: null,
    product_id: 'p1',
    product_name: 'Blue Dress',
    product_slug: 'blue-dress',
    product_thumbnail_url: 'https://cdn.test/p1-1.webp',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    phone: '+39 111',
    message: 'Is this available in M?',
    size: 'M',
    color: 'Blue',
    quantity: 1,
    status: 'new',
    rejection_reason: null,
    created_at: '2026-03-05T10:00:00Z',
    ...overrides,
  }
}
```

- [ ] **Step 2: Write the failing tests**

Create `frontend/src/pages/admin/AdminDashboardPage.test.tsx`:

```tsx
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { z } from 'zod'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AdminDashboardSchema } from '../../api/schemas/admin'
import { makeEnquiry } from '../../test-fixtures'
import { AdminDashboardPage } from './AdminDashboardPage'

const mockGetDashboard = vi.hoisted(() => vi.fn())
const mockGetAdminEnquiries = vi.hoisted(() => vi.fn())

vi.mock('../../api/admin', () => ({ getDashboard: mockGetDashboard }))
vi.mock('../../api/enquiries', () => ({ getAdminEnquiries: mockGetAdminEnquiries }))

const DASHBOARD: z.infer<typeof AdminDashboardSchema> = {
  products: { total: 12, active: 9, max: 15 },
  enquiries: {
    total: 7,
    new: 3,
    by_status: { new: 3, read: 1, accepted: 2, rejected: 1 },
    last_14_days: [
      { date: '2026-03-05', count: 2 },
      { date: '2026-03-06', count: 0 },
    ],
  },
  clients: { total: 20, new_30d: 6, prev_30d: 4 },
  storage: { quota_mb: 500 },
}

const ADA = makeEnquiry()
const GRACE = makeEnquiry({
  id: 'e2',
  name: 'Grace Hopper',
  email: 'grace@example.com',
  product_id: null,
  product_name: null,
  product_slug: null,
  product_thumbnail_url: null,
  status: 'accepted',
  created_at: '2026-03-04T09:00:00Z',
})

function renderPage() {
  render(
    <MemoryRouter>
      <AdminDashboardPage />
    </MemoryRouter>,
  )
}

/** vcs-ui Stat renders its label, value and trend as siblings in one wrapper. */
function statText(label: string) {
  return screen.getByText(label).parentElement?.textContent
}

beforeEach(() => {
  mockGetDashboard.mockReset()
  mockGetAdminEnquiries.mockReset()
  mockGetAdminEnquiries.mockResolvedValue({ items: [ADA, GRACE], total: 2, page: 1, page_size: 5 })
  // vcs-ui charts measure their width with a ResizeObserver (missing in jsdom) one animation
  // frame after mount. Running the frame at once keeps that update inside act().
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0)
    return 0
  })
  vi.stubGlobal('cancelAnimationFrame', () => undefined)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('AdminDashboardPage', () => {
  it('shows the four stats, with the new-client trend and no storage "used" figure', async () => {
    mockGetDashboard.mockResolvedValue(DASHBOARD)
    renderPage()
    expect(await screen.findByText('Active products')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
    expect(statText('Active products')).toBe('Active products9 / 15')
    expect(statText('New enquiries')).toBe('New enquiries3')
    expect(statText('New clients (30 days)')).toBe('New clients (30 days)650%')
    expect(statText('Storage quota')).toBe('Storage quota500 MB')
    expect(screen.queryByText(/used/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/acceptance rate/i)).not.toBeInTheDocument()
  })

  it('omits the new-client trend when there were no clients in the previous 30 days', async () => {
    mockGetDashboard.mockResolvedValue({ ...DASHBOARD, clients: { total: 20, new_30d: 6, prev_30d: 0 } })
    renderPage()
    expect(await screen.findByText('New clients (30 days)')).toBeInTheDocument()
    expect(statText('New clients (30 days)')).toBe('New clients (30 days)6')
  })

  it('gives both charts a text equivalent', async () => {
    mockGetDashboard.mockResolvedValue(DASHBOARD)
    renderPage()
    const byStatus = await screen.findByRole('table', { name: 'Enquiries by status' })
    expect(within(byStatus).getByRole('row', { name: 'New 3' })).toBeInTheDocument()
    expect(within(byStatus).getByRole('row', { name: 'Read 1' })).toBeInTheDocument()
    expect(within(byStatus).getByRole('row', { name: 'Accepted 2' })).toBeInTheDocument()
    expect(within(byStatus).getByRole('row', { name: 'Rejected 1' })).toBeInTheDocument()
    const lastDays = screen.getByRole('table', { name: 'Enquiries in the last 14 days' })
    expect(within(lastDays).getByRole('row', { name: '5 Mar 2' })).toBeInTheDocument()
    expect(within(lastDays).getByRole('row', { name: '6 Mar 0' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Enquiries by status' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Enquiries in the last 14 days' })).toBeInTheDocument()
  })

  it('lists the most recent enquiries, each linking to the enquiries page', async () => {
    mockGetDashboard.mockResolvedValue(DASHBOARD)
    renderPage()
    const list = await screen.findByRole('list', { name: 'Recent enquiries' })
    expect(mockGetAdminEnquiries).toHaveBeenCalledWith({ page: 1, page_size: 5, order_by: 'created_at', order_dir: 'desc' })
    const links = within(list).getAllByRole('link')
    expect(links).toHaveLength(2)
    expect(links[0]).toHaveTextContent('Ada LovelaceBlue DressNew5 Mar 2026')
    expect(links[1]).toHaveTextContent('Grace HopperGeneral enquiryAccepted4 Mar 2026')
    links.forEach((link) => expect(link).toHaveAttribute('href', '/admin/enquiries'))
    expect(screen.getByRole('link', { name: 'View all' })).toHaveAttribute('href', '/admin/enquiries')
  })

  it('shows skeletons while loading', () => {
    mockGetDashboard.mockReturnValue(new Promise(() => {}))
    mockGetAdminEnquiries.mockReturnValue(new Promise(() => {}))
    renderPage()
    expect(screen.getByRole('status')).toHaveTextContent('Loading dashboard…')
    expect(screen.queryByText('Active products')).not.toBeInTheDocument()
  })

  it('shows an alert when the dashboard fails to load', async () => {
    mockGetDashboard.mockRejectedValue(new Error('Network error'))
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load dashboard. Please try again.')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `npx vitest run src/pages/admin/AdminDashboardPage.test.tsx`
Expected: FAIL, 5 failed and 1 passed. `shows an alert when the dashboard fails to load` already passes, because today's page has that alert. For example:
- `shows the four stats…` fails: no text `Active products` (today's label is `Products`).
- `gives both charts a text equivalent` fails: no table `Enquiries by status`.
- `lists the most recent enquiries…` fails: no list `Recent enquiries`.
- `shows skeletons while loading` fails: `Loading dashboard…` isn't there (today's `PageLoader`).

- [ ] **Step 4: Rewrite the page**

Replace the whole of `frontend/src/pages/admin/AdminDashboardPage.tsx` with:

```tsx
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { z } from 'zod'
import { Badge, BarChart, Box, Card, Grid, PieChart, Skeleton, Stat } from '@shehandon/vcs-ui'
import type { PieDataPoint } from '@shehandon/vcs-ui'
import { getDashboard } from '../../api/admin'
import { getAdminEnquiries } from '../../api/enquiries'
import type { AdminDashboardSchema } from '../../api/schemas/admin'
import { AdminPageHeader } from '../../components/admin/AdminPageHeader'
import { ButtonLink } from '../../components/brand/ButtonLink'
import type { Enquiry, EnquiryStatus } from '../../types'
import { ENQUIRY_STATUS_DISPLAY, formatEnquiryDate } from '../account/enquiryDisplay'
import styles from './AdminDashboardPage.module.css'

type Dashboard = z.infer<typeof AdminDashboardSchema>

interface DashboardData {
  readonly stats: Dashboard
  readonly recent: readonly Enquiry[]
}

const RECENT_COUNT = 5
const STAT_COLUMNS = { base: 1, md: 2, lg: 4 } as const
const STATUS_ORDER: readonly EnquiryStatus[] = ['new', 'read', 'accepted', 'rejected']
/** Slice colours in STATUS_ORDER, matching the status badges. Tokens only: the chart applies them as CSS colours. */
const STATUS_CHART_COLORS = ['var(--info)', 'var(--text-muted)', 'var(--success)', 'var(--danger)']

/** "2026-03-05" → "5 Mar". The API sends calendar days, so format in UTC to avoid a time-zone shift. */
function formatShortDay(isoDay: string): string {
  return new Date(`${isoDay}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
}

/** Rounded % change against the previous 30 days; undefined when there is nothing to compare with. */
function newClientsTrend(current: number, previous: number): number | undefined {
  return previous > 0 ? Math.round(((current - previous) / previous) * 100) : undefined
}

/** Admin home: key numbers, two enquiry charts and the latest enquiries. Route: /admin. */
export function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      getDashboard(),
      getAdminEnquiries({ page: 1, page_size: RECENT_COUNT, order_by: 'created_at', order_dir: 'desc' }),
    ])
      .then(([stats, recent]) => setData({ stats, recent: recent.items }))
      .catch(() => setError('Failed to load dashboard. Please try again.'))
  }, [])

  let body = <DashboardSkeleton />
  if (error) {
    body = (
      <p role="alert" className={styles.error}>
        {error}
      </p>
    )
  } else if (data) {
    body = <DashboardContent data={data} />
  }

  return (
    <Box px={{ base: '4', md: '8' }} py={{ base: '6', md: '12' }}>
      <AdminPageHeader title="Dashboard" />
      {body}
    </Box>
  )
}

function DashboardSkeleton() {
  return (
    <div role="status">
      <span className="visually-hidden">Loading dashboard…</span>
      <Grid columns={STAT_COLUMNS} gap="6">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} variant="rect" height="6rem" />
        ))}
      </Grid>
      <Skeleton variant="rect" height="16rem" className={styles.section} />
    </div>
  )
}

function DashboardContent({ data }: { readonly data: DashboardData }) {
  const { products, enquiries, clients, storage } = data.stats
  const statusData: PieDataPoint[] = STATUS_ORDER.map((status) => ({
    label: ENQUIRY_STATUS_DISPLAY[status].label,
    value: enquiries.by_status[status],
  }))
  // The bar chart prints raw xKey values on its axis, so format the day in the data.
  const volume = enquiries.last_14_days.map((day) => ({ date: formatShortDay(day.date), count: day.count }))

  return (
    <>
      <Grid columns={STAT_COLUMNS} gap="6">
        <Card padding="md">
          <Stat label="Active products" value={`${products.active} / ${products.max}`} />
        </Card>
        <Card padding="md">
          <Stat label="New enquiries" value={enquiries.new} />
        </Card>
        <Card padding="md">
          <Stat
            label="New clients (30 days)"
            value={clients.new_30d}
            trend={newClientsTrend(clients.new_30d, clients.prev_30d)}
          />
        </Card>
        <Card padding="md">
          <Stat label="Storage quota" value={`${storage.quota_mb} MB`} />
        </Card>
      </Grid>

      <Grid columns={{ base: 1, lg: 2 }} gap="6" className={styles.section}>
        <Card padding="md">
          <h2 className={styles.sectionTitle}>Enquiries by status</h2>
          <PieChart
            data={statusData}
            donut
            height={220}
            legend="right"
            colors={STATUS_CHART_COLORS}
            aria-label="Enquiries by status"
          />
          <ChartTable caption="Enquiries by status" labelHeader="Status" rows={statusData} />
        </Card>
        <Card padding="md">
          <h2 className={styles.sectionTitle}>Last 14 days</h2>
          <BarChart
            data={volume}
            xKey="date"
            series={[{ key: 'count', label: 'Enquiries' }]}
            height={220}
            colors={['var(--brand-bronze)']}
            grid={{ y: true }}
            yAxis={{ tickFormat: (v) => (Number.isInteger(Number(v)) ? String(v) : '') }}
            aria-label="Enquiries in the last 14 days"
          />
          <ChartTable
            caption="Enquiries in the last 14 days"
            labelHeader="Day"
            rows={volume.map((day) => ({ label: day.date, value: day.count }))}
          />
        </Card>
      </Grid>

      <Card padding="md" className={styles.section}>
        <RecentEnquiries enquiries={data.recent} />
      </Card>
    </>
  )
}

interface ChartTableProps {
  readonly caption: string
  readonly labelHeader: string
  readonly rows: readonly PieDataPoint[]
}

/** The chart's numbers as a visually hidden table: vcs-ui charts have no text fallback. */
function ChartTable({ caption, labelHeader, rows }: ChartTableProps) {
  return (
    <table className="visually-hidden">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{labelHeader}</th>
          <th scope="col">Enquiries</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label}>
            <th scope="row">{row.label}</th>
            <td>{row.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function RecentEnquiries({ enquiries }: { readonly enquiries: readonly Enquiry[] }) {
  return (
    <>
      <h2 className={styles.sectionTitle}>Recent enquiries</h2>
      {enquiries.length === 0 ? (
        <p className={styles.empty}>No enquiries found.</p>
      ) : (
        // role="list": Safari/VoiceOver drops list semantics from a list-style: none list.
        <ul role="list" aria-label="Recent enquiries" className={styles.recentList}>
          {enquiries.map((enquiry) => {
            const status = ENQUIRY_STATUS_DISPLAY[enquiry.status]
            return (
              <li key={enquiry.id}>
                <Link to="/admin/enquiries" className={styles.recentLink}>
                  <span className={styles.recentName}>{enquiry.name}</span>
                  <span className={styles.recentProduct}>{enquiry.product_name ?? 'General enquiry'}</span>
                  <span className={styles.recentStatus}>
                    <Badge variant="subtle" color={status.color}>
                      {status.label}
                    </Badge>
                  </span>
                  <span className={styles.recentDate}>{formatEnquiryDate(enquiry.created_at)}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      <div className={styles.viewAll}>
        <ButtonLink to="/admin/enquiries" variant="tertiary">
          View all
        </ButtonLink>
      </div>
    </>
  )
}
```

Replace the whole of `frontend/src/pages/admin/AdminDashboardPage.module.css` with:

```css
/* Dashboard layout. The stat and chart grids are vcs-ui Grid + Card; this adds section spacing,
   headings, the error text and the recent-enquiries list. */
.error {
  font-size: 0.8125rem;
  color: var(--danger);
}

.section {
  margin-top: var(--sp-6);
}

.sectionTitle {
  margin-bottom: var(--sp-4);
  font-family: var(--font-display);
  font-size: 1.375rem;
  font-weight: 400;
}

.recentList {
  margin: 0;
  padding: 0;
  list-style: none;
}

.recentList li + li {
  border-top: 1px solid var(--border);
}

/* Two rows below md (name + status, product + date); one row of four from md. */
.recentLink {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas:
    'name status'
    'product date';
  align-items: center;
  gap: var(--sp-1) var(--sp-3);
  padding: var(--sp-3) 0;
  color: var(--text);
  text-decoration: none;
}

.recentLink:hover .recentName,
.recentLink:focus-visible .recentName {
  text-decoration: underline;
}

.recentName {
  grid-area: name;
  font-size: 0.875rem;
  font-weight: 500;
}

.recentProduct {
  grid-area: product;
  font-size: 0.8125rem;
  color: var(--text-muted);
}

.recentStatus {
  grid-area: status;
}

.recentDate {
  grid-area: date;
  font-size: 0.8125rem;
  color: var(--text-muted);
  text-align: right;
}

.viewAll {
  margin-top: var(--sp-4);
}

.empty {
  font-size: 0.875rem;
  color: var(--text-muted);
}

@media (min-width: 768px) {
  .recentLink {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto 7rem;
    grid-template-areas: 'name product status date';
  }
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npx vitest run src/pages/admin/AdminDashboardPage.test.tsx`
Expected: PASS, 6 tests. No stderr output beyond the React Router notices: no `act()` warning and no `ResizeObserver` error.

- [ ] **Step 6: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  315 passed (315)`, `Test Files  63 passed (63)`; build succeeds. (This task: +6 tests, +1 test files.)

New tests (all in `AdminDashboardPage.test.tsx`):
- `shows the four stats, with the new-client trend and no storage "used" figure`
- `omits the new-client trend when there were no clients in the previous 30 days`
- `gives both charts a text equivalent`
- `lists the most recent enquiries, each linking to the enquiries page`
- `shows skeletons while loading`
- `shows an alert when the dashboard fails to load`

Removed tests: none.

- [ ] **Step 7: Check the dashboard in the browser (controller)**

This check is read-only. The dashboard sends only GETs; the guard proves it.
1. Open `http://localhost:5173/admin` signed in as the owner. If the automation browser has no session, ask the owner to sign in; never type a password.
2. Install the write guard with the javascript tool:
   ```js
   (() => {
     if (window.__writeGuard) return 'already installed'
     window.__writeGuard = true
     window.__blocked = []
     const open = XMLHttpRequest.prototype.open
     const send = XMLHttpRequest.prototype.send
     XMLHttpRequest.prototype.open = function (method, url, ...rest) {
       this.__method = String(method).toUpperCase()
       this.__url = String(url)
       return open.call(this, method, url, ...rest)
     }
     XMLHttpRequest.prototype.send = function (body) {
       if (this.__method !== 'GET') {
         window.__blocked.push({ method: this.__method, url: this.__url, body: typeof body === 'string' ? body : null })
         return this.abort()
       }
       return send.call(this, body)
     }
     return 'installed'
   })()
   ```
3. At 1440 px:
   - one `h1` `Dashboard`;
   - four stat cards in one row: `Active products` `n / 15`, `New enquiries`, `New clients (30 days)`, `Storage quota` `n MB`;
   - no "used" and no "Acceptance Rate" anywhere;
   - the donut and the bar chart side by side, with `5 Mar`-style day labels;
   - `Recent enquiries` with at most 5 rows and a `View all` link. No hex colours: the donut slices match the status badges.
4. At 768 px: stats in 2 columns and charts stacked. At 390 px: stats in 1 column, recent rows on two lines, no horizontal scroll.
5. Click one recent enquiry row: the URL becomes `/admin/enquiries`. Go back.
6. Run `window.__blocked.length`. Expected: `0`.

- [ ] **Step 8: Update `CLAUDE.md`**

In the Frontend patterns section, replace:

```
Build typed test values with `makeProduct`, `makeImage` and `makeProducts` from `src/test-fixtures.ts`.
```

with:

```
Build typed test values with `makeProduct`, `makeImage`, `makeProducts` and `makeEnquiry` from `src/test-fixtures.ts`.
```

Then add this bullet immediately before the bullet that starts `- Buttons: use the wrapper`:

```
- Admin dashboard (`pages/admin/AdminDashboardPage`): four vcs-ui `Stat` cards (active / max products, new enquiries, new clients in 30 days with a % trend against the previous 30, storage quota), an enquiries-by-status donut `PieChart`, a 14-day `BarChart` and the 5 most recent enquiries. Each chart is followed by a `.visually-hidden` `<table>` with the same numbers, because vcs-ui charts have no text fallback. Chart colours are passed as `var(--token)` strings, never hex. vcs-ui charts use `ResizeObserver` and set their width in a `requestAnimationFrame`, so a test that renders one stubs both globals (`vi.stubGlobal`, the frame callback run at once) and calls `vi.unstubAllGlobals()` after each test.
```

- [ ] **Step 9: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/pages/admin/AdminDashboardPage.tsx frontend/src/pages/admin/AdminDashboardPage.module.css \
  frontend/src/pages/admin/AdminDashboardPage.test.tsx frontend/src/test-fixtures.ts CLAUDE.md
git commit -F- <<'EOF'
feat: admin dashboard with stat cards, accessible charts and recent enquiries

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 5: Products list

`ProductsPage` loads every product and hands them to one `DataGrid`, which does the search, sort and paging:
- `AdminPageHeader` with title `Products` and an action `ButtonLink` `New product` → `/admin/products/new`. This replaces the grid's `Add Product` primary action.
- **Data:** `fetchAllPages((page, size) => getAdminProducts({ page, page_size: size }), 100)`.
- **Columns:**
  - `Photo`: a 3:4 thumbnail of `primaryImage(product.images)?.thumbnail_url` with `alt=""`, or a placeholder with an `aria-hidden` `ImageOff` icon;
  - `Name`: a real `Link` to `/admin/products/{id}`, the keyboard route into a product. Its click stops propagation so the row's `onRowClick` doesn't navigate a second time;
  - `Category`: the passthrough `category_name`, or `—`;
  - `Price`: `formatPrice`;
  - `Status`: `Active` (success) or `Draft` (default) `Badge`, plus `Featured` (accent).
- **Grid:** `pagination: true`, `pageSize: 25`, `height="auto"`, `rowHeight: 64`, `isLoading` while fetching. `onRowClick` → `/admin/products/{id}`. The row action is Delete, with `labels.deleteRow` `Delete product`. `confirmDelete` keeps the existing copy. On success the row is removed locally and the toasts are unchanged.
- **Deleted:** the external `Pagination`, the `Edit` row action (the name link and row click replace it), the `Eye`/`Star` icon columns, `PageLoader`, and the `.header`, `.title`, `.iconOn`, `.iconOff` and `.pagination` CSS.

**Verified in spike** (`src/__spike_B__`, deleted):
- `DataGrid` has **no** `grid` or `gridcell` roles in 0.31.1. The header is one `role="row"` of `role="columnheader"` divs, and each data row is `role="row"`, with an accessible name made of its text (`getByRole('row', { name: /Blue Dress/ })`). Cells have no role, so query their content with `within(row)`. The facts file's "ARIA grid pattern" is only partly true.
- Without `height="auto"`, jsdom rendered 22 of 25 rows (virtualised). With `height="auto"` it renders all 25, and page 2 of 30 rows renders 5.
- `onRowClick(row)` fires on a `userEvent` click on a cell. Row action buttons don't trigger it.
- Rows have no `tabindex` and no key handler, so a row can't be opened from the keyboard. A focusable control in a cell is needed.
- A `<button>` in a cell whose `onClick` calls `stopPropagation()` does not trigger `onRowClick`.
- `rowActions.onDelete` renders an icon button named `Delete row` in each row, or `labels={{ deleteRow: 'Delete product' }}`. Clicking it opens `role="alertdialog"` named by `confirmDelete.title`, with the message and `Cancel` / `Delete` buttons; `Delete` calls `onDelete(row)`.
- Search is a `searchbox` named `Search rows`. It matches **only** columns with no `type` or `type: 'string'`, and only each column's own `field` value, via `String(row[field])`. `renderCell` output is not searched.
- Sort needs `sortable: true`; a column without it ignores header clicks. A header click cycles asc → desc → none and appends `↑` / `↓` to the header text. There is no `aria-sort`, and headers aren't focusable (a vcs-ui limitation; accepted).
- Pagination renders `1–25 of 30`, `Page 1 of 2` and the buttons `Previous page` / `Next page`.
- `isLoading` renders the header and skeleton rows, but neither the rows nor `emptyMessage`. With `rows={[]}` and no loading, `emptyMessage` text is shown.
- None of this produced stderr output.

**Files:**
- Rewrite: `frontend/src/pages/admin/ProductsPage.tsx`, `frontend/src/pages/admin/ProductsPage.module.css`
- Modify: `frontend/src/pages/admin/ProductsPage.test.tsx` (replace the file; its one test is kept and updated)
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes:
  - `fetchAllPages<T>(fetchPage: (page: number, pageSize: number) => Promise<PaginatedResponse<T>>, pageSize: number): Promise<T[]>` from `frontend/src/api/fetchAllPages.ts` (Task 1). It stops when the collected count reaches `total` or a page is empty.
  - `getAdminProducts(params: { page?: number; page_size?: number }): Promise<PaginatedResponse<Product>>` (filters trimmed in Task 1, B11); `deleteProduct(id: string): Promise<void>`.
  - `AdminPageHeader({ title, description?, actions? })` (Task 2); `ButtonLink`; `formatPrice(price: number): string`; `primaryImage(images: readonly ProductImage[]): ProductImage | undefined`.
  - `makeProduct`, `makeImage` from `src/test-fixtures.ts`.
- Produces: nothing new for other tasks.

- [ ] **Step 1: Write the failing tests**

Replace the whole of `frontend/src/pages/admin/ProductsPage.test.tsx` with the following. The first test is today's `shows empty products state`, updated for the 100-row page size and the exact copy; the other six are new.

```tsx
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { ToastProvider } from '@shehandon/vcs-ui'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { makeImage, makeProduct } from '../../test-fixtures'
import { ProductsPage } from './ProductsPage'

const mockGetAdminProducts = vi.hoisted(() => vi.fn())
const mockDeleteProduct = vi.hoisted(() => vi.fn())

vi.mock('../../api/admin', () => ({
  getAdminProducts: mockGetAdminProducts,
  deleteProduct: mockDeleteProduct,
}))

// The admin list sends each product's primary category name as the passthrough field category_name.
const DRESS = {
  ...makeProduct({
    id: 'p1',
    name: 'Blue Dress',
    price: 49,
    is_featured: true,
    images: [
      makeImage({ id: 'img-2', sort_order: 1, thumbnail_url: 'https://cdn.test/p1-2-thumb.webp' }),
      makeImage({ id: 'img-1', is_primary: true, thumbnail_url: 'https://cdn.test/p1-1-thumb.webp' }),
    ],
  }),
  category_name: 'Dresses',
}
const SCARF = {
  ...makeProduct({ id: 'p2', slug: 'silk-scarf', name: 'Silk Scarf', price: 25.5, is_active: false }),
  category_name: null,
}

function onePage(items: readonly object[]) {
  return { items, total: items.length, page: 1, page_size: 100 }
}

function CurrentPath() {
  return <p>Current path: {useLocation().pathname}</p>
}

function renderPage() {
  render(
    <ToastProvider>
      <MemoryRouter initialEntries={['/admin/products']}>
        <Routes>
          <Route path="/admin/products" element={<ProductsPage />} />
          <Route path="*" element={<CurrentPath />} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  )
}

beforeEach(() => {
  mockGetAdminProducts.mockReset()
  mockDeleteProduct.mockReset()
})

describe('ProductsPage', () => {
  it('shows empty products state', async () => {
    mockGetAdminProducts.mockResolvedValue(onePage([]))
    renderPage()
    expect(await screen.findByText('No products found.')).toBeInTheDocument()
    expect(mockGetAdminProducts).toHaveBeenCalledWith({ page: 1, page_size: 100 })
  })

  it('lists each product with its photo, category, price and status badges', async () => {
    mockGetAdminProducts.mockResolvedValue(onePage([DRESS, SCARF]))
    renderPage()
    const dress = await screen.findByRole('row', { name: /Blue Dress/ })
    expect(screen.getByRole('heading', { level: 1, name: 'Products' })).toBeInTheDocument()
    expect(dress.querySelector('img')).toHaveAttribute('src', 'https://cdn.test/p1-1-thumb.webp')
    expect(within(dress).getByText('Dresses')).toBeInTheDocument()
    expect(within(dress).getByText('€49.00')).toBeInTheDocument()
    expect(within(dress).getByText('Active')).toBeInTheDocument()
    expect(within(dress).getByText('Featured')).toBeInTheDocument()

    const scarf = screen.getByRole('row', { name: /Silk Scarf/ })
    expect(scarf.querySelector('img')).toBeNull()
    expect(within(scarf).getByText('—')).toBeInTheDocument()
    expect(within(scarf).getByText('€25.50')).toBeInTheDocument()
    expect(within(scarf).getByText('Draft')).toBeInTheDocument()
    expect(within(scarf).queryByText('Featured')).not.toBeInTheDocument()
  })

  it('opens a product from its row, and links its name and New product', async () => {
    const user = userEvent.setup()
    mockGetAdminProducts.mockResolvedValue(onePage([DRESS, SCARF]))
    renderPage()
    const dress = await screen.findByRole('row', { name: /Blue Dress/ })
    expect(within(dress).getByRole('link', { name: 'Blue Dress' })).toHaveAttribute('href', '/admin/products/p1')
    expect(screen.getByRole('link', { name: 'New product' })).toHaveAttribute('href', '/admin/products/new')
    await user.click(within(dress).getByText('€49.00'))
    expect(await screen.findByText('Current path: /admin/products/p1')).toBeInTheDocument()
  })

  it('searches products by category name', async () => {
    const user = userEvent.setup()
    mockGetAdminProducts.mockResolvedValue(onePage([DRESS, SCARF]))
    renderPage()
    await screen.findByRole('row', { name: /Blue Dress/ })
    await user.type(screen.getByRole('searchbox', { name: 'Search rows' }), 'dresses')
    await waitFor(() => expect(screen.queryByRole('row', { name: /Silk Scarf/ })).not.toBeInTheDocument())
    expect(screen.getByRole('row', { name: /Blue Dress/ })).toBeInTheDocument()
  })

  it('deletes a product after confirming and removes its row', async () => {
    const user = userEvent.setup()
    mockGetAdminProducts.mockResolvedValue(onePage([DRESS, SCARF]))
    mockDeleteProduct.mockResolvedValue(undefined)
    renderPage()
    const dress = await screen.findByRole('row', { name: /Blue Dress/ })
    await user.click(within(dress).getByRole('button', { name: 'Delete product' }))
    const dialog = screen.getByRole('alertdialog', { name: 'Delete Product' })
    expect(dialog).toHaveTextContent('Delete this product? This cannot be undone.')
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))
    expect(await screen.findByText('Product deleted.')).toBeInTheDocument()
    expect(mockDeleteProduct).toHaveBeenCalledWith('p1')
    expect(screen.queryByRole('row', { name: /Blue Dress/ })).not.toBeInTheDocument()
    expect(screen.getByRole('row', { name: /Silk Scarf/ })).toBeInTheDocument()
  })

  it('keeps the row and shows a toast when the delete fails', async () => {
    const user = userEvent.setup()
    mockGetAdminProducts.mockResolvedValue(onePage([DRESS]))
    mockDeleteProduct.mockRejectedValue(new Error('Network error'))
    renderPage()
    const dress = await screen.findByRole('row', { name: /Blue Dress/ })
    await user.click(within(dress).getByRole('button', { name: 'Delete product' }))
    await user.click(within(screen.getByRole('alertdialog', { name: 'Delete Product' })).getByRole('button', { name: 'Delete' }))
    expect(await screen.findByText('Failed to delete product. Please try again.')).toBeInTheDocument()
    expect(screen.getByRole('row', { name: /Blue Dress/ })).toBeInTheDocument()
  })

  it('shows an alert when the products fail to load', async () => {
    mockGetAdminProducts.mockRejectedValue(new Error('Network error'))
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load products. Please try again.')
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/pages/admin/ProductsPage.test.tsx`
Expected: FAIL, 6 failed and 1 passed. `shows an alert when the products fail to load` already passes, because today's page has that alert. For example:
- `shows empty products state` fails: `getAdminProducts` was called with `{ page: 1, page_size: 20 }`.
- `lists each product…` fails: the row has no thumbnail `img` (there is no Photo column).
- `opens a product from its row…` fails: no link `Blue Dress` (today's name cell is plain text).
- `deletes a product…` fails: no button `Delete product` (today's is `Delete row`).

- [ ] **Step 3: Rewrite the page**

Replace the whole of `frontend/src/pages/admin/ProductsPage.tsx` with:

```tsx
import { useEffect, useState } from 'react'
import type { MouseEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ImageOff } from 'lucide-react'
import { Badge, Box, DataGrid, useToast } from '@shehandon/vcs-ui'
import type { ColumnDef } from '@shehandon/vcs-ui'
import { deleteProduct, getAdminProducts } from '../../api/admin'
import { fetchAllPages } from '../../api/fetchAllPages'
import { AdminPageHeader } from '../../components/admin/AdminPageHeader'
import { ButtonLink } from '../../components/brand/ButtonLink'
import { formatPrice } from '../../components/brand/formatPrice'
import { primaryImage } from '../../components/brand/productImages'
import type { Product } from '../../types'
import styles from './ProductsPage.module.css'

/** GET /admin/products allows at most 100 per page. */
const PAGE_SIZE = 100

// DataGrid's Row type requires a string index signature, which our domain
// types intentionally don't declare. The intersection is structurally true
// (unknown-typed access to any extra key is harmless) — TS just can't see it
// without help, so this cast is a known/documented exception, not a lie.
type ProductRow = Product & Record<string, unknown>

/** The name link navigates itself; stop the click so the row's onRowClick doesn't navigate again. */
function stopRowClick(event: MouseEvent) {
  event.stopPropagation()
}

const columns: ColumnDef<ProductRow>[] = [
  {
    // No such key on the row: the search box reads String(row.photo) as '' and never matches it.
    field: 'photo',
    header: 'Photo',
    width: 72,
    renderCell: (_value, row) => {
      const image = primaryImage(row.images)
      return image ? (
        <img src={image.thumbnail_url} alt="" className={styles.thumb} />
      ) : (
        <span className={styles.thumbPlaceholder}>
          <ImageOff size={16} strokeWidth={1.5} aria-hidden="true" />
        </span>
      )
    },
  },
  {
    field: 'name',
    header: 'Name',
    sortable: true,
    minWidth: 200,
    renderCell: (_value, row) => (
      // Rows have no keyboard handler, so the name is the keyboard route into the product.
      <Link to={`/admin/products/${row.id}`} className={styles.nameLink} onClick={stopRowClick}>
        {row.name}
      </Link>
    ),
  },
  {
    // Passthrough field from GET /admin/products (not on the Product type).
    field: 'category_name',
    header: 'Category',
    sortable: true,
    renderCell: (value) => (typeof value === 'string' && value !== '' ? value : '—'),
  },
  {
    field: 'price',
    header: 'Price',
    type: 'number',
    sortable: true,
    align: 'right',
    width: 112,
    renderCell: (_value, row) => formatPrice(row.price),
  },
  {
    field: 'is_active',
    header: 'Status',
    type: 'boolean',
    sortable: true,
    minWidth: 168,
    renderCell: (_value, row) => (
      <span className={styles.badges}>
        <Badge variant="subtle" color={row.is_active ? 'success' : 'default'}>
          {row.is_active ? 'Active' : 'Draft'}
        </Badge>
        {row.is_featured && (
          <Badge variant="subtle" color="accent">
            Featured
          </Badge>
        )}
      </span>
    ),
  },
]

/** Every product in one grid with search, sort and paging; a row opens the product form. Route: /admin/products. */
export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()
  const navigate = useNavigate()

  useEffect(() => {
    fetchAllPages((page, pageSize) => getAdminProducts({ page, page_size: pageSize }), PAGE_SIZE)
      .then(setProducts)
      .catch(() => setError('Failed to load products. Please try again.'))
      .finally(() => setLoading(false))
  }, [])

  async function handleDelete(product: ProductRow) {
    try {
      await deleteProduct(product.id)
      setProducts((prev) => prev.filter((p) => p.id !== product.id))
      toast({ title: 'Product deleted.', variant: 'success' })
    } catch {
      toast({ title: 'Failed to delete product. Please try again.', variant: 'danger' })
    }
  }

  return (
    <Box px={{ base: '4', md: '8' }} py={{ base: '6', md: '12' }}>
      <AdminPageHeader title="Products" actions={<ButtonLink to="/admin/products/new">New product</ButtonLink>} />
      {error ? (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      ) : (
        <DataGrid<ProductRow>
          rows={products as ProductRow[]}
          columns={columns}
          height="auto"
          isLoading={loading}
          labels={{ deleteRow: 'Delete product' }}
          options={{
            pagination: true,
            pageSize: 25,
            rowHeight: 64,
            emptyMessage: 'No products found.',
            onRowClick: (row) => navigate(`/admin/products/${row.id}`),
            rowActions: { onDelete: (row) => void handleDelete(row) },
            confirmDelete: {
              title: 'Delete Product',
              message: 'Delete this product? This cannot be undone.',
              confirmLabel: 'Delete',
            },
          }}
        />
      )}
    </Box>
  )
}
```

Replace the whole of `frontend/src/pages/admin/ProductsPage.module.css` with:

```css
/* Products list. The grid, search, sort and paging are vcs-ui DataGrid; this styles the cell
   content it renders and the load error. */
.error {
  font-size: 0.8125rem;
  color: var(--danger);
}

/* 3:4 thumbnail, square-cornered like all product imagery. */
.thumb {
  display: block;
  width: 2.25rem;
  aspect-ratio: 3 / 4;
  object-fit: cover;
}

.thumbPlaceholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  aspect-ratio: 3 / 4;
  border: 1px solid var(--border);
  background: var(--bg-subtle);
  color: var(--text-muted);
}

.nameLink {
  font-weight: 500;
  color: var(--text);
  text-decoration: none;
}

.nameLink:hover,
.nameLink:focus-visible {
  text-decoration: underline;
}

.badges {
  display: inline-flex;
  flex-wrap: wrap;
  gap: var(--sp-1);
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/pages/admin/ProductsPage.test.tsx`
Expected: PASS, 7 tests. No stderr output beyond the React Router notices.

- [ ] **Step 5: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  321 passed (321)`, `Test Files  63 passed (63)`; build succeeds. (This task: +6 tests, +0 test files.)

Tests in `ProductsPage.test.tsx`:
- Kept and updated: `shows empty products state`. It now also asserts the `{ page: 1, page_size: 100 }` call and the exact `No products found.` copy.
- New:
  - `lists each product with its photo, category, price and status badges`
  - `opens a product from its row, and links its name and New product`
  - `searches products by category name`
  - `deletes a product after confirming and removes its row`
  - `keeps the row and shows a toast when the delete fails`
  - `shows an alert when the products fail to load`
- Removed: none.

- [ ] **Step 6: Check the products list in the browser (controller)**

This check is read-only. The one write flow, Delete, is checked only behind the write guard.
1. Open `http://localhost:5173/admin/products` signed in. If the automation browser has no session, ask the owner to sign in; never type a password.
2. Install the write guard with the javascript tool:
   ```js
   (() => {
     if (window.__writeGuard) return 'already installed'
     window.__writeGuard = true
     window.__blocked = []
     const open = XMLHttpRequest.prototype.open
     const send = XMLHttpRequest.prototype.send
     XMLHttpRequest.prototype.open = function (method, url, ...rest) {
       this.__method = String(method).toUpperCase()
       this.__url = String(url)
       return open.call(this, method, url, ...rest)
     }
     XMLHttpRequest.prototype.send = function (body) {
       if (this.__method !== 'GET') {
         window.__blocked.push({ method: this.__method, url: this.__url, body: typeof body === 'string' ? body : null })
         return this.abort()
       }
       return send.call(this, body)
     }
     return 'installed'
   })()
   ```
3. At 1440 px:
   - one `h1` `Products` with `New product` on the right;
   - the columns Photo, Name, Category, Price, Status and Actions;
   - square 3:4 thumbnails (or the placeholder);
   - `—` for a product without a category;
   - `Active` / `Draft` badges, and `Featured` where set;
   - the footer reads `1–n of n` for all products (≤ 25, so one page).
4. Check the `Featured` badge contrast with the javascript tool:
   ```js
   (() => {
     const badge = [...document.querySelectorAll('[role="row"] span')].find((el) => el.textContent === 'Featured')
     if (!badge) return 'no featured product'
     const rgb = (c) => c.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number)
     const lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0)
     let bgEl = badge
     while (bgEl && getComputedStyle(bgEl).backgroundColor.match(/rgba\(.*, 0\)|transparent/)) bgEl = bgEl.parentElement
     const [a, b] = [lum(rgb(getComputedStyle(badge).color)), lum(rgb(getComputedStyle(bgEl).backgroundColor))].sort((x, y) => y - x)
     return ((a + 0.05) / (b + 0.05)).toFixed(2)
   })()
   ```
   Expected: ≥ 4.5. If it is lower, stop and report.
5. Type part of a category name into `Search…`: only matching rows remain. Clear it. Click the `Price` header: `Price↑`, ascending. Click again: `Price↓`.
6. Press Tab until a product name link is focused and press Enter: the URL becomes `/admin/products/{id}` and the form loads. **Don't save.** Go back. Click a row's price cell: same result. Go back, then re-run step 2, since the guard survives SPA navigation but not a reload.
7. Delete flow, behind the guard:
   - Run `window.__writeGuard === true` and confirm it returns `true`. If not, stop.
   - Click a row's `Delete product` button. The dialog `Delete Product` reads `Delete this product? This cannot be undone.`.
   - Click `Delete`. Expected: the toast `Failed to delete product. Please try again.`, and the row stays.
   - Run `window.__blocked`. Expected: exactly one `{ method: 'DELETE', url: '/admin/products/<that id>' }`.
8. At 768 and 390 px, run `document.documentElement.scrollWidth <= window.innerWidth`. Expected: `true`, so the page body never scrolls sideways; the grid may scroll inside its own card. If it returns `false`, stop and report.
9. Run `window.__blocked.length`. Expected: `1` (only the guarded DELETE from step 7).

- [ ] **Step 7: Update `CLAUDE.md`**

Add this bullet immediately before the bullet that starts `- Buttons: use the wrapper`:

```
- Admin lists (`ProductsPage`) load every row with `api/fetchAllPages.ts` and let one vcs-ui `DataGrid` search, sort and page on the client (`options.pagination: true`, `pageSize: 25`, `height="auto"` so every row on the page renders). The grid's search only matches columns with no `type` or `type: 'string'`, reading each column's own `field` (never `renderCell` output), and a column sorts only with `sortable: true`. Grid rows have no keyboard handler, so the primary cell holds a real link or button whose click calls `stopPropagation()` (otherwise `onRowClick` fires as well). Row actions are icon buttons named by their label (`labels.deleteRow` renames the trash button), and `confirmDelete` opens the grid's own `alertdialog`. DataGrid rows need a string index signature, hence `Product & Record<string, unknown>` row types. The grid has no `grid`/`gridcell` roles: tests query `getByRole('row', { name: /…/ })`, then `within(row)`, and the search box is `getByRole('searchbox', { name: 'Search rows' })`.
```

- [ ] **Step 8: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/pages/admin/ProductsPage.tsx frontend/src/pages/admin/ProductsPage.module.css \
  frontend/src/pages/admin/ProductsPage.test.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: admin products list loads every product into a searchable, sortable DataGrid

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 6: Enquiries list and drawer

`EnquiriesPage` loads every enquiry, filters by status on the client, and opens one enquiry in a drawer:
- `AdminPageHeader` with title `Enquiries`.
- **Data:** `fetchAllPages((page, size) => getAdminEnquiries({ page, page_size: size, order_by: 'created_at', order_dir: 'desc' }), 500)`.
- **Status filter:** a vcs-ui `Select` labelled `Status` above the grid, with options `All` / `New` / `Read` / `Accepted` / `Rejected`.
- **DataGrid** (`pagination: true`, `pageSize: 25`, `height="auto"`, `rowHeight: 72`, `isLoading`, `emptyMessage` `No enquiries found.`). Columns:
  - `Product`: a 3:4 thumbnail and the product name, or `General enquiry`;
  - `Customer`: a name button, `aria-label` `View enquiry from {name}`, over the email;
  - `Size / colour`: `M / Blue`, or `—`;
  - `Status`: a `Badge` via `ENQUIRY_STATUS_DISPLAY`;
  - `Date`: `formatEnquiryDate`.
  The combined cells get derived row fields (`product`, `customer`, `details`), so the grid can search and sort them.
- **Row click**, or the customer button (the keyboard route), opens the new `pages/admin/EnquiryDetailDrawer`: vcs-ui `Drawer`, `side="right"`, `title="Enquiry"`, `useDrawerFocus`, `fullScreen={useIsBelowMd()}`. It shows:
  - the product thumbnail, and the name linking to `/shop/{slug}` in a new tab (or `General enquiry`);
  - the status badge;
  - customer, email (`mailto:`) and phone (`tel:`);
  - size, colour, quantity and date;
  - the full `Message`, and the `Rejection reason` when there is one;
  - for `new` / `read` enquiries, the actions `Mark read` (new only), `Accept` and `Reject`. `Reject` reveals a `Textarea` `Reason` (helper `Optional`) with `Cancel` and `Confirm rejection`. Accepted and rejected enquiries have no actions, as today.
- **Updates:** each action calls `updateEnquiryStatus(id, status, reason?)`, with the trimmed reason or `undefined`. On success the page replaces the row and **keeps the listed product fields (B13 merge)**, so the grid and the drawer both update. On failure the drawer shows `role="alert"` `Failed to update enquiry. Please try again.`.
- **Load error:** `role="alert"` `Failed to load enquiries. Please try again.`.
- **Deleted:**
  - `SortHeader`, the external `Pagination` and the debounced server search `Input`;
  - the `[class*="topBar"]` selector (B10), the result-count line and the reject `Modal`;
  - `STATUS_LABEL`, `shortenName`, `formatDate`, `EnquiryActions`, `ProductDetails`, and every rule of the old CSS module.

**Owner-visible changes:**
- The message moves from a grid column into the drawer.
- Dates read `5 Mar 2026` instead of `2026-03-05`.
- A rejection reason is optional (P4-6; the API accepts none).
- The grid's own search replaces the server search box.

**Verified in spike** (`src/__spike_B__`, deleted). The DataGrid facts from Task 5 apply here too. In addition:
- vcs-ui `Select` with `label="Status"` is `getByRole('combobox', { name: 'Status' })`. Clicking it lists `role="option"` items, and clicking one calls `onChange(value)`.
- With `value=""` the trigger shows the placeholder `Select…` instead of the `All` option, so the "all" option's value is `'all'`.
- Changing the `rows` prop (the status filter) keeps the grid's search text and filters the new rows by it.
- A `<button>` in a cell **with no click handler** opens the row: both a mouse click and `Enter` on the focused button bubble to the row's `onClick`, which calls `onRowClick`.
- `columns` is a module-level constant, so the grid never receives a new column array on re-render.
- A `Drawer` opened from a grid row gets focus through `useDrawerFocus`. After `Escape` it is removed, and focus returns to the focused trigger button.
- The `Drawer` title renders as an `h2`, so the drawer's section headings are `h3`.
- jsdom's accessible-name computation drops the space before the `.visually-hidden` " (opens in a new tab)" span, giving `Blue Dress(opens in a new tab)`, so tests match the link with `/^Blue Dress/`.
- `toHaveBeenCalledWith('e1', 'read', undefined)` matches the call `updateEnquiryStatus(id, status, undefined)`.
- The planned tests were run against this task's code with stubbed Task 1 and Task 2 modules: 10 passed, no stderr, `tsc` clean. Against today's page, 9 fail and 1 passes (the load-error alert).

**Files:**
- Rewrite: `frontend/src/pages/admin/EnquiriesPage.tsx`, `frontend/src/pages/admin/EnquiriesPage.module.css`
- Create: `frontend/src/pages/admin/EnquiryDetailDrawer.tsx`, `frontend/src/pages/admin/EnquiryDetailDrawer.module.css`, `frontend/src/pages/admin/EnquiriesPage.test.tsx`
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes:
  - `fetchAllPages<T>(fetchPage: (page: number, pageSize: number) => Promise<PaginatedResponse<T>>, pageSize: number): Promise<T[]>` (Task 1).
  - `getAdminEnquiries(params: { page?; page_size?; status?; search?; order_by?; order_dir? }): Promise<PaginatedResponse<Enquiry>>` and `updateEnquiryStatus(id: string, status: string, rejection_reason?: string): Promise<Enquiry>` (`api/enquiries.ts`, unchanged). The PATCH response has no product fields; they parse as `null`.
  - `AdminPageHeader({ title, description?, actions? })` (Task 2).
  - `ENQUIRY_STATUS_DISPLAY`, `formatEnquiryDate`; `useDrawerFocus(open)`; `useIsBelowMd()`; `Button` (`components/ui/Button`).
  - `makeEnquiry(overrides?: Partial<Enquiry>): Enquiry` (Task 4).
- Produces: `EnquiryDetailDrawer({ open: boolean; enquiry: Enquiry | null; onClose: () => void; onUpdated: (updated: Enquiry) => void })` in `frontend/src/pages/admin/EnquiryDetailDrawer.tsx`, used only by `EnquiriesPage`.

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/pages/admin/EnquiriesPage.test.tsx`:

```tsx
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { makeEnquiry } from '../../test-fixtures'
import type { Enquiry } from '../../types'
import { EnquiriesPage } from './EnquiriesPage'

const mockGetAdminEnquiries = vi.hoisted(() => vi.fn())
const mockUpdateEnquiryStatus = vi.hoisted(() => vi.fn())

vi.mock('../../api/enquiries', () => ({
  getAdminEnquiries: mockGetAdminEnquiries,
  updateEnquiryStatus: mockUpdateEnquiryStatus,
}))

const ADA = makeEnquiry({ message: 'Is this available in M?\nI would like two, in Blue.', quantity: 2 })
const GRACE = makeEnquiry({
  id: 'e2',
  name: 'Grace Hopper',
  email: 'grace@example.com',
  phone: '',
  product_id: null,
  product_name: null,
  product_slug: null,
  product_thumbnail_url: null,
  size: '',
  color: '',
  message: 'Do you ship to Rome?',
  status: 'accepted',
  created_at: '2026-03-04T09:00:00Z',
})

/** What PATCH /admin/enquiries/:id returns: no product fields, so they parse as null (B13). */
function patched(enquiry: Enquiry, changes: Partial<Enquiry>): Enquiry {
  return { ...enquiry, product_name: null, product_slug: null, product_thumbnail_url: null, ...changes }
}

type User = ReturnType<typeof userEvent.setup>

function renderPage() {
  render(<EnquiriesPage />)
}

async function openAda(user: User) {
  await user.click(await screen.findByRole('button', { name: 'View enquiry from Ada Lovelace' }))
  const drawer = screen.getByRole('dialog', { name: 'Enquiry' })
  await waitFor(() => expect(drawer).toHaveFocus())
  return drawer
}

async function closeDrawer(user: User) {
  await user.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
}

beforeEach(() => {
  mockGetAdminEnquiries.mockReset()
  mockUpdateEnquiryStatus.mockReset()
  mockGetAdminEnquiries.mockResolvedValue({ items: [ADA, GRACE], total: 2, page: 1, page_size: 500 })
})

describe('EnquiriesPage', () => {
  it('loads every enquiry newest first and lists product, customer, size / colour, status and date', async () => {
    renderPage()
    const ada = await screen.findByRole('row', { name: /ada@example.com/ })
    expect(mockGetAdminEnquiries).toHaveBeenCalledWith({ page: 1, page_size: 500, order_by: 'created_at', order_dir: 'desc' })
    expect(screen.getByRole('heading', { level: 1, name: 'Enquiries' })).toBeInTheDocument()
    expect(ada.querySelector('img')).toHaveAttribute('src', 'https://cdn.test/p1-1.webp')
    expect(within(ada).getByText('Blue Dress')).toBeInTheDocument()
    expect(within(ada).getByText('M / Blue')).toBeInTheDocument()
    expect(within(ada).getByText('New')).toBeInTheDocument()
    expect(within(ada).getByText('5 Mar 2026')).toBeInTheDocument()

    const grace = screen.getByRole('row', { name: /grace@example.com/ })
    expect(within(grace).getByText('General enquiry')).toBeInTheDocument()
    expect(within(grace).getByText('—')).toBeInTheDocument()
    expect(within(grace).getByText('Accepted')).toBeInTheDocument()
    expect(within(grace).getByText('4 Mar 2026')).toBeInTheDocument()
    expect(screen.queryByText('Do you ship to Rome?')).not.toBeInTheDocument()
  })

  it('filters the rows by status', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('row', { name: /ada@example.com/ })
    await user.click(screen.getByRole('combobox', { name: 'Status' }))
    await user.click(screen.getByRole('option', { name: 'Accepted' }))
    expect(screen.queryByRole('row', { name: /ada@example.com/ })).not.toBeInTheDocument()
    expect(screen.getByRole('row', { name: /grace@example.com/ })).toBeInTheDocument()
    await user.click(screen.getByRole('combobox', { name: 'Status' }))
    await user.click(screen.getByRole('option', { name: 'All' }))
    expect(screen.getByRole('row', { name: /ada@example.com/ })).toBeInTheDocument()
  })

  it('opens the enquiry in a drawer from a row click, with the full message and contact details', async () => {
    const user = userEvent.setup()
    renderPage()
    const ada = await screen.findByRole('row', { name: /ada@example.com/ })
    await user.click(within(ada).getByText('5 Mar 2026'))
    const drawer = screen.getByRole('dialog', { name: 'Enquiry' })
    await waitFor(() => expect(drawer).toHaveFocus())
    expect(within(drawer).getByRole('link', { name: /^Blue Dress/ })).toHaveAttribute('href', '/shop/blue-dress')
    expect(within(drawer).getByText('Is this available in M? I would like two, in Blue.')).toBeInTheDocument()
    expect(within(drawer).getByRole('link', { name: 'ada@example.com' })).toHaveAttribute('href', 'mailto:ada@example.com')
    expect(within(drawer).getByRole('link', { name: '+39 111' })).toHaveAttribute('href', 'tel:+39111')
    expect(within(drawer).getByText('Quantity').nextElementSibling).toHaveTextContent('2')
    expect(within(drawer).getByText('Colour').nextElementSibling).toHaveTextContent('Blue')
    expect(within(drawer).getByRole('button', { name: 'Mark read' })).toBeInTheDocument()
    expect(within(drawer).getByRole('button', { name: 'Accept' })).toBeInTheDocument()
    expect(within(drawer).getByRole('button', { name: 'Reject' })).toBeInTheDocument()
  })

  it('opens a decided enquiry from the keyboard, without status actions, and returns focus on close', async () => {
    const user = userEvent.setup()
    renderPage()
    const trigger = await screen.findByRole('button', { name: 'View enquiry from Grace Hopper' })
    trigger.focus()
    await user.keyboard('{Enter}')
    const drawer = screen.getByRole('dialog', { name: 'Enquiry' })
    await waitFor(() => expect(drawer).toHaveFocus())
    expect(within(drawer).getByText('General enquiry')).toBeInTheDocument()
    expect(within(drawer).getByText('Do you ship to Rome?')).toBeInTheDocument()
    expect(within(drawer).queryByRole('button', { name: 'Accept' })).not.toBeInTheDocument()
    await closeDrawer(user)
    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it('marks a new enquiry read and keeps its product fields (B13)', async () => {
    const user = userEvent.setup()
    mockUpdateEnquiryStatus.mockResolvedValue(patched(ADA, { status: 'read' }))
    renderPage()
    const drawer = await openAda(user)
    await user.click(within(drawer).getByRole('button', { name: 'Mark read' }))
    expect(await within(drawer).findByText('Read')).toBeInTheDocument()
    expect(mockUpdateEnquiryStatus).toHaveBeenCalledWith('e1', 'read', undefined)
    expect(within(drawer).queryByRole('button', { name: 'Mark read' })).not.toBeInTheDocument()
    expect(within(drawer).getByRole('link', { name: /^Blue Dress/ })).toBeInTheDocument()
    await closeDrawer(user)
    const ada = screen.getByRole('row', { name: /ada@example.com/ })
    expect(within(ada).getByText('Blue Dress')).toBeInTheDocument()
    expect(within(ada).getByText('Read')).toBeInTheDocument()
  })

  it('accepts an enquiry, after which it has no status actions', async () => {
    const user = userEvent.setup()
    mockUpdateEnquiryStatus.mockResolvedValue(patched(ADA, { status: 'accepted' }))
    renderPage()
    const drawer = await openAda(user)
    await user.click(within(drawer).getByRole('button', { name: 'Accept' }))
    expect(await within(drawer).findByText('Accepted')).toBeInTheDocument()
    expect(mockUpdateEnquiryStatus).toHaveBeenCalledWith('e1', 'accepted', undefined)
    expect(within(drawer).queryByRole('button', { name: 'Accept' })).not.toBeInTheDocument()
    expect(within(drawer).queryByRole('button', { name: 'Reject' })).not.toBeInTheDocument()
  })

  it('rejects with a reason, which the drawer then shows', async () => {
    const user = userEvent.setup()
    mockUpdateEnquiryStatus.mockResolvedValue(patched(ADA, { status: 'rejected', rejection_reason: 'Sold out in M.' }))
    renderPage()
    const drawer = await openAda(user)
    await user.click(within(drawer).getByRole('button', { name: 'Reject' }))
    await user.type(within(drawer).getByRole('textbox', { name: 'Reason' }), '  Sold out in M. ')
    await user.click(within(drawer).getByRole('button', { name: 'Confirm rejection' }))
    expect(await within(drawer).findByText('Sold out in M.')).toBeInTheDocument()
    expect(mockUpdateEnquiryStatus).toHaveBeenCalledWith('e1', 'rejected', 'Sold out in M.')
    expect(within(drawer).getByText('Rejected')).toBeInTheDocument()
    expect(within(drawer).queryByRole('textbox', { name: 'Reason' })).not.toBeInTheDocument()
  })

  it('rejects without a reason', async () => {
    const user = userEvent.setup()
    mockUpdateEnquiryStatus.mockResolvedValue(patched(ADA, { status: 'rejected' }))
    renderPage()
    const drawer = await openAda(user)
    await user.click(within(drawer).getByRole('button', { name: 'Reject' }))
    await user.click(within(drawer).getByRole('button', { name: 'Confirm rejection' }))
    expect(await within(drawer).findByText('Rejected')).toBeInTheDocument()
    expect(mockUpdateEnquiryStatus).toHaveBeenCalledWith('e1', 'rejected', undefined)
    expect(within(drawer).queryByText('Rejection reason')).not.toBeInTheDocument()
  })

  it('shows an inline alert in the drawer when a status update fails', async () => {
    const user = userEvent.setup()
    mockUpdateEnquiryStatus.mockRejectedValue(new Error('Network error'))
    renderPage()
    const drawer = await openAda(user)
    await user.click(within(drawer).getByRole('button', { name: 'Accept' }))
    expect(await within(drawer).findByRole('alert')).toHaveTextContent('Failed to update enquiry. Please try again.')
    expect(within(drawer).getByText('New')).toBeInTheDocument()
    expect(within(drawer).getByRole('button', { name: 'Accept' })).toBeEnabled()
  })

  it('shows an alert when the enquiries fail to load', async () => {
    mockGetAdminEnquiries.mockRejectedValue(new Error('Network error'))
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load enquiries. Please try again.')
    expect(screen.queryByRole('combobox', { name: 'Status' })).not.toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/pages/admin/EnquiriesPage.test.tsx`
Expected: FAIL, 9 failed and 1 passed. `shows an alert when the enquiries fail to load` already passes, because today's page has that alert. For example:
- `loads every enquiry…` fails: `getAdminEnquiries` was called with `{ page: 1, page_size: 20, … }`.
- `filters the rows by status` fails: no combobox `Status` (today's select is labelled `Filter by status`).
- `opens a decided enquiry from the keyboard…` fails: no button `View enquiry from Grace Hopper`.

- [ ] **Step 3: Create the enquiry drawer**

Create `frontend/src/pages/admin/EnquiryDetailDrawer.tsx`:

```tsx
import { useState } from 'react'
import { Badge, Drawer, Stack, Textarea } from '@shehandon/vcs-ui'
import { updateEnquiryStatus } from '../../api/enquiries'
import { Button } from '../../components/ui/Button'
import { useDrawerFocus } from '../../hooks/useDrawerFocus'
import { useIsBelowMd } from '../../hooks/useMediaQuery'
import type { Enquiry, EnquiryStatus } from '../../types'
import { ENQUIRY_STATUS_DISPLAY, formatEnquiryDate } from '../account/enquiryDisplay'
import styles from './EnquiryDetailDrawer.module.css'

interface Props {
  readonly open: boolean
  /** The enquiry to show. The page keeps it set while the drawer closes, so the panel doesn't empty mid-animation. */
  readonly enquiry: Enquiry | null
  readonly onClose: () => void
  /** Receives the API's response after a status change. */
  readonly onUpdated: (updated: Enquiry) => void
}

/** One enquiry in full (product, customer, message) with its status actions. */
export function EnquiryDetailDrawer({ open, enquiry, onClose, onUpdated }: Props) {
  const panelRef = useDrawerFocus(open)
  const fullScreen = useIsBelowMd()
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handleClose() {
    setRejecting(false)
    setReason('')
    setError(null)
    onClose()
  }

  async function changeStatus(status: EnquiryStatus, rejectionReason?: string) {
    if (!enquiry) return
    setBusy(true)
    setError(null)
    try {
      onUpdated(await updateEnquiryStatus(enquiry.id, status, rejectionReason))
      setRejecting(false)
      setReason('')
    } catch {
      setError('Failed to update enquiry. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Drawer ref={panelRef} open={open} onClose={handleClose} side="right" title="Enquiry" fullScreen={fullScreen}>
      {enquiry && (
        <div className={styles.body}>
          <EnquiryProduct enquiry={enquiry} />

          <dl className={styles.details}>
            <div>
              <dt>Customer</dt>
              <dd>{enquiry.name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>
                <a href={`mailto:${enquiry.email}`}>{enquiry.email}</a>
              </dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{enquiry.phone ? <a href={`tel:${enquiry.phone.replace(/\s+/g, '')}`}>{enquiry.phone}</a> : '—'}</dd>
            </div>
            <div>
              <dt>Size</dt>
              <dd>{enquiry.size || '—'}</dd>
            </div>
            <div>
              <dt>Colour</dt>
              <dd>{enquiry.color || '—'}</dd>
            </div>
            <div>
              <dt>Quantity</dt>
              <dd>{enquiry.quantity}</dd>
            </div>
            <div>
              <dt>Date</dt>
              <dd>{formatEnquiryDate(enquiry.created_at)}</dd>
            </div>
          </dl>

          <section>
            <h3 className={styles.blockTitle}>Message</h3>
            <p className={styles.text}>{enquiry.message || '—'}</p>
          </section>

          {enquiry.rejection_reason && (
            <section>
              <h3 className={styles.blockTitle}>Rejection reason</h3>
              <p className={styles.text}>{enquiry.rejection_reason}</p>
            </section>
          )}

          {error && (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          )}

          {/* Accepted and rejected are final: like today, they get no actions. */}
          {(enquiry.status === 'new' || enquiry.status === 'read') &&
            (rejecting ? (
              <div className={styles.reject}>
                <Textarea
                  label="Reason"
                  helperText="Optional"
                  value={reason}
                  rows={3}
                  autoFocus
                  disabled={busy}
                  onChange={(e) => setReason(e.target.value)}
                />
                <Stack direction="row" gap="2" justify="end" wrap>
                  <Button variant="secondary" size="sm" disabled={busy} onClick={() => setRejecting(false)}>
                    Cancel
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    loading={busy}
                    onClick={() => void changeStatus('rejected', reason.trim() || undefined)}
                  >
                    Confirm rejection
                  </Button>
                </Stack>
              </div>
            ) : (
              <Stack direction="row" gap="2" wrap>
                {enquiry.status === 'new' && (
                  <Button variant="secondary" size="sm" disabled={busy} onClick={() => void changeStatus('read')}>
                    Mark read
                  </Button>
                )}
                <Button variant="primary" size="sm" disabled={busy} onClick={() => void changeStatus('accepted')}>
                  Accept
                </Button>
                <Button variant="danger" size="sm" disabled={busy} onClick={() => setRejecting(true)}>
                  Reject
                </Button>
              </Stack>
            ))}
        </div>
      )}
    </Drawer>
  )
}

function EnquiryProduct({ enquiry }: { readonly enquiry: Enquiry }) {
  const status = ENQUIRY_STATUS_DISPLAY[enquiry.status]
  let name = <p className={styles.productName}>General enquiry</p>
  if (enquiry.product_name && enquiry.product_slug) {
    name = (
      <a href={`/shop/${enquiry.product_slug}`} target="_blank" rel="noopener noreferrer" className={styles.productName}>
        {enquiry.product_name}
        <span className="visually-hidden"> (opens in a new tab)</span>
      </a>
    )
  } else if (enquiry.product_name) {
    name = <p className={styles.productName}>{enquiry.product_name}</p>
  }

  return (
    <div className={styles.product}>
      {enquiry.product_thumbnail_url && <img src={enquiry.product_thumbnail_url} alt="" className={styles.thumb} />}
      <div className={styles.productInfo}>
        {name}
        <Badge variant="subtle" color={status.color}>
          {status.label}
        </Badge>
      </div>
    </div>
  )
}
```

Create `frontend/src/pages/admin/EnquiryDetailDrawer.module.css`:

```css
/* Enquiry drawer body: product, contact details, the full message and the status actions. */
.body {
  display: flex;
  flex-direction: column;
  gap: var(--sp-6);
}

.product {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-4);
}

/* 3:4 thumbnail, square-cornered like all product imagery. */
.thumb {
  flex-shrink: 0;
  width: 4.5rem;
  aspect-ratio: 3 / 4;
  object-fit: cover;
}

.productInfo {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--sp-2);
  min-width: 0;
}

.productName {
  font-family: var(--font-display);
  font-size: 1.375rem;
  font-weight: 400;
  color: var(--text);
  text-decoration: none;
  overflow-wrap: anywhere;
}

a.productName:hover,
a.productName:focus-visible {
  text-decoration: underline;
}

.details {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: var(--sp-2) var(--sp-4);
  margin: 0;
  font-size: 0.875rem;
}

.details div {
  display: contents;
}

.details dt {
  color: var(--text-muted);
}

.details dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.details a {
  color: var(--text);
}

.blockTitle {
  margin-bottom: var(--sp-2);
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  color: var(--text-muted);
}

/* The customer's own line breaks are kept. */
.text {
  font-size: 0.875rem;
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.error {
  font-size: 0.8125rem;
  color: var(--danger);
}

.reject {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
```

- [ ] **Step 4: Rewrite the page**

Replace the whole of `frontend/src/pages/admin/EnquiriesPage.tsx` with:

```tsx
import { useEffect, useMemo, useState } from 'react'
import { Badge, Box, DataGrid, Select } from '@shehandon/vcs-ui'
import type { ColumnDef } from '@shehandon/vcs-ui'
import { getAdminEnquiries } from '../../api/enquiries'
import { fetchAllPages } from '../../api/fetchAllPages'
import { AdminPageHeader } from '../../components/admin/AdminPageHeader'
import type { Enquiry, EnquiryStatus } from '../../types'
import { ENQUIRY_STATUS_DISPLAY, formatEnquiryDate } from '../account/enquiryDisplay'
import { EnquiryDetailDrawer } from './EnquiryDetailDrawer'
import styles from './EnquiriesPage.module.css'

/** GET /admin/enquiries allows at most 500 per page. */
const PAGE_SIZE = 500

type StatusFilter = EnquiryStatus | 'all'

const STATUS_FILTERS: readonly StatusFilter[] = ['all', 'new', 'read', 'accepted', 'rejected']

const STATUS_OPTIONS = STATUS_FILTERS.map((value) => ({
  value,
  label: value === 'all' ? 'All' : ENQUIRY_STATUS_DISPLAY[value].label,
}))

function isStatusFilter(value: unknown): value is StatusFilter {
  return STATUS_FILTERS.some((filter) => filter === value)
}

/**
 * A grid row: the enquiry plus the text its combined cells show. DataGrid searches and sorts
 * a column by its own field only, so those cells get fields of their own.
 */
type EnquiryRow = Enquiry &
  Record<string, unknown> & {
    readonly product: string
    readonly customer: string
    readonly details: string
  }

function toRow(enquiry: Enquiry): EnquiryRow {
  return {
    ...enquiry,
    product: enquiry.product_name ?? 'General enquiry',
    customer: `${enquiry.name} ${enquiry.email}`,
    details: [enquiry.size, enquiry.color].filter(Boolean).join(' / '),
  }
}

const columns: ColumnDef<EnquiryRow>[] = [
  {
    field: 'product',
    header: 'Product',
    sortable: true,
    minWidth: 220,
    renderCell: (_value, row) => (
      <span className={styles.productCell}>
        {row.product_thumbnail_url ? (
          <img src={row.product_thumbnail_url} alt="" className={styles.thumb} />
        ) : (
          <span className={styles.thumbPlaceholder} aria-hidden="true" />
        )}
        <span className={row.product_name ? styles.productName : styles.generalEnquiry}>{row.product}</span>
      </span>
    ),
  },
  {
    field: 'customer',
    header: 'Customer',
    sortable: true,
    minWidth: 220,
    renderCell: (_value, row) => (
      <span className={styles.customerCell}>
        {/* No click handler: the click bubbles to the row, whose onRowClick opens the drawer.
            Rows have no keyboard handler, so this button is the keyboard route in. */}
        <button type="button" className={styles.customerButton} aria-label={`View enquiry from ${row.name}`}>
          {row.name}
        </button>
        <span className={styles.email}>{row.email}</span>
      </span>
    ),
  },
  {
    field: 'details',
    header: 'Size / colour',
    minWidth: 140,
    renderCell: (_value, row) => row.details || '—',
  },
  {
    field: 'status',
    header: 'Status',
    sortable: true,
    width: 128,
    renderCell: (_value, row) => (
      <Badge variant="subtle" color={ENQUIRY_STATUS_DISPLAY[row.status].color}>
        {ENQUIRY_STATUS_DISPLAY[row.status].label}
      </Badge>
    ),
  },
  {
    field: 'created_at',
    header: 'Date',
    type: 'date',
    sortable: true,
    width: 128,
    renderCell: (_value, row) => formatEnquiryDate(row.created_at),
  },
]

/** Every enquiry in one grid with a status filter; a row opens the enquiry drawer. Route: /admin/enquiries. */
export function EnquiriesPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    fetchAllPages(
      (page, pageSize) => getAdminEnquiries({ page, page_size: pageSize, order_by: 'created_at', order_dir: 'desc' }),
      PAGE_SIZE,
    )
      .then(setEnquiries)
      .catch(() => setLoadError('Failed to load enquiries. Please try again.'))
      .finally(() => setLoading(false))
  }, [])

  const rows = useMemo(
    () => enquiries.filter((e) => statusFilter === 'all' || e.status === statusFilter).map(toRow),
    [enquiries, statusFilter],
  )
  const selected = enquiries.find((e) => e.id === selectedId) ?? null

  function openEnquiry(row: EnquiryRow) {
    setSelectedId(row.id)
    setDrawerOpen(true)
  }

  function handleUpdated(updated: Enquiry) {
    setEnquiries((prev) =>
      prev.map((e) =>
        e.id === updated.id
          ? {
              ...updated,
              // B13: PATCH /admin/enquiries/:id doesn't return the product fields (they parse
              // as null), but an enquiry's product never changes, so keep the listed ones.
              product_name: e.product_name,
              product_slug: e.product_slug,
              product_thumbnail_url: e.product_thumbnail_url,
            }
          : e,
      ),
    )
  }

  return (
    <Box px={{ base: '4', md: '8' }} py={{ base: '6', md: '12' }}>
      <AdminPageHeader title="Enquiries" />
      {loadError ? (
        <p role="alert" className={styles.error}>
          {loadError}
        </p>
      ) : (
        <>
          <div className={styles.filter}>
            <Select
              label="Status"
              value={statusFilter}
              options={STATUS_OPTIONS}
              onChange={(value) => setStatusFilter(isStatusFilter(value) ? value : 'all')}
            />
          </div>
          <DataGrid<EnquiryRow>
            rows={rows}
            columns={columns}
            height="auto"
            isLoading={loading}
            options={{
              pagination: true,
              pageSize: 25,
              rowHeight: 72,
              emptyMessage: 'No enquiries found.',
              onRowClick: openEnquiry,
            }}
          />
        </>
      )}
      <EnquiryDetailDrawer
        open={drawerOpen}
        enquiry={selected}
        onClose={() => setDrawerOpen(false)}
        onUpdated={handleUpdated}
      />
    </Box>
  )
}
```

Replace the whole of `frontend/src/pages/admin/EnquiriesPage.module.css` with:

```css
/* Enquiries list. The grid, search, sort and paging are vcs-ui DataGrid; this styles the status
   filter, the cell content it renders and the load error. */
.error {
  font-size: 0.8125rem;
  color: var(--danger);
}

.filter {
  max-width: 16rem;
  margin-bottom: var(--sp-4);
}

.productCell {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  min-width: 0;
}

/* 3:4 thumbnail, square-cornered like all product imagery. */
.thumb,
.thumbPlaceholder {
  flex-shrink: 0;
  width: 2.25rem;
  aspect-ratio: 3 / 4;
}

.thumb {
  display: block;
  object-fit: cover;
}

.thumbPlaceholder {
  border: 1px solid var(--border);
  background: var(--bg-subtle);
}

.productName {
  font-weight: 500;
}

.generalEnquiry {
  color: var(--text-muted);
}

.customerCell {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  min-width: 0;
}

.customerButton {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-weight: 500;
  color: var(--text);
  text-align: left;
  cursor: pointer;
}

.customerButton:hover,
.customerButton:focus-visible {
  text-decoration: underline;
}

.email {
  font-size: 0.75rem;
  color: var(--text-muted);
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npx vitest run src/pages/admin/EnquiriesPage.test.tsx`
Expected: PASS, 10 tests. No stderr output beyond the React Router notices.

Then confirm nothing else imported the deleted code:
Run: `grep -rn "SortHeader\|topBar\|Reject enquiry" src --include=*.tsx --include=*.ts --include=*.css`
Expected: no output.

- [ ] **Step 6: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  331 passed (331)`, `Test Files  64 passed (64)`; build succeeds. (This task: +10 tests, +1 test files.)

New tests (all in `EnquiriesPage.test.tsx`):
- `loads every enquiry newest first and lists product, customer, size / colour, status and date`
- `filters the rows by status`
- `opens the enquiry in a drawer from a row click, with the full message and contact details`
- `opens a decided enquiry from the keyboard, without status actions, and returns focus on close`
- `marks a new enquiry read and keeps its product fields (B13)`
- `accepts an enquiry, after which it has no status actions`
- `rejects with a reason, which the drawer then shows`
- `rejects without a reason`
- `shows an inline alert in the drawer when a status update fails`
- `shows an alert when the enquiries fail to load`

Removed tests: none (the page had no tests).

- [ ] **Step 7: Check the enquiries page in the browser (controller)**

This check is read-only. Status changes are checked only behind the write guard, and never reach the API.
1. Open `http://localhost:5173/admin/enquiries` signed in. If the automation browser has no session, ask the owner to sign in; never type a password.
2. Install the write guard with the javascript tool:
   ```js
   (() => {
     if (window.__writeGuard) return 'already installed'
     window.__writeGuard = true
     window.__blocked = []
     const open = XMLHttpRequest.prototype.open
     const send = XMLHttpRequest.prototype.send
     XMLHttpRequest.prototype.open = function (method, url, ...rest) {
       this.__method = String(method).toUpperCase()
       this.__url = String(url)
       return open.call(this, method, url, ...rest)
     }
     XMLHttpRequest.prototype.send = function (body) {
       if (this.__method !== 'GET') {
         window.__blocked.push({ method: this.__method, url: this.__url, body: typeof body === 'string' ? body : null })
         return this.abort()
       }
       return send.call(this, body)
     }
     return 'installed'
   })()
   ```
3. At 1440 px:
   - one `h1` `Enquiries`;
   - the `Status` select above the grid;
   - the columns Product, Customer, Size / colour, Status and Date;
   - every row shows two lines (name over email) without clipping;
   - square 3:4 thumbnails;
   - no search box above the grid other than the grid's own `Search…`.
4. Choose `Status` → `New`: only new enquiries remain, or `No enquiries found.`. Choose `All`.
5. Click a row. A right-hand drawer titled `Enquiry` opens with focus inside, showing the product link, customer details, the full message and the badge. Press `Escape`: it closes and focus returns to the row. Tab to a customer-name button and press `Enter`: the drawer opens again.
6. Status actions, behind the guard, only if an enquiry with status New or Read exists (if none does, skip to step 7 and report that):
   - Run `window.__writeGuard === true` and confirm it returns `true`. If not, stop.
   - Open that enquiry and click `Accept`. Expected: the inline alert `Failed to update enquiry. Please try again.`, and the badge unchanged.
   - Click `Reject`, type `Guard check` into `Reason`, and click `Confirm rejection`. Expected: the same alert.
   - Run `window.__blocked.map((r) => [r.method, r.url, r.body])`. Expected exactly: `['PATCH', '/admin/enquiries/<id>', '{"status":"accepted"}']` and `['PATCH', '/admin/enquiries/<id>', '{"status":"rejected","rejection_reason":"Guard check"}']`.
   - Close the drawer.
7. At 390 px, open a row: the drawer is full screen. Run `document.documentElement.scrollWidth <= window.innerWidth`. Expected: `true`.
8. Run `window.__blocked.length`. Expected: the number counted in step 6 (`2`, or `0` if skipped).

- [ ] **Step 8: Update `CLAUDE.md`**

In the "Admin lists" bullet, replace:

```
- Admin lists (`ProductsPage`) load every row
```

with:

```
- Admin lists (`ProductsPage`, `EnquiriesPage`) load every row
```

and, at the end of the same bullet, replace:

```
and the search box is `getByRole('searchbox', { name: 'Search rows' })`.
```

with:

```
and the search box is `getByRole('searchbox', { name: 'Search rows' })`. `EnquiriesPage` adds a vcs-ui `Select` status filter above the grid. It opens `pages/admin/EnquiryDetailDrawer` from a row click or the customer-name button: the full message, contact details, and `Mark read` / `Accept` / `Reject` with an optional reason for new and read enquiries. After `updateEnquiryStatus` the page keeps the row's product fields, because the PATCH response omits them (B13).
```

- [ ] **Step 9: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/pages/admin/EnquiriesPage.tsx frontend/src/pages/admin/EnquiriesPage.module.css \
  frontend/src/pages/admin/EnquiriesPage.test.tsx frontend/src/pages/admin/EnquiryDetailDrawer.tsx \
  frontend/src/pages/admin/EnquiryDetailDrawer.module.css CLAUDE.md
git commit -F- <<'EOF'
feat: admin enquiries on a client-side DataGrid with a status filter and a detail drawer

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 7: Clients

`ClientsPage` loads every client into one `DataGrid` and keeps its row actions:
- `AdminPageHeader` with title `Clients`.
- **Data:** `fetchAllPages((page, size) => getClients({ page, page_size: size }), 100)`. The server `search` parameter is no longer sent; the grid's own search replaces the search form.
- **Columns:** `Name` (a derived `name` field, `first_name last_name`, so it can be searched and sorted), `Email`, `Role` `Badge` (`Client` default / `Admin` accent), `Status` `Badge` (`Active` success / `Disabled` default), and `Joined` (`formatEnquiryDate`, `5 Mar 2026`). All are sortable.
- **Grid:** `pagination: true`, `pageSize: 25`, `height="auto"`, `isLoading`, `emptyMessage` `No clients found.`.
- **Row actions:** `Disable` (active rows) or `Enable` (disabled rows) for everyone. `Promote to admin` only when **the signed-in user is the owner** and the row's role is `client` (B7). Promote keeps the confirm copy `Promote this client to admin? This grants full admin access.`, title `Promote to Admin`, label `Promote`.
- **Updates:** merged into the row in place from the narrow responses (`is_active` or `role`), with today's toasts: `Client disabled.` / `Client enabled.` / `Failed to update client status. Please try again.`, `Client promoted to admin.` / `Failed to promote client. Please try again.`. B5 is fixed in the API layer by Task 1, so the success toast now shows.
- **Load error:** `role="alert"` `Failed to load clients. Please try again.`.
- **Deleted:** the search form (`Input` + `Search` button), the external `Pagination`, `PageLoader`, the `Eye` / `EyeOff` icons, `React.FormEvent` handling, and the `.title`, `.searchForm` and `.pagination` CSS.
- **Owner-visible changes:** the action label is `Promote to admin` (was `Promote to Admin`), and non-owner admins no longer see it.

**Verified in spike** (`src/__spike_B__`, deleted). The DataGrid facts from Task 5 apply here too. In addition:
- `rowActions.extra` buttons are named by their `label`.
- `canShow(row)` hides a row's button when it returns false: of 22 rendered rows, only the 11 where `canShow` was true had the button.
- An `extra` action's click never fires `onRowClick`.
- `type ClientRow = User & Record<string, unknown> & { readonly name: string }`, built with an object spread plus `name`, type-checks without a cast.
- The planned tests were run against this task's code with stubbed Task 1 and Task 2 modules: 9 passed, no stderr, `tsc` clean. Against today's page, 7 fail and 2 pass (the B7 hide check, because today's label differs in case, and the load-error alert).

**Files:**
- Rewrite: `frontend/src/pages/admin/ClientsPage.tsx`, `frontend/src/pages/admin/ClientsPage.module.css`
- Create: `frontend/src/pages/admin/ClientsPage.test.tsx`
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes:
  - `fetchAllPages<T>(fetchPage: (page: number, pageSize: number) => Promise<PaginatedResponse<T>>, pageSize: number): Promise<T[]>` (Task 1).
  - `getClients(params: { page?: number; page_size?: number; search?: string }): Promise<PaginatedResponse<User>>` (unchanged).
  - **Assumed from Task 1 (B5).** The backend (`api/routers/admin_clients.py`) returns exactly these fields:
    - `toggleClientActive(id: string, is_active: boolean)` resolves to `{ id: string; email: string; is_active: boolean }`: `RETURNING id, email, is_active` from `PUT /admin/clients/{id}/enable|disable`.
    - `promoteToAdmin(id: string)` resolves to `{ id: string; email: string; role: Role }`, where `role` is the `'client' | 'admin' | 'owner'` union: `RETURNING id, email, role` from `POST /admin/clients/{id}/promote`, owner-only.
    - The page reads only `id`, `is_active` and `role`.
  - `AdminPageHeader({ title, description?, actions? })` (Task 2); `useConfirm()`; `useAuth().user` (`User | null`); `formatEnquiryDate`.
- Produces: nothing new for other tasks.

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/pages/admin/ClientsPage.test.tsx`:

```tsx
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ToastProvider } from '@shehandon/vcs-ui'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from '../../types'
import { ClientsPage } from './ClientsPage'

const mockGetClients = vi.hoisted(() => vi.fn())
const mockToggleClientActive = vi.hoisted(() => vi.fn())
const mockPromoteToAdmin = vi.hoisted(() => vi.fn())
const mockConfirm = vi.hoisted(() => vi.fn())
const auth = vi.hoisted(() => {
  const state: { user: { role: 'client' | 'admin' | 'owner' } | null } = { user: null }
  return state
})

vi.mock('../../api/admin', () => ({
  getClients: mockGetClients,
  toggleClientActive: mockToggleClientActive,
  promoteToAdmin: mockPromoteToAdmin,
}))
vi.mock('../../contexts/ConfirmContext', () => ({ useConfirm: () => mockConfirm }))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => auth }))

const ADA: User = {
  id: 'u1',
  email: 'ada@example.com',
  role: 'client',
  first_name: 'Ada',
  last_name: 'Lovelace',
  phone: '',
  is_active: true,
  created_at: '2026-03-05T10:00:00Z',
}
const GRACE: User = {
  ...ADA,
  id: 'u2',
  email: 'grace@example.com',
  role: 'admin',
  first_name: 'Grace',
  last_name: 'Hopper',
  is_active: false,
  created_at: '2026-02-10T10:00:00Z',
}

function renderPage() {
  render(
    <ToastProvider>
      <ClientsPage />
    </ToastProvider>,
  )
}

function findRow(email: string) {
  return screen.findByRole('row', { name: new RegExp(email) })
}

beforeEach(() => {
  mockGetClients.mockReset()
  mockToggleClientActive.mockReset()
  mockPromoteToAdmin.mockReset()
  mockConfirm.mockReset()
  mockGetClients.mockResolvedValue({ items: [ADA, GRACE], total: 2, page: 1, page_size: 100 })
  auth.user = { role: 'owner' }
})

describe('ClientsPage', () => {
  it('loads every client and lists name, email, role, status and join date', async () => {
    renderPage()
    const ada = await findRow('ada@example.com')
    expect(mockGetClients).toHaveBeenCalledWith({ page: 1, page_size: 100 })
    expect(screen.getByRole('heading', { level: 1, name: 'Clients' })).toBeInTheDocument()
    expect(within(ada).getByText('Ada Lovelace')).toBeInTheDocument()
    expect(within(ada).getByText('Client')).toBeInTheDocument()
    expect(within(ada).getByText('Active')).toBeInTheDocument()
    expect(within(ada).getByText('5 Mar 2026')).toBeInTheDocument()
    const grace = screen.getByRole('row', { name: /grace@example.com/ })
    expect(within(grace).getByText('Admin')).toBeInTheDocument()
    expect(within(grace).getByText('Disabled')).toBeInTheDocument()
  })

  it('disables an active client in place', async () => {
    const user = userEvent.setup()
    mockToggleClientActive.mockResolvedValue({ id: 'u1', email: 'ada@example.com', is_active: false })
    renderPage()
    await user.click(within(await findRow('ada@example.com')).getByRole('button', { name: 'Disable' }))
    expect(await screen.findByText('Client disabled.')).toBeInTheDocument()
    expect(mockToggleClientActive).toHaveBeenCalledWith('u1', false)
    const ada = screen.getByRole('row', { name: /ada@example.com/ })
    expect(within(ada).getByText('Disabled')).toBeInTheDocument()
    expect(within(ada).getByRole('button', { name: 'Enable' })).toBeInTheDocument()
  })

  it('enables a disabled client in place', async () => {
    const user = userEvent.setup()
    mockToggleClientActive.mockResolvedValue({ id: 'u2', email: 'grace@example.com', is_active: true })
    renderPage()
    await user.click(within(await findRow('grace@example.com')).getByRole('button', { name: 'Enable' }))
    expect(await screen.findByText('Client enabled.')).toBeInTheDocument()
    expect(mockToggleClientActive).toHaveBeenCalledWith('u2', true)
    expect(within(screen.getByRole('row', { name: /grace@example.com/ })).getByText('Active')).toBeInTheDocument()
  })

  it('keeps the status and shows a toast when enabling or disabling fails', async () => {
    const user = userEvent.setup()
    mockToggleClientActive.mockRejectedValue(new Error('Network error'))
    renderPage()
    await user.click(within(await findRow('ada@example.com')).getByRole('button', { name: 'Disable' }))
    expect(await screen.findByText('Failed to update client status. Please try again.')).toBeInTheDocument()
    expect(within(screen.getByRole('row', { name: /ada@example.com/ })).getByText('Active')).toBeInTheDocument()
  })

  it('lets the owner promote a client after confirming', async () => {
    const user = userEvent.setup()
    mockConfirm.mockResolvedValue(true)
    mockPromoteToAdmin.mockResolvedValue({ id: 'u1', email: 'ada@example.com', role: 'admin' })
    renderPage()
    const grace = await findRow('grace@example.com')
    expect(within(grace).queryByRole('button', { name: 'Promote to admin' })).not.toBeInTheDocument()
    await user.click(within(screen.getByRole('row', { name: /ada@example.com/ })).getByRole('button', { name: 'Promote to admin' }))
    expect(await screen.findByText('Client promoted to admin.')).toBeInTheDocument()
    expect(mockConfirm).toHaveBeenCalledWith('Promote this client to admin? This grants full admin access.', {
      title: 'Promote to Admin',
      confirmLabel: 'Promote',
    })
    expect(mockPromoteToAdmin).toHaveBeenCalledWith('u1')
    const ada = screen.getByRole('row', { name: /ada@example.com/ })
    expect(within(ada).getByText('Admin')).toBeInTheDocument()
    expect(within(ada).queryByRole('button', { name: 'Promote to admin' })).not.toBeInTheDocument()
  })

  it('does not promote when the owner cancels', async () => {
    const user = userEvent.setup()
    mockConfirm.mockResolvedValue(false)
    renderPage()
    await user.click(within(await findRow('ada@example.com')).getByRole('button', { name: 'Promote to admin' }))
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled())
    expect(mockPromoteToAdmin).not.toHaveBeenCalled()
    expect(within(screen.getByRole('row', { name: /ada@example.com/ })).getByText('Client')).toBeInTheDocument()
  })

  it('shows a toast when promoting fails', async () => {
    const user = userEvent.setup()
    mockConfirm.mockResolvedValue(true)
    mockPromoteToAdmin.mockRejectedValue(new Error('Forbidden'))
    renderPage()
    await user.click(within(await findRow('ada@example.com')).getByRole('button', { name: 'Promote to admin' }))
    expect(await screen.findByText('Failed to promote client. Please try again.')).toBeInTheDocument()
    expect(within(screen.getByRole('row', { name: /ada@example.com/ })).getByText('Client')).toBeInTheDocument()
  })

  it('hides Promote from admins who are not the owner (B7)', async () => {
    auth.user = { role: 'admin' }
    renderPage()
    const ada = await findRow('ada@example.com')
    expect(within(ada).getByRole('button', { name: 'Disable' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Promote to admin' })).not.toBeInTheDocument()
  })

  it('shows an alert when the clients fail to load', async () => {
    mockGetClients.mockRejectedValue(new Error('Network error'))
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load clients. Please try again.')
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/pages/admin/ClientsPage.test.tsx`
Expected: FAIL, 7 failed and 2 passed. Two tests already pass:
- `hides Promote from admins who are not the owner (B7)`, because today's label is `Promote to Admin`;
- `shows an alert when the clients fail to load`.

For example:
- `loads every client…` fails: `getClients` was called with `{ page: 1, page_size: 20 }`.
- `enables a disabled client in place` fails: no `Active` badge (today's Active column shows `Yes` / `No`).
- `lets the owner promote a client after confirming` fails: no button `Promote to admin`.

- [ ] **Step 3: Rewrite the page**

Replace the whole of `frontend/src/pages/admin/ClientsPage.tsx` with:

```tsx
import { useEffect, useMemo, useState } from 'react'
import { ShieldPlus, UserCheck, UserX } from 'lucide-react'
import { Badge, Box, DataGrid, useToast } from '@shehandon/vcs-ui'
import type { BadgeProps, ColumnDef } from '@shehandon/vcs-ui'
import { getClients, promoteToAdmin, toggleClientActive } from '../../api/admin'
import { fetchAllPages } from '../../api/fetchAllPages'
import { AdminPageHeader } from '../../components/admin/AdminPageHeader'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useAuth } from '../../hooks/useAuth'
import type { Role, User } from '../../types'
import { formatEnquiryDate } from '../account/enquiryDisplay'
import styles from './ClientsPage.module.css'

/** GET /admin/clients allows at most 100 per page. */
const PAGE_SIZE = 100

const ROLE_DISPLAY: Readonly<Record<Role, { readonly label: string; readonly color: NonNullable<BadgeProps['color']> }>> = {
  client: { label: 'Client', color: 'default' },
  admin: { label: 'Admin', color: 'accent' },
  owner: { label: 'Owner', color: 'accent' },
}

/** A grid row: the client plus the full name, a field of its own so the grid can search and sort it. */
type ClientRow = User & Record<string, unknown> & { readonly name: string }

function toRow(client: User): ClientRow {
  return { ...client, name: `${client.first_name} ${client.last_name}` }
}

const columns: ColumnDef<ClientRow>[] = [
  { field: 'name', header: 'Name', sortable: true, minWidth: 180 },
  { field: 'email', header: 'Email', sortable: true, minWidth: 220 },
  {
    field: 'role',
    header: 'Role',
    sortable: true,
    width: 112,
    renderCell: (_value, row) => (
      <Badge variant="subtle" color={ROLE_DISPLAY[row.role].color}>
        {ROLE_DISPLAY[row.role].label}
      </Badge>
    ),
  },
  {
    field: 'is_active',
    header: 'Status',
    type: 'boolean',
    sortable: true,
    width: 120,
    renderCell: (_value, row) => (
      <Badge variant="subtle" color={row.is_active ? 'success' : 'default'}>
        {row.is_active ? 'Active' : 'Disabled'}
      </Badge>
    ),
  },
  {
    field: 'created_at',
    header: 'Joined',
    type: 'date',
    sortable: true,
    width: 128,
    renderCell: (_value, row) => formatEnquiryDate(row.created_at),
  },
]

/** Every client account (owners excluded by the API) with enable / disable and, for the owner, promote. Route: /admin/clients. */
export function ClientsPage() {
  const [clients, setClients] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const { toast } = useToast()
  const confirm = useConfirm()
  const { user } = useAuth()
  // POST /admin/clients/:id/promote is owner-only, so other admins never see Promote (B7).
  const isOwner = user?.role === 'owner'

  useEffect(() => {
    fetchAllPages((page, pageSize) => getClients({ page, page_size: pageSize }), PAGE_SIZE)
      .then(setClients)
      .catch(() => setLoadError('Failed to load clients. Please try again.'))
      .finally(() => setLoading(false))
  }, [])

  const rows = useMemo(() => clients.map(toRow), [clients])

  async function handleToggleActive(client: ClientRow) {
    try {
      const updated = await toggleClientActive(client.id, !client.is_active)
      setClients((prev) => prev.map((c) => (c.id === updated.id ? { ...c, is_active: updated.is_active } : c)))
      toast({ title: updated.is_active ? 'Client enabled.' : 'Client disabled.', variant: 'success' })
    } catch {
      toast({ title: 'Failed to update client status. Please try again.', variant: 'danger' })
    }
  }

  async function handlePromote(client: ClientRow) {
    const ok = await confirm('Promote this client to admin? This grants full admin access.', {
      title: 'Promote to Admin',
      confirmLabel: 'Promote',
    })
    if (!ok) return
    try {
      const updated = await promoteToAdmin(client.id)
      setClients((prev) => prev.map((c) => (c.id === updated.id ? { ...c, role: updated.role } : c)))
      toast({ title: 'Client promoted to admin.', variant: 'success' })
    } catch {
      toast({ title: 'Failed to promote client. Please try again.', variant: 'danger' })
    }
  }

  return (
    <Box px={{ base: '4', md: '8' }} py={{ base: '6', md: '12' }}>
      <AdminPageHeader title="Clients" />
      {loadError ? (
        <p role="alert" className={styles.error}>
          {loadError}
        </p>
      ) : (
        <DataGrid<ClientRow>
          rows={rows}
          columns={columns}
          height="auto"
          isLoading={loading}
          options={{
            pagination: true,
            pageSize: 25,
            emptyMessage: 'No clients found.',
            rowActions: {
              extra: [
                {
                  label: 'Disable',
                  icon: <UserX size={14} strokeWidth={1.5} aria-hidden="true" />,
                  onClick: (row) => void handleToggleActive(row),
                  canShow: (row) => row.is_active,
                },
                {
                  label: 'Enable',
                  icon: <UserCheck size={14} strokeWidth={1.5} aria-hidden="true" />,
                  onClick: (row) => void handleToggleActive(row),
                  canShow: (row) => !row.is_active,
                },
                {
                  label: 'Promote to admin',
                  icon: <ShieldPlus size={14} strokeWidth={1.5} aria-hidden="true" />,
                  onClick: (row) => void handlePromote(row),
                  canShow: (row) => isOwner && row.role === 'client',
                },
              ],
            },
          }}
        />
      )}
    </Box>
  )
}
```

Replace the whole of `frontend/src/pages/admin/ClientsPage.module.css` with:

```css
/* Clients list. The grid, search, sort, paging and row actions are vcs-ui DataGrid; only the
   load error needs styling here. */
.error {
  font-size: 0.8125rem;
  color: var(--danger);
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/pages/admin/ClientsPage.test.tsx`
Expected: PASS, 9 tests. No stderr output beyond the React Router notices.

- [ ] **Step 5: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  340 passed (340)`, `Test Files  65 passed (65)`; build succeeds. (This task: +9 tests, +1 test files.)

New tests (all in `ClientsPage.test.tsx`):
- `loads every client and lists name, email, role, status and join date`
- `disables an active client in place`
- `enables a disabled client in place`
- `keeps the status and shows a toast when enabling or disabling fails`
- `lets the owner promote a client after confirming`
- `does not promote when the owner cancels`
- `shows a toast when promoting fails`
- `hides Promote from admins who are not the owner (B7)`
- `shows an alert when the clients fail to load`

Removed tests: none (the page had no tests).

- [ ] **Step 6: Check the clients page in the browser (controller)**

This check is read-only. Enable, disable and promote are checked only behind the write guard.
1. Open `http://localhost:5173/admin/clients` signed in as the **owner**. If the automation browser has no session, ask the owner to sign in; never type a password.
2. Install the write guard with the javascript tool:
   ```js
   (() => {
     if (window.__writeGuard) return 'already installed'
     window.__writeGuard = true
     window.__blocked = []
     const open = XMLHttpRequest.prototype.open
     const send = XMLHttpRequest.prototype.send
     XMLHttpRequest.prototype.open = function (method, url, ...rest) {
       this.__method = String(method).toUpperCase()
       this.__url = String(url)
       return open.call(this, method, url, ...rest)
     }
     XMLHttpRequest.prototype.send = function (body) {
       if (this.__method !== 'GET') {
         window.__blocked.push({ method: this.__method, url: this.__url, body: typeof body === 'string' ? body : null })
         return this.abort()
       }
       return send.call(this, body)
     }
     return 'installed'
   })()
   ```
3. At 1440 px:
   - one `h1` `Clients`, and no separate search form;
   - the columns Name, Email, Role, Status, Joined and Actions;
   - role and status badges;
   - `Joined` as `5 Mar 2026`;
   - no owner row.
   Don't copy any names or emails into the report; describe counts and labels only.
4. Type part of a known domain, e.g. `@`, into `Search…`: rows filter. Clear it. Click the `Joined` header: `Joined↑`.
5. Actions, behind the guard, on the first client row (if there are no clients, skip to step 6 and report that):
   - Run `window.__writeGuard === true` and confirm it returns `true`. If not, stop.
   - Click that row's `Disable` (or `Enable`). Expected: the toast `Failed to update client status. Please try again.`, and the badge unchanged.
   - If the row's role is `Client`, click `Promote to admin`. Expected: the confirm dialog `Promote to Admin` with `Promote this client to admin? This grants full admin access.`. Click `Promote`. Expected: the toast `Failed to promote client. Please try again.`.
   - Run `window.__blocked.map((r) => [r.method, r.url])`. Expected: `['PUT', '/admin/clients/<id>/disable']` (or `/enable`), then, if promoted, `['POST', '/admin/clients/<id>/promote']`, and nothing else.
6. At 390 px, run `document.documentElement.scrollWidth <= window.innerWidth`. Expected: `true`.

The "admin who is not the owner" case (no `Promote to admin`) is covered by the unit test. The controller doesn't sign in as another user.

- [ ] **Step 7: Update `CLAUDE.md`**

In the "Admin lists" bullet, replace:

```
- Admin lists (`ProductsPage`, `EnquiriesPage`) load every row
```

with:

```
- Admin lists (`ProductsPage`, `EnquiriesPage`, `ClientsPage`) load every row
```

and, at the end of the same bullet, replace:

```
because the PATCH response omits them (B13).
```

with:

```
because the PATCH response omits them (B13). `ClientsPage` shows `Disable` / `Enable` for every client, and `Promote to admin` only when the signed-in user is the owner, because the promote endpoint is owner-only (B7). Both merge the narrow API responses (`is_active`, `role`) into the row in place.
```

- [ ] **Step 8: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/pages/admin/ClientsPage.tsx frontend/src/pages/admin/ClientsPage.module.css \
  frontend/src/pages/admin/ClientsPage.test.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: admin clients on a client-side DataGrid with owner-only promote

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 8: Categories on `SortableList` (P4-8, fixes B9)

`CategoriesPage` gets an `AdminPageHeader`, an add form (`Name` + `Add category`) and a `SortableList` whose rows show the name, a `Show in navbar` switch and a `Delete` button. The dead `useDragSort` table, its `DragIcon` and all the table CSS go.

Two small helpers go in `frontend/src/utils/reorder.ts`, because Tasks 9 and 10 need them too:
- **`toSortOrders(ids)`** builds the `{ id, sort_order }[]` payload that `reorderCategories` (and the ref-data reorders) really take. They do not take plain ids, and today's pages space `sort_order` in steps of 10.
- **`orderByIds(items, ids)`** re-orders the page's own state once the save succeeds. Without it, the next add or delete re-syncs `SortableList` from the page's old order and undoes the move on screen.

`onReorder` awaits the API and never catches, so a failure rejects and `SortableList` restores the order and shows its toast (B9).

**Changes to existing behaviour (all deliberate):**
- Copy from P4-8: the input label `Category name` becomes `Name` (the placeholder stays `Category name`), and the button `Add` becomes `Add category`.
- The row's icon-only delete button (`aria-label="Delete category"`) becomes a tertiary `Delete` button with `aria-label="Delete {name}"`, so each row's button has its own name (label-in-name holds).
- A failed navbar toggle used to be swallowed (`catch { /* non-critical */ }`). It now toasts `Failed to update the navbar. Please try again.` (new copy) and the switch stays as it was.
- The page keeps today's `Box` padding (`px` 4 / 8, `py` 6 / 12), like the other admin pages.

**Test approach:** the page test mocks `SortableList` with a small stand-in.
- Why: drag, the move buttons, the announcement and revert-plus-toast are `SortableList`'s own behaviour, already tested in Task 2. A stand-in keeps these tests about the page: what each row renders, and which API `onReorder` calls with which payload.
- The stand-in renders `renderItem` for each item inside `<ul aria-label={label}>`, and adds a `Reverse {label}` button that calls `onReorder` with the reversed ids.
- It records what each call settled with (`null` or the error). The failure test can then prove the page lets the rejection through, without an unhandled rejection.

**Verified in spike** (`src/__spike_C__`, since deleted), vcs-ui 0.31.1 in jsdom:
- `Switch` renders `<label><input type="checkbox" role="switch">…<span>{label}</span></label>`. Query it with `getByRole('switch', { name: 'Show in navbar' })`, and use `toBeChecked()` for its state.
- The complete page and test below passed against stand-ins of the Task 2 components (10 tests, plus 3 for `reorder.ts`), with no stderr output, and `tsc` was clean.

**Files:**
- Create: `frontend/src/utils/reorder.ts`, `frontend/src/utils/reorder.test.ts`
- Rewrite: `frontend/src/pages/admin/CategoriesPage.tsx`, `frontend/src/pages/admin/CategoriesPage.module.css`
- Create: `frontend/src/pages/admin/CategoriesPage.test.tsx`
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes:
  - Task 2: `AdminPageHeader({ title, description?, actions? })` from `components/admin/AdminPageHeader`.
  - Task 2: `SortableList<T extends { id: string }>({ label, items, itemName, renderItem, onReorder: (orderedIds: string[]) => Promise<void>, emptyMessage })` from `components/admin/SortableList`.
  - `api/categories`:
    - `getCategories(): Promise<Category[]>`
    - `createCategory(data: { name: string; sort_order: number }): Promise<Category>`
    - `deleteCategory(id: string): Promise<void>`
    - `reorderCategories(items: { id: string; sort_order: number }[]): Promise<void>`
    - `toggleCategoryNavbar(id: string): Promise<{ id: string; show_in_navbar: boolean }>`
  - Also: `useConfirm()`; `Button`, `Input`, `PageLoader` from `components/ui`; vcs-ui `Box`, `Stack`, `Switch`, `useToast`.
- Produces (Tasks 9 and 10 import these from `frontend/src/utils/reorder.ts`):
  - `orderByIds<T extends { readonly id: string }>(items: readonly T[], orderedIds: readonly string[]): T[]`
  - `toSortOrders(orderedIds: readonly string[]): { id: string; sort_order: number }[]`
  - `CategoriesPage` keeps its named export and its route.

- [ ] **Step 1: Write the failing helper test**

Create `frontend/src/utils/reorder.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { orderByIds, toSortOrders } from './reorder'

const A = { id: 'a', name: 'A' }
const B = { id: 'b', name: 'B' }
const C = { id: 'c', name: 'C' }

describe('orderByIds', () => {
  it('returns the items in the order of the ids, without changing the input', () => {
    const items = [A, B, C]
    expect(orderByIds(items, ['c', 'a', 'b'])).toEqual([C, A, B])
    expect(items).toEqual([A, B, C])
  })

  it('puts items missing from the ids last, in their original order', () => {
    expect(orderByIds([A, B, C], ['c'])).toEqual([C, A, B])
  })
})

describe('toSortOrders', () => {
  it('numbers the ids in steps of 10 from 0', () => {
    expect(toSortOrders(['c', 'a', 'b'])).toEqual([
      { id: 'c', sort_order: 0 },
      { id: 'a', sort_order: 10 },
      { id: 'b', sort_order: 20 },
    ])
  })
})
```

- [ ] **Step 2: Run it to verify it fails**

Run (from `frontend/`): `npx vitest run src/utils/reorder.test.ts`
Expected: FAIL. The file can't import `./reorder` because it doesn't exist yet.

- [ ] **Step 3: Write the helpers**

Create `frontend/src/utils/reorder.ts`:

```ts
/** `items` in the order of `orderedIds`. Items missing from `orderedIds` follow, in their original order. */
export function orderByIds<T extends { readonly id: string }>(items: readonly T[], orderedIds: readonly string[]): T[] {
  const position = new Map(orderedIds.map((id, index) => [id, index]))
  const rank = (item: T) => position.get(item.id) ?? orderedIds.length
  return [...items].sort((a, b) => rank(a) - rank(b))
}

/** The reorder payload the categories and reference-data endpoints take: sort_order in steps of 10. */
export function toSortOrders(orderedIds: readonly string[]): { id: string; sort_order: number }[] {
  return orderedIds.map((id, index) => ({ id, sort_order: index * 10 }))
}
```

- [ ] **Step 4: Run it to verify it passes**

Run: `npx vitest run src/utils/reorder.test.ts`
Expected: PASS, 3 tests.

- [ ] **Step 5: Write the failing page test**

Create `frontend/src/pages/admin/CategoriesPage.test.tsx`:

```tsx
import type { ReactNode } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ToastProvider } from '@shehandon/vcs-ui'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Category } from '../../types'
import { CategoriesPage } from './CategoriesPage'

const mockGetCategories = vi.hoisted(() => vi.fn())
const mockCreateCategory = vi.hoisted(() => vi.fn())
const mockDeleteCategory = vi.hoisted(() => vi.fn())
const mockReorderCategories = vi.hoisted(() => vi.fn())
const mockToggleCategoryNavbar = vi.hoisted(() => vi.fn())
const mockConfirm = vi.hoisted(() => vi.fn())
// What each onReorder call settled with: null when it resolved, the error when it rejected.
const reorder = vi.hoisted(() => ({ outcomes: [] as Promise<unknown>[] }))

vi.mock('../../api/categories', () => ({
  getCategories: mockGetCategories,
  createCategory: mockCreateCategory,
  deleteCategory: mockDeleteCategory,
  reorderCategories: mockReorderCategories,
  toggleCategoryNavbar: mockToggleCategoryNavbar,
}))

vi.mock('../../contexts/ConfirmContext', () => ({ useConfirm: () => mockConfirm }))

// SortableList's drag, move buttons, announcements and revert are tested in its own file.
// This stand-in renders the rows and exposes one button that saves the reversed order,
// so these tests check what the page renders per row and which API its onReorder calls.
vi.mock('../../components/admin/SortableList', () => ({
  SortableList: ({ label, items, renderItem, onReorder, emptyMessage }: {
    readonly label: string
    readonly items: readonly Category[]
    readonly renderItem: (item: Category) => ReactNode
    readonly onReorder: (orderedIds: string[]) => Promise<void>
    readonly emptyMessage: string
  }) => (
    <>
      <button
        type="button"
        onClick={() => {
          const ids = [...items].reverse().map((item) => item.id)
          reorder.outcomes.push(onReorder(ids).then(() => null, (error: unknown) => error))
        }}
      >
        Reverse {label}
      </button>
      {items.length === 0 ? <p>{emptyMessage}</p> : (
        <ul aria-label={label}>{items.map((item) => <li key={item.id}>{renderItem(item)}</li>)}</ul>
      )}
    </>
  ),
}))

const TOPS: Category = { id: 'c1', name: 'Tops', slug: 'tops', sort_order: 0, show_in_navbar: true }
const BAGS: Category = { id: 'c2', name: 'Bags', slug: 'bags', sort_order: 10, show_in_navbar: false }

function renderPage() {
  const user = userEvent.setup()
  render(<ToastProvider><CategoriesPage /></ToastProvider>)
  return user
}

function rowNames() {
  return within(screen.getByRole('list', { name: 'Categories' })).getAllByRole('listitem').map((row) => row.textContent)
}

function row(name: string) {
  const found = within(screen.getByRole('list', { name: 'Categories' })).getAllByRole('listitem').find((item) => item.textContent?.includes(name))
  if (!found) throw new Error(`No row for ${name}`)
  return found
}

beforeEach(() => {
  vi.resetAllMocks()
  reorder.outcomes = []
  mockGetCategories.mockResolvedValue([TOPS, BAGS])
  mockConfirm.mockResolvedValue(true)
})

describe('CategoriesPage', () => {
  it('lists the categories under the Categories heading with their navbar switch', async () => {
    renderPage()
    expect(await screen.findByText('Tops')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Categories' })).toBeInTheDocument()
    expect(within(row('Tops')).getByRole('switch', { name: 'Show in navbar' })).toBeChecked()
    expect(within(row('Bags')).getByRole('switch', { name: 'Show in navbar' })).not.toBeChecked()
  })

  it('shows the empty message when there are no categories', async () => {
    mockGetCategories.mockResolvedValue([])
    renderPage()
    expect(await screen.findByText('No categories found.')).toBeInTheDocument()
  })

  it('shows an alert when the categories fail to load', async () => {
    mockGetCategories.mockRejectedValue(new Error('Network error'))
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load categories. Please try again.')
  })

  it('adds a category at the end of the list', async () => {
    mockCreateCategory.mockResolvedValue({ id: 'c3', name: 'Shoes', slug: 'shoes', sort_order: 20, show_in_navbar: false })
    const user = renderPage()
    await user.type(await screen.findByRole('textbox', { name: 'Name' }), '  Shoes ')
    await user.click(screen.getByRole('button', { name: 'Add category' }))
    expect(await screen.findByText('Category created.')).toBeInTheDocument()
    expect(mockCreateCategory).toHaveBeenCalledWith({ name: 'Shoes', sort_order: 20 })
    expect(rowNames()[2]).toContain('Shoes')
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('')
  })

  it('toasts when adding a category fails', async () => {
    mockCreateCategory.mockRejectedValue(new Error('Network error'))
    const user = renderPage()
    await user.type(await screen.findByRole('textbox', { name: 'Name' }), 'Shoes')
    await user.click(screen.getByRole('button', { name: 'Add category' }))
    expect(await screen.findByText('Failed to create category. Please try again.')).toBeInTheDocument()
  })

  it('toggles Show in navbar with the value the API returns', async () => {
    mockToggleCategoryNavbar.mockResolvedValue({ id: 'c2', show_in_navbar: true })
    const user = renderPage()
    await screen.findByText('Bags')
    await user.click(within(row('Bags')).getByRole('switch', { name: 'Show in navbar' }))
    await waitFor(() => expect(within(row('Bags')).getByRole('switch', { name: 'Show in navbar' })).toBeChecked())
    expect(mockToggleCategoryNavbar).toHaveBeenCalledWith('c2')
  })

  it('toasts when the navbar toggle fails', async () => {
    mockToggleCategoryNavbar.mockRejectedValue(new Error('Network error'))
    const user = renderPage()
    await screen.findByText('Bags')
    await user.click(within(row('Bags')).getByRole('switch', { name: 'Show in navbar' }))
    expect(await screen.findByText('Failed to update the navbar. Please try again.')).toBeInTheDocument()
    expect(within(row('Bags')).getByRole('switch', { name: 'Show in navbar' })).not.toBeChecked()
  })

  it('deletes a category after the confirm', async () => {
    mockDeleteCategory.mockResolvedValue(undefined)
    const user = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Delete Tops' }))
    expect(await screen.findByText('Category deleted.')).toBeInTheDocument()
    expect(mockConfirm).toHaveBeenCalledWith('Delete this category?', { title: 'Delete Category', confirmLabel: 'Delete', variant: 'danger' })
    expect(mockDeleteCategory).toHaveBeenCalledWith('c1')
    expect(screen.queryByText('Tops')).not.toBeInTheDocument()
  })

  it('saves a new order with reorderCategories and keeps it', async () => {
    mockReorderCategories.mockResolvedValue(undefined)
    const user = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Reverse Categories' }))
    await waitFor(() => expect(rowNames()[0]).toContain('Bags'))
    expect(mockReorderCategories).toHaveBeenCalledWith([{ id: 'c2', sort_order: 0 }, { id: 'c1', sort_order: 10 }])
  })

  it('rejects a failed reorder so SortableList restores the order', async () => {
    mockReorderCategories.mockRejectedValue(new Error('Network error'))
    const user = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Reverse Categories' }))
    expect(await reorder.outcomes[0]).toEqual(new Error('Network error'))
    expect(rowNames()[0]).toContain('Tops')
  })
})
```

- [ ] **Step 6: Run it to verify it fails**

Run: `npx vitest run src/pages/admin/CategoriesPage.test.tsx`
Expected: FAIL, 8 of 10.
- Two tests already pass, because that copy doesn't change: `shows the empty message when there are no categories` and `shows an alert when the categories fail to load`.
- The rest fail on today's table page, for example: no list named `Categories`, no textbox `Name`, no button `Add category`, `Delete Tops` or `Reverse Categories`.

- [ ] **Step 7: Rewrite the page**

Replace the whole of `frontend/src/pages/admin/CategoriesPage.tsx` with:

```tsx
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Box, Stack, Switch, useToast } from '@shehandon/vcs-ui'
import { createCategory, deleteCategory, getCategories, reorderCategories, toggleCategoryNavbar } from '../../api/categories'
import { AdminPageHeader } from '../../components/admin/AdminPageHeader'
import { SortableList } from '../../components/admin/SortableList'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { PageLoader } from '../../components/ui/PageLoader'
import { useConfirm } from '../../contexts/ConfirmContext'
import type { Category } from '../../types'
import { orderByIds, toSortOrders } from '../../utils/reorder'
import styles from './CategoriesPage.module.css'

/** Admin categories: add, reorder, show in the navbar, delete. Route: /admin/categories. */
export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { toast } = useToast()
  const confirm = useConfirm()

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => setLoadError('Failed to load categories. Please try again.'))
      .finally(() => setLoading(false))
  }, [])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    const name = newName.trim()
    if (!name) return
    setSubmitting(true)
    try {
      const created = await createCategory({ name, sort_order: categories.length * 10 })
      setNewName('')
      toast({ title: 'Category created.', variant: 'success' })
      setCategories((prev) => [...prev, created])
    } catch {
      toast({ title: 'Failed to create category. Please try again.', variant: 'danger' })
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id: string) {
    const ok = await confirm('Delete this category?', { title: 'Delete Category', confirmLabel: 'Delete', variant: 'danger' })
    if (!ok) return
    try {
      await deleteCategory(id)
      toast({ title: 'Category deleted.', variant: 'success' })
      setCategories((prev) => prev.filter((c) => c.id !== id))
    } catch {
      toast({ title: 'Failed to delete category. Please try again.', variant: 'danger' })
    }
  }

  async function handleToggleNavbar(id: string) {
    try {
      const { show_in_navbar } = await toggleCategoryNavbar(id)
      setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, show_in_navbar } : c)))
    } catch {
      toast({ title: 'Failed to update the navbar. Please try again.', variant: 'danger' })
    }
  }

  // SortableList has already moved the rows and restores them if this rejects.
  async function handleReorder(orderedIds: string[]) {
    await reorderCategories(toSortOrders(orderedIds))
    setCategories((prev) => orderByIds(prev, orderedIds))
  }

  function renderCategory(category: Category) {
    return (
      <div className={styles.item}>
        <span className={styles.itemName}>{category.name}</span>
        <Switch
          label="Show in navbar"
          checked={category.show_in_navbar}
          onChange={() => void handleToggleNavbar(category.id)}
        />
        <Button variant="tertiary" size="sm" onClick={() => void handleDelete(category.id)} aria-label={`Delete ${category.name}`}>
          Delete
        </Button>
      </div>
    )
  }

  return (
    <Box px={{ base: '4', md: '8' }} py={{ base: '6', md: '12' }}>
      <AdminPageHeader title="Categories" />
      {loading && <PageLoader />}
      {loadError && <p role="alert" className={styles.error}>{loadError}</p>}
      {!loading && !loadError && (
        <>
          <Stack as="form" direction="row" align="end" wrap gap="3" onSubmit={(e) => void handleCreate(e)} className={styles.form}>
            <div className={styles.nameField}>
              <Input label="Name" placeholder="Category name" value={newName} onChange={(e) => setNewName(e.target.value)} required />
            </div>
            <Button type="submit" loading={submitting}>Add category</Button>
          </Stack>
          <SortableList
            label="Categories"
            items={categories}
            itemName={(category) => category.name}
            renderItem={renderCategory}
            onReorder={handleReorder}
            emptyMessage="No categories found."
          />
        </>
      )}
    </Box>
  )
}
```

Replace the whole of `frontend/src/pages/admin/CategoriesPage.module.css` with:

```css
/* The rows, drag handle and move buttons come from components/admin/SortableList. */
.form {
  margin-bottom: var(--sp-8);
}

.nameField {
  flex: 1 1 16rem;
}

.item {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-3) var(--sp-6);
  min-width: 0;
}

.itemName {
  flex: 1 1 10rem;
  min-width: 0;
  overflow-wrap: anywhere;
  font-size: 0.875rem;
  color: var(--text);
}

.error {
  margin-bottom: var(--sp-6);
  font-size: 0.8125rem;
  color: var(--danger);
}
```

- [ ] **Step 8: Run the tests to verify they pass**

Run: `npx vitest run src/utils/reorder.test.ts src/pages/admin/CategoriesPage.test.tsx`
Expected: PASS, 13 tests (3 + 10), with no stderr output.

Then check that the dead table code is gone:
Run: `grep -nE "useDragSort|DragIcon|<table|rowDragging" src/pages/admin/CategoriesPage.tsx src/pages/admin/CategoriesPage.module.css`
Expected: no output. `hooks/useDragSort.ts` stays, because `SortableList` uses it.

- [ ] **Step 9: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  353 passed (353)`, `Test Files  67 passed (67)`; build succeeds. (This task: +13 tests, +2 test files.)

New tests:
- `orderByIds`: `returns the items in the order of the ids, without changing the input`; `puts items missing from the ids last, in their original order`.
- `toSortOrders`: `numbers the ids in steps of 10 from 0`.
- `CategoriesPage`:
  - `lists the categories under the Categories heading with their navbar switch`
  - `shows the empty message when there are no categories`
  - `shows an alert when the categories fail to load`
  - `adds a category at the end of the list`
  - `toasts when adding a category fails`
  - `toggles Show in navbar with the value the API returns`
  - `toasts when the navbar toggle fails`
  - `deletes a category after the confirm`
  - `saves a new order with reorderCategories and keeps it`
  - `rejects a failed reorder so SortableList restores the order`

No tests are removed.

- [ ] **Step 10 (controller): Browser check, read-only, with a write guard**

Run this against the running dev servers; never start or restart them. The dev backend uses the **production** database.
- Nothing may be created, toggled, deleted or reordered. Don't click `Add category`, a `Show in navbar` switch or `Delete`.
- Reorder checks run only behind the guard below, which records every non-GET request and fails it inside the page, so it is never sent.
- If the automation browser has no admin session, ask the owner to sign in. Never type a password.

1. At 1440 px, open `http://localhost:5173/admin/categories`.
   - There is exactly one `h1`, `Categories`.
   - There is a `Name` field with an `Add category` button.
   - The list named `Categories` has one item per category in the `GET /categories` response (read it with `read_network_requests`). Each item shows the name exactly as received, a `Show in navbar` switch whose state matches `show_in_navbar`, a `Delete` button, and `Move {name} up` / `Move {name} down` buttons.
   - `document.querySelector('table')` is `null`.
2. Install the write guard with `javascript_tool`:

   ```js
   window.__writeAttempts = []
   const realOpen = XMLHttpRequest.prototype.open
   const realSend = XMLHttpRequest.prototype.send
   XMLHttpRequest.prototype.open = function (method, url, ...rest) {
     this.__guard = { method: String(method).toUpperCase(), url: String(url) }
     return realOpen.call(this, method, url, ...rest)
   }
   XMLHttpRequest.prototype.send = function (body) {
     if (!this.__guard || this.__guard.method === 'GET') return realSend.call(this, body)
     window.__writeAttempts.push({ ...this.__guard, body: typeof body === 'string' ? body : null })
     // Never sent: fail it locally so axios rejects with a network error.
     setTimeout(() => this.dispatchEvent(new ProgressEvent('error')), 0)
   }
   const realFetch = window.fetch
   window.fetch = (input, init = {}) => {
     const method = String(init.method ?? 'GET').toUpperCase()
     if (method === 'GET') return realFetch(input, init)
     window.__writeAttempts.push({ method, url: String(input), body: null })
     return Promise.reject(new TypeError('Blocked by the write guard'))
   }
   'guard installed'
   ```

3. **Keyboard reorder** (needs at least 2 categories; otherwise record "skipped: fewer than 2 categories").
   - Note the row order.
   - Focus `Move {first name} down` and press Enter.
   - `window.__writeAttempts` has exactly 1 entry:
     - `method` is `PATCH` and `url` ends with `/admin/categories/reorder`;
     - `JSON.parse(body)` lists every category, the first two swapped, with `sort_order` 0, 10, 20, ….
   - Within 2 seconds, the toast `Couldn't save the new order.` appears and the rows are back in the noted order.
4. **Drag reorder**, behind the same guard:

   ```js
   (async () => {
     const rows = [...document.querySelector('ul[aria-label="Categories"]').querySelectorAll('[draggable="true"]')]
     const dataTransfer = new DataTransfer()
     const fire = (el, type) => el.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer }))
     const frame = () => new Promise((resolve) => setTimeout(resolve, 50))
     fire(rows[0], 'dragstart'); await frame()
     fire(rows[1], 'dragover'); await frame()
     fire(rows[1], 'drop'); await frame()
     fire(rows[0], 'dragend'); await frame()
     return window.__writeAttempts.length
   })()
   ```

   - It returns `2`, and the second attempt is again a `PATCH` to `/admin/categories/reorder`.
   - The toast appears again and the rows return to the noted order.
5. At 768 and 390 px: `document.documentElement.scrollWidth <= window.innerWidth`. Each row's switch and `Delete` wrap under the name rather than overflowing.
6. Reload the page to drop the guard, and confirm that `window.__writeAttempts` is `undefined`.

If any value differs from what's expected here, stop and report. Never edit the expected value.

- [ ] **Step 11: Update `CLAUDE.md`**

In the Repository Structure block, replace:

```
│       └── utils/       # compressImage.ts, isPlainLeftClick.ts, returnPath.ts
```

with:

```
│       └── utils/       # compressImage.ts, isPlainLeftClick.ts, returnPath.ts, reorder.ts
```

In "Frontend patterns", directly after the drag-and-drop reordering bullet (the one Task 2 points at `SortableList`), add:

```
- Admin reorderable lists: `CategoriesPage` renders `components/admin/SortableList`. Its `onReorder` awaits the reorder API with `toSortOrders(ids)` from `utils/reorder.ts` (`sort_order` in steps of 10) and only then applies `orderByIds(items, ids)` to the page's own state, so a later add or delete keeps the new order. It never catches, so on failure `SortableList` restores the order and toasts. Page tests mock `SortableList` with a stand-in that renders `renderItem` and a `Reverse {label}` button calling `onReorder` with the reversed ids.
```

- [ ] **Step 12: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/utils/reorder.ts frontend/src/utils/reorder.test.ts \
  frontend/src/pages/admin/CategoriesPage.tsx frontend/src/pages/admin/CategoriesPage.module.css \
  frontend/src/pages/admin/CategoriesPage.test.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: admin categories on SortableList, reorder failures restore the order (B9)

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 9: Collaborators on `SortableList` with a drawer form (P4-9)

`CollaboratorsAdminPage` gets an `AdminPageHeader` with an `Add collaborator` action and a `SortableList` whose rows show:
- a square thumbnail;
- the name and Instagram handle;
- a type `Badge` (`Person` / `Logo`) and a `Featured` badge when set;
- `Edit` and `Delete` buttons.

The add / edit form moves from the `ui/Dialog` modal into a vcs-ui `Drawer` (`useDrawerFocus`, full screen below md). Its footer `Save` button submits the form through `form={formId}`. `components/ui/Dialog.tsx` is deleted: `grep -rn "ui/Dialog" frontend/src` at `00920ba` shows `CollaboratorsAdminPage.tsx` is its only importer, and its CSS module is already gone.

The dead `useDragSort` table, its `DragIcon` and the table CSS go. `onReorder` sends `{ id, display_order }` in steps of 10, which is what `reorderCollaborators` really takes, then applies `orderByIds` (Task 8).

**Changes to existing behaviour (all deliberate):**
- **Copy from P4-9:**
  - `Add Collaborator` becomes `Add collaborator`, for the header action and the drawer title.
  - `Edit Collaborator` becomes `Edit collaborator`.
  - The submit label (`Save Changes` / `Add Collaborator`) becomes `Save`.
  - The `Cancel` button goes: the drawer's Close button, Esc and a backdrop click replace it.
  - The toasts, the confirm copy, `No image`, `Upload image` / `Change image` / `Uploading…`, `Remove`, `Featured — show as hero card` and `https://instagram.com/username` are unchanged.
- **Row buttons:** the icon-only `Edit collaborator` / `Delete collaborator` buttons become tertiary `Edit` / `Delete` buttons, labelled `Edit {name}` / `Delete {name}`.
- **Type:** it was the raw `collab_type`, capitalised with CSS; it is now a `Badge` that uses the same `Person` / `Logo` labels as the type `Chips`.
- **Thumbnail:** its `alt` changes from the name to `""`, because the name is the text right next to it. Thumbnails keep their square shape (2.5rem) and lose `border-radius`, per the square-corners constraint.
- **Focus:** the Name field loses `autoFocus`. `useDrawerFocus` moves focus to the drawer panel, one frame after it opens.
- **Closing:** closing the drawer no longer resets the form, so the title and fields don't change while it slides out. `openAdd` and `openEdit` reset the form instead.
- **Image preview:** it becomes an `<img alt="">` instead of an inline `background-image` style.

**Test approach:** mock `SortableList` with the same stand-in as Task 8.
- Why: its drag, move buttons, announcement and revert are covered by Task 2's tests, so these tests cover only what each row renders and that `onReorder` calls `reorderCollaborators` with `display_order` values and lets a failure reject.

**Verified in spike** (`src/__spike_C__`, since deleted), vcs-ui 0.31.1 in jsdom:
- **`FileUpload variant="button"`** renders `<label>` (not tied to the input), then a hidden `<input type="file" aria-hidden="true" tabindex="-1">`, then a `Choose file` button.
  - A test uploads with `user.upload(drawer.querySelector('input[type="file"]'), file)`.
  - The `onChange` callback receives `[file]`, and the component then lists the file with its own `Remove {filename}` button.
- **`Drawer`:**
  - The panel is `role="dialog"` named by `title`, and `footer` renders after the body inside the panel.
  - A footer `<button type="submit" form={id}>` submits the `<form id={id}>` in the body in jsdom.
  - After `open` becomes false, the panel stays in the DOM with a closing class until its animation ends, so tests wait with `waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())`.
- **`Chips mode="single"`** renders `role="radiogroup"` (it passes `aria-label` through), with `role="radio"` chips.
- **`Switch`** is `role="switch"`, named by its `label`.
- The complete page and test below passed against stand-ins of the Task 2 components (11 tests), with no stderr output, and `tsc` was clean.

**Files:**
- Rewrite: `frontend/src/pages/admin/CollaboratorsAdminPage.tsx`, `frontend/src/pages/admin/CollaboratorsAdminPage.module.css`
- Create: `frontend/src/pages/admin/CollaboratorsAdminPage.test.tsx`
- Delete: `frontend/src/components/ui/Dialog.tsx`
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes:
  - Task 2: `AdminPageHeader({ title, description?, actions? })` and `SortableList<T extends { id: string }>({ label, items, itemName, renderItem, onReorder: (orderedIds: string[]) => Promise<void>, emptyMessage })`.
  - Task 8: `orderByIds<T extends { readonly id: string }>(items: readonly T[], orderedIds: readonly string[]): T[]` from `utils/reorder.ts`.
  - `api/collaborators`:
    - `getCollaborators(): Promise<Collaborator[]>`
    - `createCollaborator(data: CollaboratorPayload): Promise<Collaborator>`
    - `updateCollaborator(id: string, data: CollaboratorPayload): Promise<Collaborator>`
    - `deleteCollaborator(id: string): Promise<void>`
    - `reorderCollaborators(items: Array<{ id: string; display_order: number }>): Promise<void>`
    - `uploadCollaboratorImage(file: File): Promise<string>`
    - `type CollaboratorPayload = Omit<Collaborator, 'id' | 'created_at'>`
  - Hooks and contexts: `useDrawerFocus(open): RefObject<HTMLDivElement>`, `useIsBelowMd(): boolean`, `useConfirm()`.
  - `Button`, `Input`, `PageLoader` from `components/ui`; vcs-ui `Badge`, `Box`, `Chips`, `Drawer`, `FileUpload`, `Stack`, `Switch`, `useToast`.
- Produces:
  - `CollaboratorsAdminPage` keeps its named export and its route.
  - `components/ui/Dialog` no longer exists.

- [ ] **Step 1: Write the failing test**

Create `frontend/src/pages/admin/CollaboratorsAdminPage.test.tsx`:

```tsx
import type { ReactNode } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ToastProvider } from '@shehandon/vcs-ui'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Collaborator } from '../../types'
import { CollaboratorsAdminPage } from './CollaboratorsAdminPage'

const mockGetCollaborators = vi.hoisted(() => vi.fn())
const mockCreateCollaborator = vi.hoisted(() => vi.fn())
const mockUpdateCollaborator = vi.hoisted(() => vi.fn())
const mockDeleteCollaborator = vi.hoisted(() => vi.fn())
const mockReorderCollaborators = vi.hoisted(() => vi.fn())
const mockUploadCollaboratorImage = vi.hoisted(() => vi.fn())
const mockConfirm = vi.hoisted(() => vi.fn())
// What each onReorder call settled with: null when it resolved, the error when it rejected.
const reorder = vi.hoisted(() => ({ outcomes: [] as Promise<unknown>[] }))

vi.mock('../../api/collaborators', () => ({
  getCollaborators: mockGetCollaborators,
  createCollaborator: mockCreateCollaborator,
  updateCollaborator: mockUpdateCollaborator,
  deleteCollaborator: mockDeleteCollaborator,
  reorderCollaborators: mockReorderCollaborators,
  uploadCollaboratorImage: mockUploadCollaboratorImage,
}))

vi.mock('../../contexts/ConfirmContext', () => ({ useConfirm: () => mockConfirm }))

// SortableList's drag, move buttons, announcements and revert are tested in its own file.
// This stand-in renders the rows and exposes one button that saves the reversed order,
// so these tests check what the page renders per row and which API its onReorder calls.
vi.mock('../../components/admin/SortableList', () => ({
  SortableList: ({ label, items, renderItem, onReorder, emptyMessage }: {
    readonly label: string
    readonly items: readonly Collaborator[]
    readonly renderItem: (item: Collaborator) => ReactNode
    readonly onReorder: (orderedIds: string[]) => Promise<void>
    readonly emptyMessage: string
  }) => (
    <>
      <button
        type="button"
        onClick={() => {
          const ids = [...items].reverse().map((item) => item.id)
          reorder.outcomes.push(onReorder(ids).then(() => null, (error: unknown) => error))
        }}
      >
        Reverse {label}
      </button>
      {items.length === 0 ? <p>{emptyMessage}</p> : (
        <ul aria-label={label}>{items.map((item) => <li key={item.id}>{renderItem(item)}</li>)}</ul>
      )}
    </>
  ),
}))

const ADA: Collaborator = {
  id: 'co1', name: 'Ada', instagram_url: 'https://instagram.com/ada/', image_url: 'https://cdn.test/ada.webp',
  is_featured: true, display_order: 0, collab_type: 'person', created_at: '2026-01-01T00:00:00Z',
}
const ACME: Collaborator = {
  id: 'co2', name: 'Acme', instagram_url: 'https://instagram.com/acme', image_url: null,
  is_featured: false, display_order: 10, collab_type: 'logo', created_at: '2026-01-02T00:00:00Z',
}

function renderPage() {
  const user = userEvent.setup()
  render(<ToastProvider><CollaboratorsAdminPage /></ToastProvider>)
  return user
}

function rows() {
  return within(screen.getByRole('list', { name: 'Collaborators' })).getAllByRole('listitem')
}

async function openDrawer(user: ReturnType<typeof userEvent.setup>, trigger: string, title: string) {
  await user.click(await screen.findByRole('button', { name: trigger }))
  const drawer = screen.getByRole('dialog', { name: title })
  await waitFor(() => expect(drawer).toHaveFocus())
  return drawer
}

beforeEach(() => {
  vi.resetAllMocks()
  reorder.outcomes = []
  mockGetCollaborators.mockResolvedValue([ADA, ACME])
  mockConfirm.mockResolvedValue(true)
})

describe('CollaboratorsAdminPage', () => {
  it('lists each collaborator with its type, and Featured only when set', async () => {
    renderPage()
    expect(await screen.findByText('Ada')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Collaborators' })).toBeInTheDocument()
    const [ada, acme] = rows()
    expect(within(ada).getByText('Person')).toBeInTheDocument()
    expect(within(ada).getByText('Featured')).toBeInTheDocument()
    expect(within(ada).getByRole('link', { name: 'ada' })).toHaveAttribute('href', 'https://instagram.com/ada/')
    expect(within(acme).getByText('Logo')).toBeInTheDocument()
    expect(within(acme).queryByText('Featured')).not.toBeInTheDocument()
  })

  it('shows the empty message when there are no collaborators', async () => {
    mockGetCollaborators.mockResolvedValue([])
    renderPage()
    expect(await screen.findByText('No collaborators yet.')).toBeInTheDocument()
  })

  it('shows an alert when the collaborators fail to load', async () => {
    mockGetCollaborators.mockRejectedValue(new Error('Network error'))
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load collaborators. Please try again.')
  })

  it('adds a collaborator from the drawer', async () => {
    mockCreateCollaborator.mockResolvedValue({ ...ACME, id: 'co3', name: 'Bea', display_order: 20 })
    const user = renderPage()
    const drawer = await openDrawer(user, 'Add collaborator', 'Add collaborator')
    await user.type(within(drawer).getByRole('textbox', { name: 'Name' }), 'Bea')
    await user.type(within(drawer).getByRole('textbox', { name: 'Instagram URL' }), 'https://instagram.com/bea')
    await user.click(within(drawer).getByRole('radio', { name: 'Logo' }))
    await user.click(within(drawer).getByRole('switch', { name: 'Featured — show as hero card' }))
    await user.click(within(drawer).getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Collaborator added.')).toBeInTheDocument()
    expect(mockCreateCollaborator).toHaveBeenCalledWith({
      name: 'Bea', instagram_url: 'https://instagram.com/bea', image_url: null,
      is_featured: true, display_order: 20, collab_type: 'logo',
    })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(rows()[2]).toHaveTextContent('Bea')
  })

  it('edits a collaborator from the drawer', async () => {
    mockUpdateCollaborator.mockResolvedValue({ ...ADA, name: 'Ada L.' })
    const user = renderPage()
    const drawer = await openDrawer(user, 'Edit Ada', 'Edit collaborator')
    const name = within(drawer).getByRole('textbox', { name: 'Name' })
    expect(name).toHaveValue('Ada')
    await user.clear(name)
    await user.type(name, 'Ada L.')
    await user.click(within(drawer).getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Collaborator updated.')).toBeInTheDocument()
    expect(mockUpdateCollaborator).toHaveBeenCalledWith('co1', {
      name: 'Ada L.', instagram_url: 'https://instagram.com/ada/', image_url: 'https://cdn.test/ada.webp',
      is_featured: true, display_order: 0, collab_type: 'person',
    })
    expect(rows()[0]).toHaveTextContent('Ada L.')
  })

  it('uploads an image and saves its URL with the collaborator', async () => {
    mockUploadCollaboratorImage.mockResolvedValue('https://cdn.test/bea.webp')
    mockCreateCollaborator.mockResolvedValue({ ...ACME, id: 'co3', name: 'Bea' })
    const user = renderPage()
    const drawer = await openDrawer(user, 'Add collaborator', 'Add collaborator')
    const file = new File(['image'], 'bea.png', { type: 'image/png' })
    // vcs-ui FileUpload's "Choose file" button opens a hidden, unlabelled file input.
    const fileInput = drawer.querySelector<HTMLInputElement>('input[type="file"]')
    if (!fileInput) throw new Error('No file input')
    await user.upload(fileInput, file)
    expect(await within(drawer).findByRole('button', { name: 'Remove image' })).toBeInTheDocument()
    expect(mockUploadCollaboratorImage).toHaveBeenCalledWith(file)
    await user.type(within(drawer).getByRole('textbox', { name: 'Name' }), 'Bea')
    await user.type(within(drawer).getByRole('textbox', { name: 'Instagram URL' }), 'https://instagram.com/bea')
    await user.click(within(drawer).getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(mockCreateCollaborator).toHaveBeenCalledWith(
      expect.objectContaining({ image_url: 'https://cdn.test/bea.webp' }),
    ))
    expect(await screen.findByText('Collaborator added.')).toBeInTheDocument()
  })

  it('toasts when the image upload fails', async () => {
    mockUploadCollaboratorImage.mockRejectedValue(new Error('Network error'))
    const user = renderPage()
    const drawer = await openDrawer(user, 'Add collaborator', 'Add collaborator')
    const fileInput = drawer.querySelector<HTMLInputElement>('input[type="file"]')
    if (!fileInput) throw new Error('No file input')
    await user.upload(fileInput, new File(['image'], 'bea.png', { type: 'image/png' }))
    expect(await screen.findByText('Failed to upload image. Please try again.')).toBeInTheDocument()
    expect(within(drawer).getByText('No image')).toBeInTheDocument()
  })

  it('keeps the drawer open and toasts when saving fails', async () => {
    mockUpdateCollaborator.mockRejectedValue(new Error('Network error'))
    const user = renderPage()
    const drawer = await openDrawer(user, 'Edit Ada', 'Edit collaborator')
    await user.click(within(drawer).getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Failed to save collaborator. Please try again.')).toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Edit collaborator' })).toBeInTheDocument()
  })

  it('deletes a collaborator after the confirm', async () => {
    mockDeleteCollaborator.mockResolvedValue(undefined)
    const user = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Delete Acme' }))
    expect(await screen.findByText('Collaborator deleted.')).toBeInTheDocument()
    expect(mockConfirm).toHaveBeenCalledWith('Delete this collaborator?', { title: 'Delete Collaborator', confirmLabel: 'Delete', variant: 'danger' })
    expect(mockDeleteCollaborator).toHaveBeenCalledWith('co2')
    expect(screen.queryByText('Acme')).not.toBeInTheDocument()
  })

  it('saves a new order with reorderCollaborators and keeps it', async () => {
    mockReorderCollaborators.mockResolvedValue(undefined)
    const user = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Reverse Collaborators' }))
    await waitFor(() => expect(rows()[0]).toHaveTextContent('Acme'))
    expect(mockReorderCollaborators).toHaveBeenCalledWith([{ id: 'co2', display_order: 0 }, { id: 'co1', display_order: 10 }])
  })

  it('rejects a failed reorder so SortableList restores the order', async () => {
    mockReorderCollaborators.mockRejectedValue(new Error('Network error'))
    const user = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Reverse Collaborators' }))
    expect(await reorder.outcomes[0]).toEqual(new Error('Network error'))
    expect(rows()[0]).toHaveTextContent('Ada')
  })
})
```

- [ ] **Step 2: Run it to verify it fails**

Run (from `frontend/`): `npx vitest run src/pages/admin/CollaboratorsAdminPage.test.tsx`
Expected: FAIL, 9 of 11.
- Two tests already pass, because that copy doesn't change: `shows the empty message when there are no collaborators` and `shows an alert when the collaborators fail to load`.
- The rest fail on today's table page, for example: no list named `Collaborators`, and no button named `Add collaborator` (today it is `Add Collaborator`), `Edit Ada`, `Delete Acme` or `Reverse Collaborators`.

- [ ] **Step 3: Rewrite the page**

Replace the whole of `frontend/src/pages/admin/CollaboratorsAdminPage.tsx` with:

```tsx
import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Badge, Box, Chips, Drawer, FileUpload, Stack, Switch, useToast } from '@shehandon/vcs-ui'
import {
  createCollaborator,
  deleteCollaborator,
  getCollaborators,
  reorderCollaborators,
  updateCollaborator,
  uploadCollaboratorImage,
} from '../../api/collaborators'
import type { CollaboratorPayload } from '../../api/collaborators'
import { AdminPageHeader } from '../../components/admin/AdminPageHeader'
import { SortableList } from '../../components/admin/SortableList'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { PageLoader } from '../../components/ui/PageLoader'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useDrawerFocus } from '../../hooks/useDrawerFocus'
import { useIsBelowMd } from '../../hooks/useMediaQuery'
import type { Collaborator, CollabType } from '../../types'
import { orderByIds } from '../../utils/reorder'
import styles from './CollaboratorsAdminPage.module.css'

const EMPTY_FORM: CollaboratorPayload = {
  name: '',
  instagram_url: '',
  image_url: null,
  is_featured: false,
  display_order: 0,
  collab_type: 'person',
}

const TYPE_OPTIONS: readonly { readonly value: CollabType; readonly label: string }[] = [
  { value: 'person', label: 'Person' },
  { value: 'logo', label: 'Logo' },
]

function typeLabel(type: CollabType): string {
  return TYPE_OPTIONS.find((option) => option.value === type)?.label ?? type
}

/** The handle shown for an Instagram URL: "https://instagram.com/ada/" → "ada". */
function instagramHandle(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?instagram\.com\/?/, '').replace(/\/$/, '') || url
}

/** Admin collaborators: reorder, add and edit in a drawer, delete. Route: /admin/collaborators. */
export function CollaboratorsAdminPage() {
  const [collaborators, setCollaborators] = useState<Collaborator[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [form, setForm] = useState<CollaboratorPayload>(EMPTY_FORM)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [uploading, setUploading] = useState(false)
  const { toast } = useToast()
  const confirm = useConfirm()
  const panelRef = useDrawerFocus(drawerOpen)
  const fullScreen = useIsBelowMd()
  const formId = useId()

  useEffect(() => {
    getCollaborators()
      .then(setCollaborators)
      .catch(() => setLoadError('Failed to load collaborators. Please try again.'))
      .finally(() => setLoading(false))
  }, [])

  function openAdd() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setDrawerOpen(true)
  }

  function openEdit(c: Collaborator) {
    setEditingId(c.id)
    setForm({
      name: c.name,
      instagram_url: c.instagram_url,
      image_url: c.image_url,
      is_featured: c.is_featured,
      display_order: c.display_order,
      collab_type: c.collab_type,
    })
    setDrawerOpen(true)
  }

  // The form keeps its values while the drawer slides out; openAdd and openEdit reset it.
  function closeDrawer() {
    setDrawerOpen(false)
  }

  async function handleImageChange(files: File[]) {
    const file = files[0]
    if (!file) return
    setUploading(true)
    try {
      const url = await uploadCollaboratorImage(file)
      setForm((f) => ({ ...f, image_url: url }))
    } catch {
      toast({ title: 'Failed to upload image. Please try again.', variant: 'danger' })
    } finally {
      setUploading(false)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (editingId) {
        const updated = await updateCollaborator(editingId, form)
        toast({ title: 'Collaborator updated.', variant: 'success' })
        setCollaborators((prev) => prev.map((c) => (c.id === editingId ? updated : c)))
      } else {
        const created = await createCollaborator({ ...form, display_order: collaborators.length * 10 })
        toast({ title: 'Collaborator added.', variant: 'success' })
        setCollaborators((prev) => [...prev, created])
      }
      closeDrawer()
    } catch {
      toast({ title: 'Failed to save collaborator. Please try again.', variant: 'danger' })
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id: string) {
    const ok = await confirm('Delete this collaborator?', {
      title: 'Delete Collaborator',
      confirmLabel: 'Delete',
      variant: 'danger',
    })
    if (!ok) return
    try {
      await deleteCollaborator(id)
      toast({ title: 'Collaborator deleted.', variant: 'success' })
      setCollaborators((prev) => prev.filter((c) => c.id !== id))
    } catch {
      toast({ title: 'Failed to delete collaborator. Please try again.', variant: 'danger' })
    }
  }

  // SortableList has already moved the rows and restores them if this rejects.
  async function handleReorder(orderedIds: string[]) {
    await reorderCollaborators(orderedIds.map((id, index) => ({ id, display_order: index * 10 })))
    setCollaborators((prev) => orderByIds(prev, orderedIds))
  }

  function renderCollaborator(c: Collaborator) {
    return (
      <div className={styles.item}>
        {c.image_url ? (
          <img src={c.image_url} alt="" className={styles.thumb} />
        ) : (
          <span className={styles.thumbEmpty} aria-hidden="true" />
        )}
        <div className={styles.details}>
          <span className={styles.itemName}>{c.name}</span>
          <a href={c.instagram_url} target="_blank" rel="noopener noreferrer" className={styles.instagram}>
            <span aria-hidden="true">@</span>
            {instagramHandle(c.instagram_url)}
          </a>
        </div>
        <Stack direction="row" align="center" gap="2">
          <Badge>{typeLabel(c.collab_type)}</Badge>
          {c.is_featured && <Badge color="accent">Featured</Badge>}
        </Stack>
        <Stack direction="row" align="center" gap="2">
          <Button variant="tertiary" size="sm" onClick={() => openEdit(c)} aria-label={`Edit ${c.name}`}>
            Edit
          </Button>
          <Button variant="tertiary" size="sm" onClick={() => void handleDelete(c.id)} aria-label={`Delete ${c.name}`}>
            Delete
          </Button>
        </Stack>
      </div>
    )
  }

  return (
    <Box px={{ base: '4', md: '8' }} py={{ base: '6', md: '12' }}>
      <AdminPageHeader title="Collaborators" actions={<Button onClick={openAdd}>Add collaborator</Button>} />
      {loading && <PageLoader />}
      {loadError && <p role="alert" className={styles.error}>{loadError}</p>}
      {!loading && !loadError && (
        <SortableList
          label="Collaborators"
          items={collaborators}
          itemName={(c) => c.name}
          renderItem={renderCollaborator}
          onReorder={handleReorder}
          emptyMessage="No collaborators yet."
        />
      )}

      <Drawer
        ref={panelRef}
        open={drawerOpen}
        onClose={closeDrawer}
        title={editingId ? 'Edit collaborator' : 'Add collaborator'}
        side="right"
        fullScreen={fullScreen}
        footer={
          <Button type="submit" form={formId} loading={submitting} fullWidth>
            Save
          </Button>
        }
      >
        <Stack as="form" id={formId} direction="column" gap="6" onSubmit={(e) => void handleSubmit(e)}>
          <Stack direction="row" align="start" gap="6">
            {form.image_url ? (
              <img src={form.image_url} alt="" className={styles.preview} />
            ) : (
              <span className={styles.previewEmpty}>No image</span>
            )}
            <Stack direction="column" gap="3">
              <FileUpload
                variant="button"
                accept="image/*"
                label={uploading ? 'Uploading…' : form.image_url ? 'Change image' : 'Upload image'}
                disabled={uploading}
                onChange={(files) => void handleImageChange(files)}
              />
              {form.image_url && (
                <Button variant="tertiary" size="sm" onClick={() => setForm((f) => ({ ...f, image_url: null }))} aria-label="Remove image">
                  Remove
                </Button>
              )}
            </Stack>
          </Stack>

          <Input
            label="Name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            required
          />

          <Input
            label="Instagram URL"
            type="url"
            value={form.instagram_url}
            onChange={(e) => setForm((f) => ({ ...f, instagram_url: e.target.value }))}
            placeholder="https://instagram.com/username"
            required
          />

          <div className={styles.field}>
            <p className={styles.label}>Type</p>
            <Chips
              mode="single"
              aria-label="Type"
              options={[...TYPE_OPTIONS]}
              value={[form.collab_type]}
              onChange={(value) => {
                const option = TYPE_OPTIONS.find((o) => o.value === value[0])
                if (option) setForm((f) => ({ ...f, collab_type: option.value }))
              }}
            />
          </div>

          <Switch
            checked={form.is_featured}
            onChange={(e) => setForm((f) => ({ ...f, is_featured: e.target.checked }))}
            label="Featured — show as hero card"
          />
        </Stack>
      </Drawer>
    </Box>
  )
}
```

Replace the whole of `frontend/src/pages/admin/CollaboratorsAdminPage.module.css` with:

```css
/* The rows, drag handle and move buttons come from components/admin/SortableList;
   the add / edit form sits in a vcs-ui Drawer. */
.item {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-3) var(--sp-6);
  min-width: 0;
}

.thumb,
.thumbEmpty {
  flex-shrink: 0;
  width: 2.5rem;
  height: 2.5rem;
  object-fit: cover;
  background: var(--bg-subtle);
}

.details {
  display: flex;
  flex: 1 1 10rem;
  flex-direction: column;
  gap: var(--sp-1);
  min-width: 0;
}

.itemName {
  overflow-wrap: anywhere;
  font-size: 0.875rem;
  color: var(--text);
}

.instagram {
  font-size: 0.75rem;
  color: var(--text-muted);
  text-decoration: none;
  overflow-wrap: anywhere;
}

.instagram:hover {
  color: var(--text);
  text-decoration: underline;
}

.preview,
.previewEmpty {
  flex-shrink: 0;
  width: 7.5rem;
  height: 7.5rem;
  border: 1px solid var(--border);
  background: var(--bg-subtle);
}

.preview {
  object-fit: cover;
}

.previewEmpty {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--sp-2);
  font-size: 0.6875rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  text-align: center;
  color: var(--text-muted);
}

.field {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}

.label {
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.error {
  margin-bottom: var(--sp-6);
  font-size: 0.8125rem;
  color: var(--danger);
}
```

- [ ] **Step 4: Delete `ui/Dialog`**

First confirm nothing else imports it:
Run (from the repo root): `grep -rn "ui/Dialog" frontend/src`
Expected: no output, now that the page no longer imports it.

Then delete it:
Run: `git rm frontend/src/components/ui/Dialog.tsx`

- [ ] **Step 5: Run the test to verify it passes**

Run (from `frontend/`): `npx vitest run src/pages/admin/CollaboratorsAdminPage.test.tsx`
Expected: PASS, 11 tests, with no stderr output.

Then check that the dead table code is gone:
Run: `grep -nE "useDragSort|DragIcon|<table|rowDragging|Dialog|border-radius" src/pages/admin/CollaboratorsAdminPage.tsx src/pages/admin/CollaboratorsAdminPage.module.css`
Expected: no output.

- [ ] **Step 6: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  364 passed (364)`, `Test Files  68 passed (68)`; build succeeds. (This task: +11 tests, +1 test files.)

New tests (`CollaboratorsAdminPage`):
- `lists each collaborator with its type, and Featured only when set`
- `shows the empty message when there are no collaborators`
- `shows an alert when the collaborators fail to load`
- `adds a collaborator from the drawer`
- `edits a collaborator from the drawer`
- `uploads an image and saves its URL with the collaborator`
- `toasts when the image upload fails`
- `keeps the drawer open and toasts when saving fails`
- `deletes a collaborator after the confirm`
- `saves a new order with reorderCollaborators and keeps it`
- `rejects a failed reorder so SortableList restores the order`

No tests are removed: `Dialog` had no test file.

- [ ] **Step 7 (controller): Browser check, read-only, with a write guard**

Run this against the running dev servers; never start or restart them. The dev backend uses the **production** database.
- Nothing may be created, edited, uploaded, deleted or reordered. Don't press `Save`, don't choose a file, and don't click `Delete`.
- Reorder checks run only behind the guard below, which records every non-GET request and fails it inside the page, so it is never sent.
- If the automation browser has no admin session, ask the owner to sign in. Never type a password.

1. At 1440 px, open `http://localhost:5173/admin/collaborators`.
   - There is exactly one `h1`, `Collaborators`, with an `Add collaborator` button in the header.
   - The list named `Collaborators` has one item per collaborator in the `GET /collaborators` response (read it with `read_network_requests`). Each item shows:
     - a square thumbnail, or an empty square;
     - the name exactly as received;
     - `@handle`, linking to `instagram_url` with `target="_blank"`;
     - a `Person` or `Logo` badge;
     - `Featured` only where `is_featured` is true;
     - `Edit` and `Delete` buttons, and `Move {name} up` / `Move {name} down` buttons.
   - `document.querySelector('table')` is `null`.
2. **Add drawer:**
   - Click `Add collaborator`. A dialog named `Add collaborator` opens from the right, and `document.activeElement` is that dialog.
   - It holds a `No image` placeholder, the `Upload image` file control, empty `Name` and `Instagram URL` fields, the `Person` / `Logo` radios (`Person` checked), the `Featured — show as hero card` switch (off), and a footer `Save` button.
   - Press Esc. The dialog closes and focus returns to `Add collaborator`.
3. **Edit drawer:**
   - Click `Edit {first name}`. A dialog named `Edit collaborator` opens with that collaborator's name, Instagram URL, type and featured state filled in, and its image preview if it has one.
   - Close it with its `Close` button. Focus returns to that `Edit` button.
4. At 390 px, open the Add drawer again. It fills the viewport (full screen below md). Close it with Esc.
5. Install the write guard with `javascript_tool`:

   ```js
   window.__writeAttempts = []
   const realOpen = XMLHttpRequest.prototype.open
   const realSend = XMLHttpRequest.prototype.send
   XMLHttpRequest.prototype.open = function (method, url, ...rest) {
     this.__guard = { method: String(method).toUpperCase(), url: String(url) }
     return realOpen.call(this, method, url, ...rest)
   }
   XMLHttpRequest.prototype.send = function (body) {
     if (!this.__guard || this.__guard.method === 'GET') return realSend.call(this, body)
     window.__writeAttempts.push({ ...this.__guard, body: typeof body === 'string' ? body : null })
     // Never sent: fail it locally so axios rejects with a network error.
     setTimeout(() => this.dispatchEvent(new ProgressEvent('error')), 0)
   }
   const realFetch = window.fetch
   window.fetch = (input, init = {}) => {
     const method = String(init.method ?? 'GET').toUpperCase()
     if (method === 'GET') return realFetch(input, init)
     window.__writeAttempts.push({ method, url: String(input), body: null })
     return Promise.reject(new TypeError('Blocked by the write guard'))
   }
   'guard installed'
   ```

6. **Keyboard reorder**, at 1440 px (needs at least 2 collaborators; otherwise record "skipped: fewer than 2 collaborators").
   - Note the row order.
   - Focus `Move {first name} down` and press Enter.
   - `window.__writeAttempts` has exactly 1 entry:
     - `method` is `PATCH` and `url` ends with `/collaborators/reorder`;
     - `JSON.parse(body)` lists every collaborator, the first two swapped, with `display_order` 0, 10, 20, ….
   - Within 2 seconds, the toast `Couldn't save the new order.` appears and the rows are back in the noted order.
7. **Drag reorder**, behind the same guard:

   ```js
   (async () => {
     const rows = [...document.querySelector('ul[aria-label="Collaborators"]').querySelectorAll('[draggable="true"]')]
     const dataTransfer = new DataTransfer()
     const fire = (el, type) => el.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer }))
     const frame = () => new Promise((resolve) => setTimeout(resolve, 50))
     fire(rows[0], 'dragstart'); await frame()
     fire(rows[1], 'dragover'); await frame()
     fire(rows[1], 'drop'); await frame()
     fire(rows[0], 'dragend'); await frame()
     return window.__writeAttempts.length
   })()
   ```

   - It returns `2`, and the second attempt is again a `PATCH` to `/collaborators/reorder`.
   - The toast appears again and the rows return to the noted order.
8. At 768 and 390 px: `document.documentElement.scrollWidth <= window.innerWidth`, and each row's badges and buttons wrap under the name.
9. Reload the page to drop the guard, and confirm that `window.__writeAttempts` is `undefined`.

If any value differs from what's expected here, stop and report. Never edit the expected value.

- [ ] **Step 8: Update `CLAUDE.md`**

In "Frontend patterns", replace the bullet Task 8 added:

```
- Admin reorderable lists: `CategoriesPage` renders `components/admin/SortableList`. Its `onReorder` awaits the reorder API with `toSortOrders(ids)` from `utils/reorder.ts` (`sort_order` in steps of 10) and only then applies `orderByIds(items, ids)` to the page's own state, so a later add or delete keeps the new order. It never catches, so on failure `SortableList` restores the order and toasts. Page tests mock `SortableList` with a stand-in that renders `renderItem` and a `Reverse {label}` button calling `onReorder` with the reversed ids.
```

with:

```
- Admin reorderable lists: `CategoriesPage` and `CollaboratorsAdminPage` render `components/admin/SortableList`. Each `onReorder` awaits the reorder API (categories send `toSortOrders(ids)` from `utils/reorder.ts`, `sort_order` in steps of 10; collaborators send `display_order` in steps of 10) and only then applies `orderByIds(items, ids)` to the page's own state, so a later add or delete keeps the new order. It never catches, so on failure `SortableList` restores the order and toasts. Page tests mock `SortableList` with a stand-in that renders `renderItem` and a `Reverse {label}` button calling `onReorder` with the reversed ids. `CollaboratorsAdminPage` adds and edits in a vcs-ui `Drawer` (`useDrawerFocus`, `fullScreen={useIsBelowMd()}`) whose footer `Save` button submits the form through `form={formId}`; closing it keeps the form values until the next open, so nothing changes while it slides out.
```

- [ ] **Step 9: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/pages/admin/CollaboratorsAdminPage.tsx frontend/src/pages/admin/CollaboratorsAdminPage.module.css \
  frontend/src/pages/admin/CollaboratorsAdminPage.test.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: admin collaborators on SortableList with a drawer form; remove ui/Dialog

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

The deletion of `frontend/src/components/ui/Dialog.tsx` is already staged by `git rm` in Step 4. Don't `git add` that path: git rejects a pathspec that no longer exists. Before committing, `git status --short` shows `D  frontend/src/components/ui/Dialog.tsx`.

---

### Task 10: Attributes (tabs) and Colours & Sizes (two lists) (P4-10)

**`AttributesPage`** gets an `AdminPageHeader`, then a vcs-ui `Tabs` (`variant="line"`) with one tab per type: `Models`, `Fits`, `Materials` and `Accessory styles`.
- Each panel has an add form (`Name` + `Add`) and a `SortableList` (`emptyMessage` `No {tab label, lower case} yet.`).
- Today the page loads all four types with `Promise.all`. Now a type loads the first time its tab becomes active, and stays cached for the visit: a ref of requested types stops a revisit, or React StrictMode's second effect run, from fetching again.
- vcs-ui `Tabs` renders only the active panel's content, so only the open tab's form and list are mounted.

**`ColorsAndSizesPage`** gets an `AdminPageHeader` titled `Colours & Sizes`, then two `FormSection`s, `Colours` and `Sizes`, one column below lg and side by side from lg (1024px).
- A colour row shows a square swatch (inline `background` from the API hex, the one allowed inline colour, with a 1px `--brand-taupe` border), the name, the hex, and `Delete`.
- A size row shows the name and `Delete`.

Both pages lose their dead `useDragSort` tables, `DragIcon`s and table CSS. Every `onReorder` awaits `reorderAttributes` / `reorderColors` / `reorderSizes` with `toSortOrders(ids)`, which is their real `{ id, sort_order }[]` signature, and then applies `orderByIds` (Task 8).

**Changes to existing behaviour (all deliberate):**
- **Attributes, copy from P4-10:**
  - Section headings become the tab labels.
  - The input label `New {Label}` becomes `Name`. The placeholders are unchanged.
  - The empty message `No {label} options yet.` becomes `No models yet.`, `No fits yet.`, `No materials yet.` and `No accessory styles yet.`.
  - Unchanged: `Failed to add. Please try again.`, `Failed to load attributes.` (now shown inside the tab that failed), and the confirm `Delete this {label}?` / `Delete {Label}` with `ATTRIBUTE_LABELS`.
  - The old `.replace(/s$/, '')` goes: no `ATTRIBUTE_LABELS` value ends in "s", so the strings stay identical.
- **Colours & Sizes, copy:**
  - The title `Colors & Sizes` becomes `Colours & Sizes`, and the section `Colors` becomes `Colours` (British spelling for new copy).
  - `No colors added yet.` becomes `No colours added yet.`.
  - Verbatim: `No sizes added yet.`, `Failed to add color.`, `Failed to add size.`, `Failed to load data.`, `Delete this color?` / `Delete Color`, `Delete this size?` / `Delete Size`, the `Name` and `New size` labels, and the placeholders.
- **Delete failures:** on both pages they were unhandled promise rejections (`void onDelete(…)` with no catch). They now toast `Failed to delete. Please try again.` (new copy), and the row stays.
- **Delete buttons:** the icon-only buttons (`aria-label="Delete"`) become tertiary `Delete` buttons, labelled `Delete {name}`.
- **Colour picker label:** today's `<label>Colour</label>` isn't tied to the input, which is named `Pick colour` by `aria-label`. It becomes `<label htmlFor>` `Colour`, so the picker's accessible name is its visible label.
- **Swatch:** the round swatch (`border-radius: 50%`) becomes square, per the square-corners constraint. The hard-coded `#ccc` fallback becomes `var(--surface)` when the API has no hex.

**Test approach:** both page tests mock `SortableList` with the same stand-in as Tasks 8 and 9.
- Why: drag, move buttons, announcement and revert are covered by Task 2's tests. These tests prove each list's `onReorder` calls its own API (`reorderAttributes`, `reorderColors`, `reorderSizes`) with `sort_order` payloads and lets a failure reject.

**Verified in spike** (`src/__spike_C__`, since deleted), vcs-ui 0.31.1 in jsdom:
- **`Tabs`:**
  - It renders `role="tablist"`, with `role="tab"` buttons (`aria-selected`, roving `tabindex`) and one `role="tabpanel"` per item.
  - Only the active panel has content; the others are empty and `hidden`, so `getAllByRole('tabpanel')` returns 1.
  - `user.click(getByRole('tab', { name }))` calls `onChange(value)` and, with `value` controlled, swaps the content. Arrow keys also call `onChange`.
- **Native colour input:** user-event can't type into `<input type="color">`, so the test sets it with `fireEvent.change(input, { target: { value: '#1d3a8a' } })`.
- **Swatch style:** `toHaveStyle({ background: '#000000' })` on the swatch passes, and fails for `#ffffff`, so the assertion is real.
- **Complete code:** both pages and tests below passed against stand-ins of the Task 2 components (10 + 11 tests), with no stderr output, and `tsc` was clean.

**Files:**
- Rewrite: `frontend/src/pages/admin/AttributesPage.tsx`, `frontend/src/pages/admin/AttributesPage.module.css`
- Create: `frontend/src/pages/admin/AttributesPage.test.tsx`
- Rewrite: `frontend/src/pages/admin/ColorsAndSizesPage.tsx`, `frontend/src/pages/admin/ColorsAndSizesPage.module.css`
- Create: `frontend/src/pages/admin/ColorsAndSizesPage.test.tsx`
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes:
  - Task 2:
    - `AdminPageHeader({ title, description?, actions? })`
    - `FormSection({ title, description?, children })`, which renders a vcs-ui `Card` with an `h2` title
    - `SortableList<T extends { id: string }>({ label, items, itemName, renderItem, onReorder: (orderedIds: string[]) => Promise<void>, emptyMessage })`
  - Task 8, from `utils/reorder.ts`:
    - `orderByIds<T extends { readonly id: string }>(items: readonly T[], orderedIds: readonly string[]): T[]`
    - `toSortOrders(orderedIds: readonly string[]): { id: string; sort_order: number }[]`
  - `api/refData`:
    - Types: `interface RefItem { id; name; hex?; sort_order }`, `type AttributeType = 'model' | 'fit' | 'material' | 'accessory_style'`, `ATTRIBUTE_LABELS: Record<AttributeType, string>`.
    - Attributes: `getRefAttributes(type): Promise<RefItem[]>`, `addRefAttribute(type, name): Promise<RefItem>`, `deleteRefAttribute(id): Promise<void>`, `reorderAttributes(items: { id: string; sort_order: number }[]): Promise<void>`.
    - Colours: `getRefColors()`, `addRefColor(name, hex)`, `deleteRefColor(id)`, `reorderColors(items)`.
    - Sizes: `getRefSizes()`, `addRefSize(name)`, `deleteRefSize(id)`, `reorderSizes(items)`.
  - Also: `useConfirm()`; `Button`, `Input`, `PageLoader` from `components/ui`; vcs-ui `Box`, `Stack`, `Tabs`, `useToast`.
- Produces:
  - `AttributesPage` and `ColorsAndSizesPage` keep their named exports and routes (`/admin/attributes`, `/admin/colors-sizes`).
  - `ATTRIBUTE_LABELS` stays in `api/refData.ts`, because `ProductFormPage` uses it.

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/pages/admin/AttributesPage.test.tsx`:

```tsx
import type { ReactNode } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ToastProvider } from '@shehandon/vcs-ui'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AttributeType, RefItem } from '../../api/refData'
import { AttributesPage } from './AttributesPage'

const mockGetRefAttributes = vi.hoisted(() => vi.fn())
const mockAddRefAttribute = vi.hoisted(() => vi.fn())
const mockDeleteRefAttribute = vi.hoisted(() => vi.fn())
const mockReorderAttributes = vi.hoisted(() => vi.fn())
const mockConfirm = vi.hoisted(() => vi.fn())
// What each onReorder call settled with: null when it resolved, the error when it rejected.
const reorder = vi.hoisted(() => ({ outcomes: [] as Promise<unknown>[] }))

vi.mock('../../api/refData', () => ({
  ATTRIBUTE_LABELS: { model: 'Model', fit: 'Fit', material: 'Material', accessory_style: 'Accessory Style' },
  getRefAttributes: mockGetRefAttributes,
  addRefAttribute: mockAddRefAttribute,
  deleteRefAttribute: mockDeleteRefAttribute,
  reorderAttributes: mockReorderAttributes,
}))

vi.mock('../../contexts/ConfirmContext', () => ({ useConfirm: () => mockConfirm }))

// SortableList's drag, move buttons, announcements and revert are tested in its own file.
// This stand-in renders the rows and exposes one button that saves the reversed order,
// so these tests check what the page renders per row and which API its onReorder calls.
vi.mock('../../components/admin/SortableList', () => ({
  SortableList: ({ label, items, renderItem, onReorder, emptyMessage }: {
    readonly label: string
    readonly items: readonly RefItem[]
    readonly renderItem: (item: RefItem) => ReactNode
    readonly onReorder: (orderedIds: string[]) => Promise<void>
    readonly emptyMessage: string
  }) => (
    <>
      <button
        type="button"
        onClick={() => {
          const ids = [...items].reverse().map((item) => item.id)
          reorder.outcomes.push(onReorder(ids).then(() => null, (error: unknown) => error))
        }}
      >
        Reverse {label}
      </button>
      {items.length === 0 ? <p>{emptyMessage}</p> : (
        <ul aria-label={label}>{items.map((item) => <li key={item.id}>{renderItem(item)}</li>)}</ul>
      )}
    </>
  ),
}))

const BY_TYPE: Record<AttributeType, RefItem[]> = {
  model: [{ id: 'm1', name: 'Classic', sort_order: 0 }, { id: 'm2', name: 'Oversized', sort_order: 10 }],
  fit: [{ id: 'f1', name: 'Slim Fit', sort_order: 0 }],
  material: [{ id: 'ma1', name: 'Cotton', sort_order: 0 }],
  accessory_style: [],
}

function renderPage() {
  const user = userEvent.setup()
  render(<ToastProvider><AttributesPage /></ToastProvider>)
  return user
}

function rowNames(label: string) {
  return within(screen.getByRole('list', { name: label })).getAllByRole('listitem').map((row) => row.textContent)
}

beforeEach(() => {
  vi.resetAllMocks()
  reorder.outcomes = []
  mockGetRefAttributes.mockImplementation((type: AttributeType) => Promise.resolve(BY_TYPE[type]))
  mockConfirm.mockResolvedValue(true)
})

describe('AttributesPage', () => {
  it('opens on the Models tab and loads only the models', async () => {
    renderPage()
    expect(await screen.findByText('Classic')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Attributes' })).toBeInTheDocument()
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Models', 'Fits', 'Materials', 'Accessory styles'])
    expect(screen.getByRole('tab', { name: 'Models' })).toHaveAttribute('aria-selected', 'true')
    expect(mockGetRefAttributes).toHaveBeenCalledTimes(1)
    expect(mockGetRefAttributes).toHaveBeenCalledWith('model')
  })

  it('loads a type when its tab is first opened and reuses it afterwards', async () => {
    const user = renderPage()
    await screen.findByText('Classic')
    await user.click(screen.getByRole('tab', { name: 'Fits' }))
    expect(await screen.findByText('Slim Fit')).toBeInTheDocument()
    expect(screen.queryByText('Classic')).not.toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Models' }))
    expect(screen.getByText('Classic')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Fits' }))
    expect(screen.getByText('Slim Fit')).toBeInTheDocument()
    expect(mockGetRefAttributes.mock.calls).toEqual([['model'], ['fit']])
  })

  it('shows the empty message for a type with no options', async () => {
    const user = renderPage()
    await screen.findByText('Classic')
    await user.click(screen.getByRole('tab', { name: 'Accessory styles' }))
    expect(await screen.findByText('No accessory styles yet.')).toBeInTheDocument()
  })

  it('shows an alert when a type fails to load', async () => {
    mockGetRefAttributes.mockRejectedValue(new Error('Network error'))
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load attributes.')
  })

  it('adds an option to the open type', async () => {
    mockAddRefAttribute.mockResolvedValue({ id: 'f2', name: 'Relaxed', sort_order: 10 })
    const user = renderPage()
    await screen.findByText('Classic')
    await user.click(screen.getByRole('tab', { name: 'Fits' }))
    await user.type(await screen.findByRole('textbox', { name: 'Name' }), ' Relaxed ')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    await waitFor(() => expect(rowNames('Fits')[1]).toContain('Relaxed'))
    expect(mockAddRefAttribute).toHaveBeenCalledWith('fit', 'Relaxed')
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('')
  })

  it('shows an alert when adding fails', async () => {
    mockAddRefAttribute.mockRejectedValue(new Error('Network error'))
    const user = renderPage()
    await user.type(await screen.findByRole('textbox', { name: 'Name' }), 'Cropped')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to add. Please try again.')
  })

  it('deletes an option after the confirm', async () => {
    mockDeleteRefAttribute.mockResolvedValue(undefined)
    const user = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Delete Classic' }))
    await waitFor(() => expect(screen.queryByText('Classic')).not.toBeInTheDocument())
    expect(mockConfirm).toHaveBeenCalledWith('Delete this model?', { title: 'Delete Model', confirmLabel: 'Delete', variant: 'danger' })
    expect(mockDeleteRefAttribute).toHaveBeenCalledWith('m1')
  })

  it('toasts when a delete fails', async () => {
    mockDeleteRefAttribute.mockRejectedValue(new Error('Network error'))
    const user = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Delete Classic' }))
    expect(await screen.findByText('Failed to delete. Please try again.')).toBeInTheDocument()
    expect(screen.getByText('Classic')).toBeInTheDocument()
  })

  it('saves a new order with reorderAttributes and keeps it', async () => {
    mockReorderAttributes.mockResolvedValue(undefined)
    const user = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Reverse Models' }))
    await waitFor(() => expect(rowNames('Models')[0]).toContain('Oversized'))
    expect(mockReorderAttributes).toHaveBeenCalledWith([{ id: 'm2', sort_order: 0 }, { id: 'm1', sort_order: 10 }])
  })

  it('rejects a failed reorder so SortableList restores the order', async () => {
    mockReorderAttributes.mockRejectedValue(new Error('Network error'))
    const user = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Reverse Models' }))
    expect(await reorder.outcomes[0]).toEqual(new Error('Network error'))
    expect(rowNames('Models')[0]).toContain('Classic')
  })
})
```

Create `frontend/src/pages/admin/ColorsAndSizesPage.test.tsx`:

```tsx
import type { ReactNode } from 'react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ToastProvider } from '@shehandon/vcs-ui'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RefItem } from '../../api/refData'
import { ColorsAndSizesPage } from './ColorsAndSizesPage'

const mockGetRefColors = vi.hoisted(() => vi.fn())
const mockAddRefColor = vi.hoisted(() => vi.fn())
const mockDeleteRefColor = vi.hoisted(() => vi.fn())
const mockReorderColors = vi.hoisted(() => vi.fn())
const mockGetRefSizes = vi.hoisted(() => vi.fn())
const mockAddRefSize = vi.hoisted(() => vi.fn())
const mockDeleteRefSize = vi.hoisted(() => vi.fn())
const mockReorderSizes = vi.hoisted(() => vi.fn())
const mockConfirm = vi.hoisted(() => vi.fn())
// What each onReorder call settled with: null when it resolved, the error when it rejected.
const reorder = vi.hoisted(() => ({ outcomes: [] as Promise<unknown>[] }))

vi.mock('../../api/refData', () => ({
  getRefColors: mockGetRefColors,
  addRefColor: mockAddRefColor,
  deleteRefColor: mockDeleteRefColor,
  reorderColors: mockReorderColors,
  getRefSizes: mockGetRefSizes,
  addRefSize: mockAddRefSize,
  deleteRefSize: mockDeleteRefSize,
  reorderSizes: mockReorderSizes,
}))

vi.mock('../../contexts/ConfirmContext', () => ({ useConfirm: () => mockConfirm }))

// SortableList's drag, move buttons, announcements and revert are tested in its own file.
// This stand-in renders the rows and exposes one button that saves the reversed order,
// so these tests check what the page renders per row and which API its onReorder calls.
vi.mock('../../components/admin/SortableList', () => ({
  SortableList: ({ label, items, renderItem, onReorder, emptyMessage }: {
    readonly label: string
    readonly items: readonly RefItem[]
    readonly renderItem: (item: RefItem) => ReactNode
    readonly onReorder: (orderedIds: string[]) => Promise<void>
    readonly emptyMessage: string
  }) => (
    <>
      <button
        type="button"
        onClick={() => {
          const ids = [...items].reverse().map((item) => item.id)
          reorder.outcomes.push(onReorder(ids).then(() => null, (error: unknown) => error))
        }}
      >
        Reverse {label}
      </button>
      {items.length === 0 ? <p>{emptyMessage}</p> : (
        <ul aria-label={label}>{items.map((item) => <li key={item.id}>{renderItem(item)}</li>)}</ul>
      )}
    </>
  ),
}))

const BLACK: RefItem = { id: 'col1', name: 'Black', hex: '#000000', sort_order: 0 }
const IVORY: RefItem = { id: 'col2', name: 'Ivory', hex: '#f4f1ea', sort_order: 10 }
const SMALL: RefItem = { id: 's1', name: 'S', sort_order: 0 }
const MEDIUM: RefItem = { id: 's2', name: 'M', sort_order: 10 }

function renderPage() {
  const user = userEvent.setup()
  render(<ToastProvider><ColorsAndSizesPage /></ToastProvider>)
  return user
}

/** The add form that holds the field labelled `fieldName` ("Name" for colours, "New size" for sizes). */
function formOf(fieldName: string) {
  const form = screen.getByRole('textbox', { name: fieldName }).closest('form')
  if (!form) throw new Error(`No form for ${fieldName}`)
  return form
}

function rowNames(label: string) {
  return within(screen.getByRole('list', { name: label })).getAllByRole('listitem').map((row) => row.textContent)
}

beforeEach(() => {
  vi.resetAllMocks()
  reorder.outcomes = []
  mockGetRefColors.mockResolvedValue([BLACK, IVORY])
  mockGetRefSizes.mockResolvedValue([SMALL, MEDIUM])
  mockConfirm.mockResolvedValue(true)
})

describe('ColorsAndSizesPage', () => {
  it('lists colours with their swatch and hex, and sizes, in two sections', async () => {
    renderPage()
    expect(await screen.findByText('Black')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Colours & Sizes' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Colours' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Sizes' })).toBeInTheDocument()
    const black = within(screen.getByRole('list', { name: 'Colours' })).getAllByRole('listitem')[0]
    expect(within(black).getByText('#000000')).toBeInTheDocument()
    expect(black.querySelector('[aria-hidden="true"]')).toHaveStyle({ background: '#000000' })
    expect(rowNames('Sizes')).toEqual(['SDelete', 'MDelete'])
  })

  it('shows the empty messages when there are no colours or sizes', async () => {
    mockGetRefColors.mockResolvedValue([])
    mockGetRefSizes.mockResolvedValue([])
    renderPage()
    expect(await screen.findByText('No colours added yet.')).toBeInTheDocument()
    expect(screen.getByText('No sizes added yet.')).toBeInTheDocument()
  })

  it('shows an alert when the data fails to load', async () => {
    mockGetRefSizes.mockRejectedValue(new Error('Network error'))
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load data.')
  })

  it('adds a colour with the picked hex', async () => {
    mockAddRefColor.mockResolvedValue({ id: 'col3', name: 'Navy', hex: '#1d3a8a', sort_order: 20 })
    const user = renderPage()
    await screen.findByText('Black')
    const colours = formOf('Name')
    // user-event cannot drive a native colour picker; a change event sets its value.
    fireEvent.change(within(colours).getByLabelText('Colour'), { target: { value: '#1d3a8a' } })
    expect(within(colours).getByText('#1d3a8a')).toBeInTheDocument()
    await user.type(within(colours).getByRole('textbox', { name: 'Name' }), 'Navy')
    await user.click(within(colours).getByRole('button', { name: 'Add' }))
    await waitFor(() => expect(rowNames('Colours')[2]).toContain('Navy'))
    expect(mockAddRefColor).toHaveBeenCalledWith('Navy', '#1d3a8a')
  })

  it('adds a size', async () => {
    mockAddRefSize.mockResolvedValue({ id: 's3', name: 'XL', sort_order: 20 })
    const user = renderPage()
    await screen.findByText('Black')
    const sizes = formOf('New size')
    await user.type(within(sizes).getByRole('textbox', { name: 'New size' }), 'XL')
    await user.click(within(sizes).getByRole('button', { name: 'Add' }))
    await waitFor(() => expect(rowNames('Sizes')[2]).toContain('XL'))
    expect(mockAddRefSize).toHaveBeenCalledWith('XL')
  })

  it('shows an alert in the section when adding fails', async () => {
    mockAddRefColor.mockRejectedValue(new Error('Network error'))
    mockAddRefSize.mockRejectedValue(new Error('Network error'))
    const user = renderPage()
    await screen.findByText('Black')
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Navy')
    await user.click(within(formOf('Name')).getByRole('button', { name: 'Add' }))
    expect(await screen.findByText('Failed to add color.')).toHaveAttribute('role', 'alert')
    await user.type(screen.getByRole('textbox', { name: 'New size' }), 'XL')
    await user.click(within(formOf('New size')).getByRole('button', { name: 'Add' }))
    expect(await screen.findByText('Failed to add size.')).toHaveAttribute('role', 'alert')
  })

  it('deletes a colour after the confirm', async () => {
    mockDeleteRefColor.mockResolvedValue(undefined)
    const user = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Delete Black' }))
    await waitFor(() => expect(screen.queryByText('Black')).not.toBeInTheDocument())
    expect(mockConfirm).toHaveBeenCalledWith('Delete this color?', { title: 'Delete Color', confirmLabel: 'Delete', variant: 'danger' })
    expect(mockDeleteRefColor).toHaveBeenCalledWith('col1')
  })

  it('deletes a size after the confirm', async () => {
    mockDeleteRefSize.mockResolvedValue(undefined)
    const user = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Delete M' }))
    await waitFor(() => expect(rowNames('Sizes')).toEqual(['SDelete']))
    expect(mockConfirm).toHaveBeenCalledWith('Delete this size?', { title: 'Delete Size', confirmLabel: 'Delete', variant: 'danger' })
    expect(mockDeleteRefSize).toHaveBeenCalledWith('s2')
  })

  it('toasts when a delete fails', async () => {
    mockDeleteRefColor.mockRejectedValue(new Error('Network error'))
    const user = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Delete Black' }))
    expect(await screen.findByText('Failed to delete. Please try again.')).toBeInTheDocument()
    expect(screen.getByText('Black')).toBeInTheDocument()
  })

  it('saves new orders with reorderColors and reorderSizes and keeps them', async () => {
    mockReorderColors.mockResolvedValue(undefined)
    mockReorderSizes.mockResolvedValue(undefined)
    const user = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Reverse Colours' }))
    await waitFor(() => expect(rowNames('Colours')[0]).toContain('Ivory'))
    expect(mockReorderColors).toHaveBeenCalledWith([{ id: 'col2', sort_order: 0 }, { id: 'col1', sort_order: 10 }])
    await user.click(screen.getByRole('button', { name: 'Reverse Sizes' }))
    await waitFor(() => expect(rowNames('Sizes')).toEqual(['MDelete', 'SDelete']))
    expect(mockReorderSizes).toHaveBeenCalledWith([{ id: 's2', sort_order: 0 }, { id: 's1', sort_order: 10 }])
  })

  it('rejects a failed reorder so SortableList restores the order', async () => {
    mockReorderColors.mockRejectedValue(new Error('Network error'))
    const user = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Reverse Colours' }))
    expect(await reorder.outcomes[0]).toEqual(new Error('Network error'))
    expect(rowNames('Colours')[0]).toContain('Black')
  })
})
```

- [ ] **Step 2: Run them to verify they fail**

Run (from `frontend/`): `npx vitest run src/pages/admin/AttributesPage.test.tsx src/pages/admin/ColorsAndSizesPage.test.tsx`
Expected: FAIL, 18 of 21.
- **`AttributesPage`:** 9 of 10 fail (no tabs, no textbox `Name`, no `Delete Classic` or `Reverse Models`). `shows an alert when a type fails to load` already passes, because that copy doesn't change.
- **`ColorsAndSizesPage`:** 9 of 11 fail (no heading `Colours & Sizes`, no `No colours added yet.`, no picker labelled `Colour`, no lists named `Colours` / `Sizes`).
  - `shows an alert when the data fails to load` already passes.
  - `shows an alert in the section when adding fails` already passes too, because today's add forms already show `Failed to add color.` / `Failed to add size.` as `role="alert"`.

- [ ] **Step 3: Rewrite the Attributes page**

Replace the whole of `frontend/src/pages/admin/AttributesPage.tsx` with:

```tsx
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Box, Stack, Tabs, useToast } from '@shehandon/vcs-ui'
import { ATTRIBUTE_LABELS, addRefAttribute, deleteRefAttribute, getRefAttributes, reorderAttributes } from '../../api/refData'
import type { AttributeType, RefItem } from '../../api/refData'
import { AdminPageHeader } from '../../components/admin/AdminPageHeader'
import { SortableList } from '../../components/admin/SortableList'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { PageLoader } from '../../components/ui/PageLoader'
import { useConfirm } from '../../contexts/ConfirmContext'
import { orderByIds, toSortOrders } from '../../utils/reorder'
import styles from './AttributesPage.module.css'

interface AttributeTab {
  readonly type: AttributeType
  /** Tab label; its lower-case form names the empty list ("No models yet."). */
  readonly label: string
  readonly placeholder: string
}

const TABS: readonly AttributeTab[] = [
  { type: 'model', label: 'Models', placeholder: 'e.g. Classic' },
  { type: 'fit', label: 'Fits', placeholder: 'e.g. Slim Fit' },
  { type: 'material', label: 'Materials', placeholder: 'e.g. Cotton' },
  { type: 'accessory_style', label: 'Accessory styles', placeholder: 'e.g. Handbag' },
]

interface PanelProps {
  readonly tab: AttributeTab
  /** undefined until the type has loaded. */
  readonly items: readonly RefItem[] | undefined
  readonly loadFailed: boolean
  readonly onAdd: (name: string) => Promise<void>
  readonly onDelete: (item: RefItem) => Promise<void>
  readonly onReorder: (orderedIds: string[]) => Promise<void>
}

function AttributePanel({ tab, items, loadFailed, onAdd, onDelete, onReorder }: PanelProps) {
  const [newName, setNewName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    const name = newName.trim()
    if (!name) return
    setAddError(null)
    setSubmitting(true)
    try {
      await onAdd(name)
      setNewName('')
    } catch {
      setAddError('Failed to add. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loadFailed) return <p role="alert" className={styles.error}>Failed to load attributes.</p>
  if (!items) return <PageLoader />

  return (
    <div className={styles.panel}>
      {addError && <p role="alert" className={styles.error}>{addError}</p>}
      <Stack as="form" direction="row" align="end" wrap gap="3" onSubmit={(e) => void handleAdd(e)} className={styles.form}>
        <div className={styles.nameField}>
          <Input label="Name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={tab.placeholder} required />
        </div>
        <Button type="submit" loading={submitting}>Add</Button>
      </Stack>
      <SortableList
        label={tab.label}
        items={items}
        itemName={(item) => item.name}
        renderItem={(item) => (
          <div className={styles.item}>
            <span className={styles.itemName}>{item.name}</span>
            <Button variant="tertiary" size="sm" onClick={() => void onDelete(item)} aria-label={`Delete ${item.name}`}>
              Delete
            </Button>
          </div>
        )}
        onReorder={onReorder}
        emptyMessage={`No ${tab.label.toLowerCase()} yet.`}
      />
    </div>
  )
}

/** Admin product attributes, one tab per type; each type loads when its tab is first opened. Route: /admin/attributes. */
export function AttributesPage() {
  const confirm = useConfirm()
  const { toast } = useToast()
  const [active, setActive] = useState<AttributeType>('model')
  const [items, setItems] = useState<Partial<Record<AttributeType, RefItem[]>>>({})
  const [failed, setFailed] = useState<Partial<Record<AttributeType, boolean>>>({})
  // Types already requested, so a revisited tab uses the cached list instead of fetching again.
  const requested = useRef(new Set<AttributeType>())

  useEffect(() => {
    if (requested.current.has(active)) return
    requested.current.add(active)
    getRefAttributes(active)
      .then((list) => setItems((prev) => ({ ...prev, [active]: list })))
      .catch(() => setFailed((prev) => ({ ...prev, [active]: true })))
  }, [active])

  function handleTabChange(value: string) {
    const tab = TABS.find((t) => t.type === value)
    if (tab) setActive(tab.type)
  }

  async function handleAdd(type: AttributeType, name: string) {
    const item = await addRefAttribute(type, name)
    setItems((prev) => ({ ...prev, [type]: [...(prev[type] ?? []), item] }))
  }

  async function handleDelete(type: AttributeType, item: RefItem) {
    const label = ATTRIBUTE_LABELS[type]
    const ok = await confirm(`Delete this ${label.toLowerCase()}?`, { title: `Delete ${label}`, confirmLabel: 'Delete', variant: 'danger' })
    if (!ok) return
    try {
      await deleteRefAttribute(item.id)
      setItems((prev) => ({ ...prev, [type]: (prev[type] ?? []).filter((a) => a.id !== item.id) }))
    } catch {
      toast({ title: 'Failed to delete. Please try again.', variant: 'danger' })
    }
  }

  // SortableList has already moved the rows and restores them if this rejects.
  async function handleReorder(type: AttributeType, orderedIds: string[]) {
    await reorderAttributes(toSortOrders(orderedIds))
    setItems((prev) => ({ ...prev, [type]: orderByIds(prev[type] ?? [], orderedIds) }))
  }

  return (
    <Box px={{ base: '4', md: '8' }} py={{ base: '6', md: '12' }}>
      <AdminPageHeader title="Attributes" />
      <Tabs
        variant="line"
        value={active}
        onChange={handleTabChange}
        items={TABS.map((tab) => ({
          value: tab.type,
          label: tab.label,
          // vcs-ui Tabs renders only the active panel, so only the open tab's list mounts.
          content: (
            <AttributePanel
              tab={tab}
              items={items[tab.type]}
              loadFailed={failed[tab.type] ?? false}
              onAdd={(name) => handleAdd(tab.type, name)}
              onDelete={(item) => handleDelete(tab.type, item)}
              onReorder={(orderedIds) => handleReorder(tab.type, orderedIds)}
            />
          ),
        }))}
      />
    </Box>
  )
}
```

Replace the whole of `frontend/src/pages/admin/AttributesPage.module.css` with:

```css
/* Tabs come from vcs-ui; the rows, drag handle and move buttons from components/admin/SortableList. */
.panel {
  padding-top: var(--sp-6);
}

.form {
  margin-bottom: var(--sp-6);
}

.nameField {
  flex: 1 1 16rem;
}

.item {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-3) var(--sp-6);
  min-width: 0;
}

.itemName {
  flex: 1 1 10rem;
  min-width: 0;
  overflow-wrap: anywhere;
  font-size: 0.875rem;
  color: var(--text);
}

.error {
  margin-bottom: var(--sp-4);
  font-size: 0.8125rem;
  color: var(--danger);
}
```

- [ ] **Step 4: Rewrite the Colours & Sizes page**

Replace the whole of `frontend/src/pages/admin/ColorsAndSizesPage.tsx` with:

```tsx
import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Box, Stack, useToast } from '@shehandon/vcs-ui'
import {
  addRefColor, addRefSize, deleteRefColor, deleteRefSize, getRefColors, getRefSizes, reorderColors, reorderSizes,
} from '../../api/refData'
import type { RefItem } from '../../api/refData'
import { AdminPageHeader } from '../../components/admin/AdminPageHeader'
import { FormSection } from '../../components/admin/FormSection'
import { SortableList } from '../../components/admin/SortableList'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { PageLoader } from '../../components/ui/PageLoader'
import { useConfirm } from '../../contexts/ConfirmContext'
import { orderByIds, toSortOrders } from '../../utils/reorder'
import styles from './ColorsAndSizesPage.module.css'

interface SectionProps {
  readonly items: readonly RefItem[]
  readonly onDelete: (id: string) => Promise<void>
  readonly onReorder: (orderedIds: string[]) => Promise<void>
}

function DeleteButton({ item, onDelete }: { readonly item: RefItem; readonly onDelete: (id: string) => Promise<void> }) {
  return (
    <Button variant="tertiary" size="sm" onClick={() => void onDelete(item.id)} aria-label={`Delete ${item.name}`}>
      Delete
    </Button>
  )
}

// ── Colours ────────────────────────────────────────────────────────────────

interface ColoursSectionProps extends SectionProps {
  readonly onAdd: (name: string, hex: string) => Promise<void>
}

function ColoursSection({ items, onAdd, onDelete, onReorder }: ColoursSectionProps) {
  const [name, setName] = useState('')
  const [hex, setHex] = useState('#000000')
  const [submitting, setSubmitting] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)
  const pickerId = useId()

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    setAddError(null)
    setSubmitting(true)
    try {
      await onAdd(trimmed, hex)
      setName('')
      setHex('#000000')
    } catch {
      setAddError('Failed to add color.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <FormSection title="Colours">
      {addError && <p role="alert" className={styles.error}>{addError}</p>}
      <Stack as="form" direction="row" align="end" wrap gap="4" onSubmit={(e) => void handleAdd(e)} className={styles.form}>
        <div className={styles.picker}>
          <label htmlFor={pickerId} className={styles.pickerLabel}>Colour</label>
          <Stack direction="row" align="center" gap="3">
            <input id={pickerId} type="color" className={styles.pickerInput} value={hex} onChange={(e) => setHex(e.target.value)} />
            <span className={styles.hex}>{hex}</span>
          </Stack>
        </div>
        <div className={styles.nameField}>
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Midnight Black" required />
        </div>
        <Button type="submit" loading={submitting}>Add</Button>
      </Stack>
      <SortableList
        label="Colours"
        items={items}
        itemName={(item) => item.name}
        renderItem={(item) => (
          <div className={styles.item}>
            {/* The hex is data from the API: the one inline colour allowed. */}
            <span className={styles.swatch} style={item.hex ? { background: item.hex } : undefined} aria-hidden="true" />
            <span className={styles.itemName}>{item.name}</span>
            {item.hex && <span className={styles.hex}>{item.hex}</span>}
            <DeleteButton item={item} onDelete={onDelete} />
          </div>
        )}
        onReorder={onReorder}
        emptyMessage="No colours added yet."
      />
    </FormSection>
  )
}

// ── Sizes ──────────────────────────────────────────────────────────────────

interface SizesSectionProps extends SectionProps {
  readonly onAdd: (name: string) => Promise<void>
}

function SizesSection({ items, onAdd, onDelete, onReorder }: SizesSectionProps) {
  const [newName, setNewName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    const trimmed = newName.trim()
    if (!trimmed) return
    setAddError(null)
    setSubmitting(true)
    try {
      await onAdd(trimmed)
      setNewName('')
    } catch {
      setAddError('Failed to add size.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <FormSection title="Sizes">
      {addError && <p role="alert" className={styles.error}>{addError}</p>}
      <Stack as="form" direction="row" align="end" wrap gap="3" onSubmit={(e) => void handleAdd(e)} className={styles.form}>
        <div className={styles.nameField}>
          <Input label="New size" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. M, 42, One Size" required />
        </div>
        <Button type="submit" loading={submitting}>Add</Button>
      </Stack>
      <SortableList
        label="Sizes"
        items={items}
        itemName={(item) => item.name}
        renderItem={(item) => (
          <div className={styles.item}>
            <span className={styles.itemName}>{item.name}</span>
            <DeleteButton item={item} onDelete={onDelete} />
          </div>
        )}
        onReorder={onReorder}
        emptyMessage="No sizes added yet."
      />
    </FormSection>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

/** Admin colours and sizes, two reorderable lists side by side from lg. Route: /admin/colors-sizes. */
export function ColorsAndSizesPage() {
  const confirm = useConfirm()
  const { toast } = useToast()
  const [colors, setColors] = useState<RefItem[]>([])
  const [sizes, setSizes] = useState<RefItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([getRefColors(), getRefSizes()])
      .then(([c, s]) => { setColors(c); setSizes(s) })
      .catch(() => setLoadError('Failed to load data.'))
      .finally(() => setLoading(false))
  }, [])

  async function handleAddColor(name: string, hex: string) {
    const item = await addRefColor(name, hex)
    setColors((prev) => [...prev, item])
  }

  async function handleDeleteColor(id: string) {
    const ok = await confirm('Delete this color?', { title: 'Delete Color', confirmLabel: 'Delete', variant: 'danger' })
    if (!ok) return
    try {
      await deleteRefColor(id)
      setColors((prev) => prev.filter((c) => c.id !== id))
    } catch {
      toast({ title: 'Failed to delete. Please try again.', variant: 'danger' })
    }
  }

  // SortableList has already moved the rows and restores them if this rejects.
  async function handleReorderColors(orderedIds: string[]) {
    await reorderColors(toSortOrders(orderedIds))
    setColors((prev) => orderByIds(prev, orderedIds))
  }

  async function handleAddSize(name: string) {
    const item = await addRefSize(name)
    setSizes((prev) => [...prev, item])
  }

  async function handleDeleteSize(id: string) {
    const ok = await confirm('Delete this size?', { title: 'Delete Size', confirmLabel: 'Delete', variant: 'danger' })
    if (!ok) return
    try {
      await deleteRefSize(id)
      setSizes((prev) => prev.filter((s) => s.id !== id))
    } catch {
      toast({ title: 'Failed to delete. Please try again.', variant: 'danger' })
    }
  }

  async function handleReorderSizes(orderedIds: string[]) {
    await reorderSizes(toSortOrders(orderedIds))
    setSizes((prev) => orderByIds(prev, orderedIds))
  }

  return (
    <Box px={{ base: '4', md: '8' }} py={{ base: '6', md: '12' }}>
      <AdminPageHeader title="Colours & Sizes" />
      {loading && <PageLoader />}
      {loadError && <p role="alert" className={styles.error}>{loadError}</p>}
      {!loading && !loadError && (
        <div className={styles.sections}>
          <ColoursSection items={colors} onAdd={handleAddColor} onDelete={handleDeleteColor} onReorder={handleReorderColors} />
          <SizesSection items={sizes} onAdd={handleAddSize} onDelete={handleDeleteSize} onReorder={handleReorderSizes} />
        </div>
      )}
    </Box>
  )
}
```

Replace the whole of `frontend/src/pages/admin/ColorsAndSizesPage.module.css` with:

```css
/* Sections are FormSection cards, the rows come from components/admin/SortableList. */
.sections {
  display: grid;
  gap: var(--sp-8);
}

@media (min-width: 1024px) {
  .sections {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
  }
}

.form {
  margin-bottom: var(--sp-6);
}

.nameField {
  flex: 1 1 12rem;
}

.picker {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}

.pickerLabel {
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.pickerInput {
  width: 2.875rem;
  height: 2.875rem;
  padding: 0.125rem;
  border: 1px solid var(--brand-taupe);
  background: none;
  cursor: pointer;
}

.pickerInput::-webkit-color-swatch-wrapper {
  padding: 0;
}

.pickerInput::-webkit-color-swatch {
  border: none;
}

.item {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-3) var(--sp-4);
  min-width: 0;
}

.swatch {
  flex-shrink: 0;
  width: 1.25rem;
  height: 1.25rem;
  border: 1px solid var(--brand-taupe);
  background: var(--surface);
}

.itemName {
  flex: 1 1 8rem;
  min-width: 0;
  overflow-wrap: anywhere;
  font-size: 0.875rem;
  color: var(--text);
}

.hex {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.75rem;
  letter-spacing: 0.04em;
  color: var(--text-muted);
}

.error {
  margin-bottom: var(--sp-4);
  font-size: 0.8125rem;
  color: var(--danger);
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npx vitest run src/pages/admin/AttributesPage.test.tsx src/pages/admin/ColorsAndSizesPage.test.tsx`
Expected: PASS, 21 tests (10 + 11), with no stderr output.

Then check that the dead code is gone:
Run: `grep -nE "useDragSort|DragIcon|<table|rowDragging|border-radius|#ccc" src/pages/admin/AttributesPage.tsx src/pages/admin/AttributesPage.module.css src/pages/admin/ColorsAndSizesPage.tsx src/pages/admin/ColorsAndSizesPage.module.css`
Expected: no output.

Then check that `useDragSort` is now used only by `SortableList`:
Run: `grep -rln "useDragSort" src`
Expected: exactly `src/hooks/useDragSort.ts` and `src/components/admin/SortableList.tsx`, plus its test if Task 2 references the hook there.

- [ ] **Step 6: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  385 passed (385)`, `Test Files  70 passed (70)`; build succeeds. (This task: +21 tests, +2 test files.)

New tests:
- `AttributesPage`:
  - `opens on the Models tab and loads only the models`
  - `loads a type when its tab is first opened and reuses it afterwards`
  - `shows the empty message for a type with no options`
  - `shows an alert when a type fails to load`
  - `adds an option to the open type`
  - `shows an alert when adding fails`
  - `deletes an option after the confirm`
  - `toasts when a delete fails`
  - `saves a new order with reorderAttributes and keeps it`
  - `rejects a failed reorder so SortableList restores the order`
- `ColorsAndSizesPage`:
  - `lists colours with their swatch and hex, and sizes, in two sections`
  - `shows the empty messages when there are no colours or sizes`
  - `shows an alert when the data fails to load`
  - `adds a colour with the picked hex`
  - `adds a size`
  - `shows an alert in the section when adding fails`
  - `deletes a colour after the confirm`
  - `deletes a size after the confirm`
  - `toasts when a delete fails`
  - `saves new orders with reorderColors and reorderSizes and keeps them`
  - `rejects a failed reorder so SortableList restores the order`

No tests are removed.

- [ ] **Step 7 (controller): Browser check, read-only, with a write guard**

Run this against the running dev servers; never start or restart them. The dev backend uses the **production** database.
- Nothing may be added, deleted or reordered. Don't press `Add` or `Delete`, and don't change the colour picker.
- Reorder checks run only behind the guard below, which records every non-GET request and fails it inside the page, so it is never sent.
- If the automation browser has no admin session, ask the owner to sign in. Never type a password.

**Attributes**

1. At 1440 px, open `http://localhost:5173/admin/attributes`.
   - There is exactly one `h1`, `Attributes`.
   - The tabs read `Models`, `Fits`, `Materials`, `Accessory styles`, with `Models` selected.
   - With `read_network_requests`: exactly one `GET /admin/ref/attributes?type=model` and no request for another type.
   - The panel shows a `Name` field, `Add`, and a list named `Models` with one item per model in the response, or `No models yet.`.
2. **Lazy loading and the cache:**
   - Click `Fits`. There is one new `GET /admin/ref/attributes?type=fit`, and the panel shows the fits.
   - Click `Models`, then `Fits` again. No further attribute requests are made.
   - Press ArrowRight on the focused tab list to move to `Materials`. There is one new `type=material` request.
3. Install the write guard with `javascript_tool`:

   ```js
   window.__writeAttempts = []
   const realOpen = XMLHttpRequest.prototype.open
   const realSend = XMLHttpRequest.prototype.send
   XMLHttpRequest.prototype.open = function (method, url, ...rest) {
     this.__guard = { method: String(method).toUpperCase(), url: String(url) }
     return realOpen.call(this, method, url, ...rest)
   }
   XMLHttpRequest.prototype.send = function (body) {
     if (!this.__guard || this.__guard.method === 'GET') return realSend.call(this, body)
     window.__writeAttempts.push({ ...this.__guard, body: typeof body === 'string' ? body : null })
     // Never sent: fail it locally so axios rejects with a network error.
     setTimeout(() => this.dispatchEvent(new ProgressEvent('error')), 0)
   }
   const realFetch = window.fetch
   window.fetch = (input, init = {}) => {
     const method = String(init.method ?? 'GET').toUpperCase()
     if (method === 'GET') return realFetch(input, init)
     window.__writeAttempts.push({ method, url: String(input), body: null })
     return Promise.reject(new TypeError('Blocked by the write guard'))
   }
   'guard installed'
   ```

4. **Keyboard reorder**, on the first tab that has at least 2 items (otherwise record "skipped: no attribute type has 2 items").
   - Note its row order.
   - Focus `Move {first name} down` and press Enter.
   - `window.__writeAttempts` has exactly 1 entry:
     - `method` is `PATCH` and `url` ends with `/admin/ref/attributes/reorder`;
     - `JSON.parse(body)` lists that type's items, the first two swapped, with `sort_order` 0, 10, ….
   - Within 2 seconds, the toast `Couldn't save the new order.` appears and the rows are back in the noted order.
5. At 390 px: `document.documentElement.scrollWidth <= window.innerWidth`, and the tab list scrolls or wraps rather than overflowing the page.
6. Reload the page to drop the guard, and confirm that `window.__writeAttempts` is `undefined`.

**Colours & Sizes**

7. At 1440 px, open `http://localhost:5173/admin/colors-sizes`.
   - There is exactly one `h1`, `Colours & Sizes`, and two `h2`s, `Colours` and `Sizes`.
   - **Side by side:** the two section cards share the same `getBoundingClientRect().top` (within 1px), and the `Sizes` card's `left` is greater than the `Colours` card's `right`.
   - For each colour row:
     - its swatch (the row's `span[aria-hidden="true"][style]`) has an inline `style.background` that resolves to the hex shown beside it (compare `getComputedStyle(swatch).backgroundColor` with the hex converted to `rgb()`);
     - `getComputedStyle(swatch).borderTopColor` equals `getComputedStyle(document.documentElement).getPropertyValue('--brand-taupe')` converted to `rgb()`;
     - `borderTopWidth` is `1px`, and `borderRadius` is `0px`.
   - Names and hexes are shown exactly as received from `GET /admin/ref/colors`.
   - The picker has the visible label `Colour`, and the accessibility tree names the input `Colour`.
8. At 768 px, the `Sizes` card's `top` is greater than the `Colours` card's `bottom`, so the sections are stacked. At 390 px, `document.documentElement.scrollWidth <= window.innerWidth`.
9. At 1440 px, install the same write guard (the snippet in item 3). Then:
   - **Keyboard reorder** of `Colours` (needs at least 2 colours; otherwise record "skipped"): note the order, focus `Move {first name} down` and press Enter.
     - Exactly 1 attempt: a `PATCH` to a URL ending `/admin/ref/colors/reorder`, whose body has the first two ids swapped and `sort_order` 0, 10, ….
     - The toast `Couldn't save the new order.` appears and the order is restored.
   - **Drag reorder** of `Sizes` (needs at least 2 sizes):

     ```js
     (async () => {
       const rows = [...document.querySelector('ul[aria-label="Sizes"]').querySelectorAll('[draggable="true"]')]
       const dataTransfer = new DataTransfer()
       const fire = (el, type) => el.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer }))
       const frame = () => new Promise((resolve) => setTimeout(resolve, 50))
       fire(rows[0], 'dragstart'); await frame()
       fire(rows[1], 'dragover'); await frame()
       fire(rows[1], 'drop'); await frame()
       fire(rows[0], 'dragend'); await frame()
       return window.__writeAttempts.map((attempt) => `${attempt.method} ${attempt.url}`)
     })()
     ```

     - The last entry is a `PATCH` to a URL ending `/admin/ref/sizes/reorder`.
     - The toast appears and the sizes return to their order.
10. Reload the page to drop the guard, and confirm that `window.__writeAttempts` is `undefined`.

If any value differs from what's expected here, stop and report. Never edit the expected value.

- [ ] **Step 8: Update `CLAUDE.md`**

In "Frontend patterns", replace the bullet Task 9 wrote:

```
- Admin reorderable lists: `CategoriesPage` and `CollaboratorsAdminPage` render `components/admin/SortableList`. Each `onReorder` awaits the reorder API (categories send `toSortOrders(ids)` from `utils/reorder.ts`, `sort_order` in steps of 10; collaborators send `display_order` in steps of 10) and only then applies `orderByIds(items, ids)` to the page's own state, so a later add or delete keeps the new order. It never catches, so on failure `SortableList` restores the order and toasts. Page tests mock `SortableList` with a stand-in that renders `renderItem` and a `Reverse {label}` button calling `onReorder` with the reversed ids. `CollaboratorsAdminPage` adds and edits in a vcs-ui `Drawer` (`useDrawerFocus`, `fullScreen={useIsBelowMd()}`) whose footer `Save` button submits the form through `form={formId}`; closing it keeps the form values until the next open, so nothing changes while it slides out.
```

with:

```
- Admin reorderable lists: `CategoriesPage`, `CollaboratorsAdminPage`, `AttributesPage` and `ColorsAndSizesPage` render `components/admin/SortableList`. Each `onReorder` awaits the reorder API (categories, attributes, colours and sizes send `toSortOrders(ids)` from `utils/reorder.ts`, `sort_order` in steps of 10; collaborators send `display_order` in steps of 10) and only then applies `orderByIds(items, ids)` to the page's own state, so a later add or delete keeps the new order. It never catches, so on failure `SortableList` restores the order and toasts. Page tests mock `SortableList` with a stand-in that renders `renderItem` and a `Reverse {label}` button calling `onReorder` with the reversed ids. `CollaboratorsAdminPage` adds and edits in a vcs-ui `Drawer` (`useDrawerFocus`, `fullScreen={useIsBelowMd()}`) whose footer `Save` button submits the form through `form={formId}`; closing it keeps the form values until the next open, so nothing changes while it slides out. `AttributesPage` shows one vcs-ui `Tabs` panel per attribute type (vcs-ui renders only the active panel); a type loads the first time its tab opens and is kept for the visit. `ColorsAndSizesPage` puts its `Colours` and `Sizes` `FormSection`s side by side from lg; a colour swatch is square, with the API hex as its inline background (the one allowed inline colour) and a 1px `--brand-taupe` border. On the attribute and colour/size pages a failed delete toasts `Failed to delete. Please try again.`.
```

- [ ] **Step 9: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/pages/admin/AttributesPage.tsx frontend/src/pages/admin/AttributesPage.module.css \
  frontend/src/pages/admin/AttributesPage.test.tsx frontend/src/pages/admin/ColorsAndSizesPage.tsx \
  frontend/src/pages/admin/ColorsAndSizesPage.module.css frontend/src/pages/admin/ColorsAndSizesPage.test.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: admin attributes in lazy-loaded tabs; colours and sizes side by side on SortableList

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 11: Product form (spec §5 "Forms", P4-11)

`ProductFormPage` becomes an `AdminPageHeader` and four `FormSection` cards inside one `<form>`, ending in a `StickyActionBar`:
- **Header:** title `New product` / `Edit product`, description `Changes are saved when you press Save.`.
- **`Details`:** Name, Description, Categories (vcs-ui `Chips`).
- **`Pricing & variants`:** `Price €` (`Input type="number"`, as today), Sizes (`Chips`), **Colours** (brand `ColorSwatches`, `mode="multiple"`), then Model, Fit, Material and Accessory Style (`Chips`). Each group is shown only when its reference data is non-empty, as today.
- **`Images`:** the existing `ImageUploader`, with the limits as the section description (`Max 6, up to 10MB each.`).
- **`Visibility`:** `Switch`es `Active` and `Featured`.
- **Sticky bar:** `Cancel` (secondary `ButtonLink` → `/admin/products`) and `Save` (primary submit, `loading` while saving).

Behaviour kept from today:
- Reference data and the image limits load independently, and a failed one is ignored.
- The edit-load now calls `getAdminProduct(id)` (Task 1), which fixes B12.
- Save runs create or update, then uploads the queued images one by one through `compressImage` → `uploadProductImage`.
- All messages keep their copy: `Failed to load product. Please try again.` (inline `role="alert"`), and the toasts `Failed to save product. Please try again.`, `Product saved but some images failed to upload.` and `Product updated.` / `Product created.`. The only copy changes are the ones P4-11 makes: the title casing, and `Colors` → `Colours`.

**One bug fix (B14, found while reading the code).** Today, a new product whose images fail to upload stays on the form with `savedProductId` set. But Save still branches on the route (`isEdit`), so pressing Save again **creates a second product**. The form now updates whenever it already has a product id (the route id, or the id from its first create), so a retry updates the product. The toast copy still follows the route.

Two more changes:
- `ui/Chip` loses its only importer and is deleted (Plan 2 flagged it).
- `ImageUploader.module.css` is restyled: square cells (no `border-radius`), 3:4 thumbnails (kept), `rem` sizes, tokens only. Its TSX and behaviour don't change.

**Verified in spike (`src/__spike_D__`, deleted):**
- **vcs-ui `Chips`** renders `<div role="group" aria-label={aria-label}>` with one `<button aria-pressed>` per option; the button's name is the option label. `user.click` on a button calls `onChange` with the toggled array in `mode="multiple"`. `Chips` takes `aria-label` but no `label`, so each group has a visible `aria-hidden` caption and an `aria-label` with the same text.
- **vcs-ui `Switch`** renders `<label><input type="checkbox" role="switch">…label text</label>`. Query it with `getByRole('switch', { name: 'Active' })`; `user.click` toggles it.
- **vcs-ui `NumberInput`** has **no `label` prop**, and it commits a typed value only on blur (after `user.type(…, '12')` the `onChange` value was still `5`; after `user.tab()` it was `12`). The price therefore stays an `Input type="number"` (role `spinbutton`, name `Price €`), which P4-11 allows.
- **Validation:** the form keeps native `required` on Name and Price. In jsdom, clicking the submit button of a form with empty required fields doesn't dispatch `submit`, and `toBeInvalid()` holds on both fields.
- The page and test code below ran green in the spike (7 tests, no stderr beyond the React Router notices) against stand-ins with the exact P4-2 / Task 1 signatures, and `npx tsc` reported nothing for the spike files.
- **`position: sticky` inside vcs-ui `AppShell`** was read from `dist/style.css` and `dist/index.js`, because jsdom has no layout. `AppShell` renders `<main class="_main_…">` with `overflow: auto` inside a grid whose rows grow with the content (`min-height: 100vh`, `grid-template-rows: auto 1fr auto`). So `<main>` never scrolls (the window does), yet it is still the nearest scroll container. `position: sticky; bottom: 0` would therefore resolve against `<main>`'s full height and never stick to the viewport. `AppShell` doesn't forward `className` to `<main>`, so Task 3 targets it from the layout's own `.root` wrapper. Setting `overflow-x: clip; overflow-y: visible` keeps wide content contained without creating a scroll container. `DataGrid` scrolls inside its own scroller (`._scroller_1gt2x_1 { overflow: auto }`, defined next to its group-row styles in `index.js`), so the list pages don't depend on `<main>` scrolling. C2's no-sideways-scroll check at 390 px covers them. Controller check C5 confirms this in a real browser.
- **No page bottom padding:** a sticky bar stays in normal flow, so when the form is scrolled to its end the bar sits after the last section and covers nothing. P4-2's padding is only needed for a fixed bar. C5 checks that nothing is covered.

**Files:**
- Rewrite: `frontend/src/pages/admin/ProductFormPage.tsx`, `frontend/src/pages/admin/ProductFormPage.module.css`
- Create: `frontend/src/pages/admin/ProductFormPage.test.tsx`
- Modify: `frontend/src/components/ui/ImageUploader.module.css`
- Delete: `frontend/src/components/ui/Chip.tsx`, `frontend/src/components/ui/Chip.module.css`
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes:
  - `getAdminProduct(id: string): Promise<Product>` (Task 1);
  - `createProduct(data: ProductPayload): Promise<Product>`, `updateProduct(id: string, data: ProductPayload): Promise<Product>`, `getImageConfig()`, `uploadProductImage(productId: string, file: File): Promise<void>`, all from `api/admin.ts`;
  - `getCategories(): Promise<Category[]>`; `getRefColors()`, `getRefSizes()` and `getRefAttributes(type: AttributeType)`, each `Promise<RefItem[]>`; `ATTRIBUTE_LABELS`;
  - `AdminPageHeader({ title, description?, actions? })`, `FormSection({ title, description?, children })` and `StickyActionBar({ children })` from `components/admin/` (Task 2);
  - `ColorSwatches({ label, colors: readonly SwatchColor[], value: readonly string[], onChange: (value: string[]) => void, mode?, deselectable? })` (`RefItem` is assignable to `SwatchColor`);
  - `ButtonLink({ to, children, variant? })`, `Button` and `Input` (`{ label: string; error?: string } & vcs-ui InputProps`);
  - vcs-ui `Chips`, `Switch`, `Textarea`, `Stack`, `Container` and `useToast`;
  - `compressImage(file: File): Promise<File>`.
- Produces: `ProductFormPage()`, with no props and unchanged routes (`/admin/products/new`, `/admin/products/:id`). No component imports `components/ui/Chip` any more.

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/pages/admin/ProductFormPage.test.tsx` with the code below. It mocks the API modules, `ImageUploader` (whose `FileUpload`, object-URL previews and `useConfirm` are out of scope here) and `compressImage` (jsdom has no canvas). The new tests are:
1. `loads the product into the form for editing`
2. `shows an alert when the product fails to load`
3. `does not save until the required name and price are filled`
4. `creates a product with the chosen colours and returns to the list`
5. `updates an existing product and returns to the list`
6. `stays on the form when some images fail to upload, and a second save updates instead of creating again`
7. `reports a failed save and stays on the form`


```tsx
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ToastProvider } from '@shehandon/vcs-ui'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { makeProduct } from '../../test-fixtures'
import { ProductFormPage } from './ProductFormPage'

const mockGetAdminProduct = vi.hoisted(() => vi.fn())
const mockCreateProduct = vi.hoisted(() => vi.fn())
const mockUpdateProduct = vi.hoisted(() => vi.fn())
const mockGetImageConfig = vi.hoisted(() => vi.fn())
const mockUploadProductImage = vi.hoisted(() => vi.fn())
const mockGetCategories = vi.hoisted(() => vi.fn())
const mockGetRefColors = vi.hoisted(() => vi.fn())
const mockGetRefSizes = vi.hoisted(() => vi.fn())
const mockGetRefAttributes = vi.hoisted(() => vi.fn())

vi.mock('../../api/admin', () => ({
  getAdminProduct: mockGetAdminProduct,
  createProduct: mockCreateProduct,
  updateProduct: mockUpdateProduct,
  getImageConfig: mockGetImageConfig,
  uploadProductImage: mockUploadProductImage,
}))

vi.mock('../../api/categories', () => ({ getCategories: mockGetCategories }))

vi.mock('../../api/refData', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../api/refData')>()),
  getRefColors: mockGetRefColors,
  getRefSizes: mockGetRefSizes,
  getRefAttributes: mockGetRefAttributes,
}))

// The uploader's own behaviour (FileUpload, previews, delete, primary) is out of scope here;
// this stand-in only queues a file the way the real one does.
vi.mock('../../components/ui/ImageUploader', () => ({
  ImageUploader: ({ onPendingChange }: { onPendingChange: (files: File[]) => void }) => (
    <button type="button" onClick={() => onPendingChange([new File(['x'], 'look.jpg', { type: 'image/jpeg' })])}>
      Queue image
    </button>
  ),
}))

// jsdom has no canvas, so compression passes the file through.
vi.mock('../../utils/compressImage', () => ({ compressImage: (file: File) => Promise.resolve(file) }))

const COLORS = [
  { id: '11111111-1111-4111-8111-111111111111', name: 'Black', hex: '#000000', sort_order: 0 },
  { id: '22222222-2222-4222-8222-222222222222', name: 'Ivory', hex: '#F4F1EA', sort_order: 1 },
]

function renderForm(path: string) {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/admin/products" element={<p>Products list</p>} />
          <Route path="/admin/products/new" element={<ProductFormPage />} />
          <Route path="/admin/products/:id" element={<ProductFormPage />} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  )
}

/** Fills the two required fields of an empty form. */
async function fillRequired(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Linen Shirt')
  await user.type(screen.getByRole('spinbutton', { name: 'Price €' }), '120')
}

describe('ProductFormPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mockGetCategories.mockResolvedValue([])
    mockGetRefColors.mockResolvedValue(COLORS)
    mockGetRefSizes.mockResolvedValue([])
    mockGetRefAttributes.mockResolvedValue([])
    mockGetImageConfig.mockResolvedValue({ max_images_per_product: 6, max_upload_size_mb: 10 })
  })

  it('loads the product into the form for editing', async () => {
    mockGetAdminProduct.mockResolvedValue(
      makeProduct({ id: 'p1', name: 'Blue Dress', price: 49, colors: ['Ivory'], is_featured: true }),
    )
    renderForm('/admin/products/p1')

    expect(await screen.findByRole('textbox', { name: 'Name' })).toHaveValue('Blue Dress')
    expect(mockGetAdminProduct).toHaveBeenCalledWith('p1')
    expect(screen.getByRole('heading', { level: 1, name: 'Edit product' })).toBeInTheDocument()
    expect(screen.getByText('Changes are saved when you press Save.')).toBeInTheDocument()
    expect(screen.getByRole('spinbutton', { name: 'Price €' })).toHaveValue(49)
    const colours = await screen.findByRole('group', { name: 'Colours' })
    expect(within(colours).getByRole('button', { name: 'Ivory' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(colours).getByRole('button', { name: 'Black' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('switch', { name: 'Active' })).toBeChecked()
    expect(screen.getByRole('switch', { name: 'Featured' })).toBeChecked()
    for (const title of ['Details', 'Pricing & variants', 'Images', 'Visibility']) {
      expect(screen.getByRole('heading', { level: 2, name: title })).toBeInTheDocument()
    }
  })

  it('shows an alert when the product fails to load', async () => {
    mockGetAdminProduct.mockRejectedValue(new Error('Network error'))
    renderForm('/admin/products/p1')

    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load product. Please try again.')
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument()
  })

  it('does not save until the required name and price are filled', async () => {
    const user = userEvent.setup()
    renderForm('/admin/products/new')
    await screen.findByRole('group', { name: 'Colours' })

    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByRole('textbox', { name: 'Name' })).toBeInvalid()
    expect(screen.getByRole('spinbutton', { name: 'Price €' })).toBeInvalid()
    expect(mockCreateProduct).not.toHaveBeenCalled()
  })

  it('creates a product with the chosen colours and returns to the list', async () => {
    const user = userEvent.setup()
    mockCreateProduct.mockResolvedValue(makeProduct({ id: 'p9' }))
    renderForm('/admin/products/new')
    expect(await screen.findByRole('heading', { level: 1, name: 'New product' })).toBeInTheDocument()
    const colours = await screen.findByRole('group', { name: 'Colours' })

    await fillRequired(user)
    await user.click(within(colours).getByRole('button', { name: 'Black' }))
    await user.click(within(colours).getByRole('button', { name: 'Ivory' }))
    await user.click(within(colours).getByRole('button', { name: 'Black' }))
    expect(within(colours).getByRole('button', { name: 'Black' })).toHaveAttribute('aria-pressed', 'false')
    await user.click(screen.getByRole('switch', { name: 'Featured' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Products list')).toBeInTheDocument()
    expect(await screen.findByText('Product created.')).toBeInTheDocument()
    expect(mockCreateProduct).toHaveBeenCalledTimes(1)
    expect(mockCreateProduct).toHaveBeenCalledWith({
      name: 'Linen Shirt',
      description: '',
      price: 120,
      category_ids: [],
      sizes: [],
      colors: ['Ivory'],
      models: [],
      fits: [],
      materials: [],
      accessory_styles: [],
      is_active: true,
      is_featured: true,
    })
    expect(mockUpdateProduct).not.toHaveBeenCalled()
  })

  it('updates an existing product and returns to the list', async () => {
    const user = userEvent.setup()
    mockGetAdminProduct.mockResolvedValue(makeProduct({ id: 'p1', name: 'Blue Dress', price: 49 }))
    mockUpdateProduct.mockResolvedValue(makeProduct({ id: 'p1', name: 'Blue Dress II', price: 49 }))
    renderForm('/admin/products/p1')
    const name = await screen.findByRole('textbox', { name: 'Name' })

    await user.type(name, ' II')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Product updated.')).toBeInTheDocument()
    expect(screen.getByText('Products list')).toBeInTheDocument()
    expect(mockUpdateProduct).toHaveBeenCalledWith('p1', expect.objectContaining({ name: 'Blue Dress II', price: 49 }))
    expect(mockCreateProduct).not.toHaveBeenCalled()
  })

  it('stays on the form when some images fail to upload, and a second save updates instead of creating again', async () => {
    const user = userEvent.setup()
    mockCreateProduct.mockResolvedValue(makeProduct({ id: 'p9' }))
    mockUpdateProduct.mockResolvedValue(makeProduct({ id: 'p9' }))
    mockUploadProductImage.mockRejectedValue(new Error('413'))
    renderForm('/admin/products/new')
    await screen.findByRole('group', { name: 'Colours' })

    await fillRequired(user)
    await user.click(screen.getByRole('button', { name: 'Queue image' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Product saved but some images failed to upload.')).toBeInTheDocument()
    expect(mockUploadProductImage).toHaveBeenCalledWith('p9', expect.any(File))
    expect(screen.queryByText('Products list')).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Linen Shirt')

    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Products list')).toBeInTheDocument()
    expect(mockCreateProduct).toHaveBeenCalledTimes(1)
    expect(mockUpdateProduct).toHaveBeenCalledWith('p9', expect.objectContaining({ name: 'Linen Shirt' }))
  })

  it('reports a failed save and stays on the form', async () => {
    const user = userEvent.setup()
    mockCreateProduct.mockRejectedValue(new Error('500'))
    renderForm('/admin/products/new')
    await screen.findByRole('group', { name: 'Colours' })

    await fillRequired(user)
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Failed to save product. Please try again.')).toBeInTheDocument()
    expect(screen.queryByText('Products list')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/pages/admin/ProductFormPage.test.tsx`
Expected: FAIL, `Tests  7 failed (7)` (checked in the spike against a copy of today's page):
- The three edit tests fail with `Error: API client not initialized. Call initApiClient first.`, because today's page loads through `getApiClient()` rather than `getAdminProduct`.
- The four create tests fail with `Unable to find role="group" and name "Colours"` or `Unable to find role="heading" and name "New product"`.

With only the B14 fix reverted, test 6 alone fails with `expected "vi.fn()" to be called 1 times, but got 2 times`. That is the duplicate product.

- [ ] **Step 3: Rewrite the page**

Replace the whole of `frontend/src/pages/admin/ProductFormPage.tsx` with:

```tsx
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Chips, Container, Stack, Switch, Textarea, useToast } from '@shehandon/vcs-ui'
import { createProduct, getAdminProduct, getImageConfig, updateProduct, uploadProductImage } from '../../api/admin'
import type { ProductPayload } from '../../api/admin'
import { getCategories } from '../../api/categories'
import { ATTRIBUTE_LABELS, getRefAttributes, getRefColors, getRefSizes } from '../../api/refData'
import type { AttributeType, RefItem } from '../../api/refData'
import { AdminPageHeader } from '../../components/admin/AdminPageHeader'
import { FormSection } from '../../components/admin/FormSection'
import { StickyActionBar } from '../../components/admin/StickyActionBar'
import { ButtonLink } from '../../components/brand/ButtonLink'
import { ColorSwatches } from '../../components/brand/ColorSwatches'
import { Button } from '../../components/ui/Button'
import { ImageUploader } from '../../components/ui/ImageUploader'
import { Input } from '../../components/ui/Input'
import { PageLoader } from '../../components/ui/PageLoader'
import type { Category, ProductImage } from '../../types'
import { compressImage } from '../../utils/compressImage'
import styles from './ProductFormPage.module.css'

const ATTRIBUTE_TYPES: readonly AttributeType[] = ['model', 'fit', 'material', 'accessory_style']

/** Create (`/admin/products/new`) or edit (`/admin/products/:id`) a product. */
export function ProductFormPage() {
  const { id } = useParams<{ id?: string }>()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { toast } = useToast()

  // Reference data
  const [categories, setCategories] = useState<Category[]>([])
  const [refColors, setRefColors] = useState<RefItem[]>([])
  const [refSizes, setRefSizes] = useState<RefItem[]>([])
  const [refAttributes, setRefAttributes] = useState<Record<AttributeType, RefItem[]>>({
    model: [], fit: [], material: [], accessory_style: [],
  })
  const [maxImages, setMaxImages] = useState(6)
  const [maxUploadMb, setMaxUploadMb] = useState(10)

  // Product fields
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [categoryIds, setCategoryIds] = useState<string[]>([])
  const [selectedSizes, setSelectedSizes] = useState<string[]>([])
  const [selectedColors, setSelectedColors] = useState<string[]>([])
  const [selectedModels, setSelectedModels] = useState<string[]>([])
  const [selectedFits, setSelectedFits] = useState<string[]>([])
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([])
  const [selectedAccessoryStyles, setSelectedAccessoryStyles] = useState<string[]>([])
  const [isActive, setIsActive] = useState(true)
  const [isFeatured, setIsFeatured] = useState(false)
  const [images, setImages] = useState<ProductImage[]>([])
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  // The product's id once it exists: the route id when editing, the created id after a first save.
  const [savedProductId, setSavedProductId] = useState<string | null>(id ?? null)

  // UI state
  const [loading, setLoading] = useState(isEdit)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Load reference data + image limits — each independently so one failure
  // doesn't block the others (e.g. missing migration)
  useEffect(() => {
    void getCategories().then(setCategories).catch(() => {})
    void getRefColors().then(setRefColors).catch(() => {})
    void getRefSizes().then(setRefSizes).catch(() => {})
    ATTRIBUTE_TYPES.forEach((t) => {
      void getRefAttributes(t).then((items) => setRefAttributes((prev) => ({ ...prev, [t]: items }))).catch(() => {})
    })
    void getImageConfig()
      .then((cfg) => { setMaxImages(cfg.max_images_per_product); setMaxUploadMb(cfg.max_upload_size_mb) })
      .catch(() => {})
  }, [])

  // Load existing product for edit
  useEffect(() => {
    if (!id) return
    setLoading(true)
    getAdminProduct(id)
      .then((p) => {
        setName(p.name)
        setDescription(p.description)
        setPrice(String(p.price))
        setCategoryIds(p.category_ids ?? (p.category_id ? [p.category_id] : []))
        setSelectedSizes(p.sizes)
        setSelectedColors(p.colors)
        setSelectedModels(p.models ?? [])
        setSelectedFits(p.fits ?? [])
        setSelectedMaterials(p.materials ?? [])
        setSelectedAccessoryStyles(p.accessory_styles ?? [])
        setIsActive(p.is_active)
        setIsFeatured(p.is_featured)
        setImages(p.images)
        setSavedProductId(p.id)
      })
      .catch(() => setLoadError('Failed to load product. Please try again.'))
      .finally(() => setLoading(false))
  }, [id])

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitting(true)

    const payload: ProductPayload = {
      name: name.trim(),
      description: description.trim(),
      price: parseFloat(price),
      category_ids: categoryIds,
      sizes: selectedSizes,
      colors: selectedColors,
      models: selectedModels,
      fits: selectedFits,
      materials: selectedMaterials,
      accessory_styles: selectedAccessoryStyles,
      is_active: isActive,
      is_featured: isFeatured,
    }

    let productId: string
    try {
      if (savedProductId) {
        // Editing, or saving again after a create whose images failed: never create a duplicate.
        await updateProduct(savedProductId, payload)
        productId = savedProductId
      } else {
        const created = await createProduct(payload)
        productId = created.id
        setSavedProductId(created.id)
      }
    } catch {
      toast({ title: 'Failed to save product. Please try again.', variant: 'danger' })
      setSubmitting(false)
      return
    }

    // Upload queued images (both new and edit)
    if (pendingFiles.length > 0) {
      const toUpload = pendingFiles.slice(0, maxImages - images.length)
      try {
        for (const file of toUpload) {
          const compressed = await compressImage(file)
          await uploadProductImage(productId, compressed)
        }
        setPendingFiles([])
      } catch {
        setPendingFiles([])
        toast({ title: 'Product saved but some images failed to upload.', variant: 'danger' })
        setSubmitting(false)
        return
      }
    }

    toast({ title: isEdit ? 'Product updated.' : 'Product created.', variant: 'success' })
    setSubmitting(false)
    navigate('/admin/products')
  }

  const attributeFields = [
    ['model', selectedModels, setSelectedModels],
    ['fit', selectedFits, setSelectedFits],
    ['material', selectedMaterials, setSelectedMaterials],
    ['accessory_style', selectedAccessoryStyles, setSelectedAccessoryStyles],
  ] as const

  return (
    <Container size="md" padding="6">
      <AdminPageHeader
        title={isEdit ? 'Edit product' : 'New product'}
        description="Changes are saved when you press Save."
      />

      {loading && <PageLoader />}
      {loadError && <p role="alert" className={styles.error}>{loadError}</p>}

      {!loading && !loadError && (
        <form className={styles.form} onSubmit={(e) => void handleSubmit(e)}>
          <FormSection title="Details">
            <Stack direction="column" gap="6">
              <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
              <Textarea
                label="Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
              />
              <Stack direction="column" gap="2">
                {/* Visible label; the group's accessible name comes from aria-label. */}
                <span className={styles.fieldLabel} aria-hidden="true">Categories</span>
                <Chips
                  aria-label="Categories"
                  mode="multiple"
                  options={categories.map((c) => ({ value: c.id, label: c.name }))}
                  value={categoryIds}
                  onChange={setCategoryIds}
                />
              </Stack>
            </Stack>
          </FormSection>

          <FormSection title="Pricing & variants">
            <Stack direction="column" gap="6">
              <Input
                label="Price €"
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />

              {refSizes.length > 0 && (
                <Stack direction="column" gap="2">
                  <span className={styles.fieldLabel} aria-hidden="true">Sizes</span>
                  <Chips
                    aria-label="Sizes"
                    mode="multiple"
                    options={refSizes.map((s) => s.name)}
                    value={selectedSizes}
                    onChange={setSelectedSizes}
                  />
                </Stack>
              )}

              {refColors.length > 0 && (
                <Stack direction="column" gap="2">
                  <span className={styles.fieldLabel} aria-hidden="true">Colours</span>
                  <ColorSwatches label="Colours" mode="multiple" colors={refColors} value={selectedColors} onChange={setSelectedColors} />
                </Stack>
              )}

              {attributeFields.map(([type, selected, setSelected]) =>
                refAttributes[type].length > 0 ? (
                  <Stack key={type} direction="column" gap="2">
                    <span className={styles.fieldLabel} aria-hidden="true">{ATTRIBUTE_LABELS[type]}</span>
                    <Chips
                      aria-label={ATTRIBUTE_LABELS[type]}
                      mode="multiple"
                      options={refAttributes[type].map((a) => a.name)}
                      value={selected}
                      onChange={setSelected}
                    />
                  </Stack>
                ) : null,
              )}
            </Stack>
          </FormSection>

          <FormSection title="Images" description={`Max ${maxImages}, up to ${maxUploadMb}MB each.`}>
            <ImageUploader
              productId={savedProductId ?? undefined}
              images={images}
              pendingFiles={pendingFiles}
              maxImages={maxImages}
              maxUploadMb={maxUploadMb}
              onImagesChange={setImages}
              onPendingChange={setPendingFiles}
            />
          </FormSection>

          <FormSection title="Visibility">
            <Stack direction="row" wrap align="center" gap="6">
              <Switch checked={isActive} onChange={(e) => setIsActive(e.target.checked)} label="Active" />
              <Switch checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} label="Featured" />
            </Stack>
          </FormSection>

          <StickyActionBar>
            <ButtonLink to="/admin/products" variant="secondary">Cancel</ButtonLink>
            <Button type="submit" loading={submitting}>Save</Button>
          </StickyActionBar>
        </form>
      )}
    </Container>
  )
}
```

- [ ] **Step 4: Replace the page's CSS module**

The old `.title` (now `AdminPageHeader`) and `.colorSwatch` (now `ColorSwatches`) rules go. `.fieldNote` goes too: the image limits are now the `Images` section's description, and its `opacity: 0.7` weakened the contrast. Replace the whole of `frontend/src/pages/admin/ProductFormPage.module.css` with:

```css
/* Product form: section stack, field labels and the load error. Sections are
   FormSection cards; field stacks and the toggle row are vcs-ui Stack. */
.form {
  display: flex;
  flex-direction: column;
  gap: var(--sp-6);
}

.fieldLabel {
  font-size: 0.625rem;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.error {
  color: var(--danger);
  font-size: 0.75rem;
  letter-spacing: 0.05em;
}
```

- [ ] **Step 5: Restyle `ImageUploader`**

This is CSS only. Remove the cell `border-radius`, turn the `px` badge padding and zone width into `rem`, and keep the 3:4 thumbnails. Replace the whole of `frontend/src/components/ui/ImageUploader.module.css` with:

```css
/* Uploader framing: square image cells with 3:4 thumbnails, the action-bar
   overlay, badges and counter typography. Grids, rows and the column layout
   live on vcs-ui Grid/Stack/Box (ImageUploader.tsx). */

.cell,
.pendingCell {
  position: relative;
  border: 1px solid var(--border);
  overflow: hidden;
}

.cellPrimary {
  border-color: var(--brand-champagne);
}

.thumb {
  display: block;
  width: 100%;
  aspect-ratio: 3 / 4;
  object-fit: cover;
}

.cellActions {
  position: absolute;
  top: var(--sp-1);
  right: var(--sp-1);
}

.primaryBadge,
.pendingBadge {
  font-size: 0.5625rem;
  font-weight: 500;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  padding: 0.125rem 0.375rem;
  background: var(--accent);
  color: var(--accent-fg);
}

.pendingBadge {
  background: var(--text-muted);
}

.counter {
  font-size: 0.75rem;
  letter-spacing: 0.06em;
  color: var(--text-muted);
  white-space: nowrap;
}

.limitNote {
  font-size: 0.75rem;
  color: var(--text-muted);
}

.footer {
  padding-top: var(--sp-4);
  border-top: 1px solid var(--border);
}

.fileUploadZone {
  flex: 1;
  min-width: 12.5rem;
}

.error {
  font-size: 0.75rem;
  color: var(--danger);
}
```

- [ ] **Step 6: Delete `ui/Chip`**

Run, from the repo root:

```bash
grep -rn "ui/Chip" frontend/src
```

Expected: no output. Before this task, the only importer was `ProductFormPage.tsx`, which Step 3 rewrote.

```bash
git rm frontend/src/components/ui/Chip.tsx frontend/src/components/ui/Chip.module.css
```

- [ ] **Step 7: Confirm the sticky prerequisite from Task 3**

Task 3 already sets AppShell's `<main>` to `overflow-x: clip; overflow-y: visible` in `AdminLayout.module.css`, so `StickyActionBar` sticks to the screen. This step changes no files.

Run: `grep -n "overflow-x: clip" frontend/src/components/layout/AdminLayout.module.css`
Expected: one match inside the `.root main` rule. If there is none, stop and report: Task 3 is incomplete.

- [ ] **Step 8: Run the tests to verify they pass**

Run: `npx vitest run src/pages/admin/ProductFormPage.test.tsx`
Expected: PASS, 7 tests, with no stderr beyond the React Router notices.

- [ ] **Step 9: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  392 passed (392)`, `Test Files  71 passed (71)`; build succeeds. (This task: +7 tests, +1 test files.)
- Added (`ProductFormPage.test.tsx`, new file): the 7 tests listed in Step 1.
- Removed: none. `ui/Chip` had no tests.

- [ ] **Step 10 (controller): The product form in the browser, read-only and write-guarded**

Use the shared browser session, signed in as the owner, against the running dev servers. Clear the console first. **Never submit the form unguarded:** the dev backend uses the production database.

At 390 and 1440 px:
1. **`/admin/products/new`**
   - Expected: one `h1` `New product`; the description `Changes are saved when you press Save.`; the `h2`s `Details`, `Pricing & variants`, `Images`, `Visibility`, in that order; a `Colours` group of swatch buttons, one per production reference colour; `Active` on and `Featured` off.
   - With the page scrolled to the top, and only if the form is taller than the window, `document.querySelector('form button[type="submit"]').getBoundingClientRect().bottom <= window.innerHeight` → `true`. The `Cancel` / `Save` bar is visible without scrolling.
   - `getComputedStyle(document.querySelector('main')).overflowX` → `"clip"`.
   - `document.documentElement.scrollWidth <= window.innerWidth` → `true`.
   - **Do not press Save.**
2. **`/admin/products`, then click the first row to open its edit form**
   - Expected: `h1` `Edit product`; Name, Description and Price hold that product's values; its colours are pressed in the `Colours` group.
   - The network panel shows `GET /admin/products/<id>` → `200`.
   - If the product has images, pick an image in the `Images` section. Its cell (the `img`'s parent) has computed `borderRadius` → `"0px"`, and the `img`'s `getBoundingClientRect()` width : height is 3 : 4 (±1px).
   - Scroll to the bottom: the bar sits below the `Visibility` card, and the card's `getBoundingClientRect().bottom` is ≤ the bar's `top` (nothing is covered).
3. **Guarded Save, at 1440 px only, on that edit form**
   - Install the write guard from `## Controller checks` ("The write guard"), run its probe, then read `window.__writeGuard` → `true`.
   - Change nothing and press `Save`.
   - Expected:
     - `window.__blockedWrites` has exactly one entry: `method` `"PUT"`, with a `url` ending in `/admin/products/<id>`;
     - the toast `Failed to save product. Please try again.`;
     - the page stays on the form;
     - the network panel shows **no** `PUT` request.
   - Reload the page (this drops the guard) and confirm the product is unchanged.
4. The console is clean (no errors, no warnings) throughout, apart from the network error the blocked request logs, if any.

- [ ] **Step 11: Update `CLAUDE.md`**

In `### Frontend patterns`, insert this bullet immediately before the bullet that starts `- Buttons: use the wrapper`:

```
- Admin product form (`pages/admin/ProductFormPage`, routes `/admin/products/new` and `/admin/products/:id`): an `AdminPageHeader`, then one `<form>` of four `FormSection`s (Details; Pricing & variants; Images; Visibility) ending in a `StickyActionBar` with a secondary `ButtonLink` Cancel and a Save submit. Edit mode loads through `getAdminProduct(id)`. Colours use `ColorSwatches` (`mode="multiple"`); categories, sizes and the four attributes use vcs-ui `Chips` with an `aria-label` (Chips has no `label`) and an `aria-hidden` visible caption. The price is an `Input type="number"`, not vcs-ui `NumberInput`, which has no `label` and commits only on blur. Once a product exists (the route id, or the id from the first create), Save updates it, so a retry after `Product saved but some images failed to upload.` never creates a duplicate. `components/ui/ImageUploader` has square cells with 3:4 thumbnails.
```

- [ ] **Step 12: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/pages/admin/ProductFormPage.tsx frontend/src/pages/admin/ProductFormPage.module.css \
  frontend/src/pages/admin/ProductFormPage.test.tsx frontend/src/components/ui/ImageUploader.module.css CLAUDE.md
git status --short frontend/src/components/ui/Chip.tsx frontend/src/components/ui/Chip.module.css
```

Expected from `git status`: `D  frontend/src/components/ui/Chip.tsx` and `D  frontend/src/components/ui/Chip.module.css` (staged by Step 6).

```bash
git commit -F- <<'MSG'
feat: sectioned product form with a sticky save bar and colour swatches

Edit-load goes through getAdminProduct (B12). A save after a partial
image-upload failure updates the product instead of creating a duplicate.
ImageUploader cells are square; ui/Chip is deleted.

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
MSG
```

---

### Task 12: Settings (spec §5 "Forms", P4-12)

`SettingsPage` (owner only, `/admin/settings`) replaces its key/value table, which had a Save button per row, with one form:
- **Header:** an `AdminPageHeader` with the title `Site settings` and the description `Store-wide limits and switches.`.
- **Fields:** one `FormSection` `Settings`, listing each config key in API order (`GET /admin/settings` sorts by key). The label is the key made readable (`max_products` → `Max products`), with the raw key underneath.
  - A key whose saved value is `true` or `false` is a `Switch`, and saves as the string `"true"` / `"false"`.
  - Every other key is an `Input` (the raw key is its `helperText`).
- **Sticky bar:** a `StickyActionBar` with `Save changes`, disabled until some value differs from its saved value.
  - Submitting saves **only the changed keys**, with one `updateSiteConfig(key, value)` per key, **awaited in sequence**.
  - Each success replaces that key's saved value with the response.
  - A key that fails keeps its edited value and shows `Failed to save setting "{key}". Please try again.` (existing copy) under its field as `role="alert"`. It is still "changed", so `Save changes` stays enabled for a retry.
  - `toast({ title: 'Settings saved.', variant: 'success' })` shows only when every changed key saved. The old inline `Setting saved successfully.` goes.
  - Errors from the previous attempt clear when a new save starts.
- **Copy:** empty `No settings found.`; the load error stays `Failed to load settings. Please try again.` (inline `role="alert"`).

**Verified in spike (`src/__spike_D__`, deleted):**
- **vcs-ui `Switch`'s `description`** renders inside its `<label>`, so its text joins the switch's accessible name (`getByRole('switch', { name: 'Maintenance mode' })` did **not** match with `description="maintenance_mode"`). The raw key is therefore a `<p id="setting-{key}">` after the switch, linked with `aria-describedby`. `Switch` spreads input attributes, and `toHaveAccessibleDescription('maintenance_mode')` passed.
- **The Input wrapper's `helperText`** renders `<p id=":rN:-help">` and sets `aria-describedby` on the input. Its label is a real `<label for>`, so `getByRole('textbox', { name: 'Max products' })` works.
- The page and tests below ran green in the spike (7 tests, no stderr beyond the React Router notices), against stand-ins with the exact P4-2 signatures. `npx tsc` reported nothing for them.
- Against today's page, `shows an error message when getSiteConfig fails` and `says so when there are no settings` already pass (today's page renders that alert and that empty text, and has no `Save changes` button). The other 5 fail.
- `position: sticky` in the admin main area: Task 3 sets `<main>` to `overflow-x: clip; overflow-y: visible` (Task 11, "Verified in spike").

**Files:**
- Rewrite: `frontend/src/pages/admin/SettingsPage.tsx`, `frontend/src/pages/admin/SettingsPage.module.css`
- Modify: `frontend/src/pages/admin/SettingsPage.test.tsx`
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes:
  - `getSiteConfig(): Promise<SiteConfig[]>` and `updateSiteConfig(key: string, value: string): Promise<SiteConfig>` (`api/admin.ts`, unchanged);
  - `SiteConfig { key: string; value: string; updated_at: string }`;
  - `AdminPageHeader`, `FormSection` and `StickyActionBar` (Task 2);
  - `Button`, `Input` and `PageLoader`;
  - vcs-ui `Switch`, `Stack`, `Box` and `useToast`.
- Produces: `SettingsPage()`, with no props and an unchanged route. The page's helpers `settingLabel` and `isBooleanSetting` are module-private.

- [ ] **Step 1: Update the tests**

Replace the whole of `frontend/src/pages/admin/SettingsPage.test.tsx` with the code below.
- **The three existing tests keep their intent:**
  1. `shows max_products config key with its current value` now finds the field by its readable label, and still checks the raw key and `15`.
  2. `calls updateSiteConfig with the correct key and value when Save is clicked` becomes `…when Save changes is clicked`. It still asserts `('max_products', '20')`, and now also that it is the only call and that the toast shows.
  3. `shows an error message when getSiteConfig fails` also checks the alert's copy.
- **Changes to the test setup:**
  - The page now uses `useToast`, so every render is wrapped in `ToastProvider`.
  - The `api/admin` mock keeps only the two functions the page imports (the six unused stubs go).
  - The fixture gains a `maintenance_mode` switch key.
- **New tests:**
  4. `keeps Save changes disabled until a value changes`
  5. `saves each changed key in turn, switches as "true" or "false"`
  6. `keeps a failed value with an inline alert while the other keys save`
  7. `says so when there are no settings`

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ToastProvider } from '@shehandon/vcs-ui'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { SettingsPage } from './SettingsPage'

const mockGetSiteConfig = vi.hoisted(() => vi.fn())
const mockUpdateSiteConfig = vi.hoisted(() => vi.fn())

vi.mock('../../api/admin', () => ({
  getSiteConfig: mockGetSiteConfig,
  updateSiteConfig: mockUpdateSiteConfig,
}))

// The API returns the keys sorted, as GET /admin/settings does (ORDER BY key).
const mockConfig = [
  { key: 'maintenance_mode', value: 'false', updated_at: '' },
  { key: 'max_products', value: '15', updated_at: '' },
]

function renderPage() {
  return render(
    <ToastProvider>
      <MemoryRouter>
        <SettingsPage />
      </MemoryRouter>
    </ToastProvider>,
  )
}

describe('SettingsPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mockGetSiteConfig.mockResolvedValue(mockConfig)
    mockUpdateSiteConfig.mockImplementation((key: string, value: string) =>
      Promise.resolve({ key, value, updated_at: '' }),
    )
  })

  it('shows max_products config key with its current value', async () => {
    renderPage()
    expect(await screen.findByRole('textbox', { name: 'Max products' })).toHaveValue('15')
    expect(screen.getByText('max_products')).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'Maintenance mode' })).not.toBeChecked()
    expect(screen.getByRole('switch', { name: 'Maintenance mode' })).toHaveAccessibleDescription('maintenance_mode')
    expect(screen.getByRole('heading', { level: 1, name: 'Site settings' })).toBeInTheDocument()
  })

  it('calls updateSiteConfig with the correct key and value when Save changes is clicked', async () => {
    const user = userEvent.setup()
    renderPage()
    const input = await screen.findByRole('textbox', { name: 'Max products' })

    await user.clear(input)
    await user.type(input, '20')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Settings saved.')).toBeInTheDocument()
    expect(mockUpdateSiteConfig).toHaveBeenCalledTimes(1)
    expect(mockUpdateSiteConfig).toHaveBeenCalledWith('max_products', '20')
  })

  it('shows an error message when getSiteConfig fails', async () => {
    mockGetSiteConfig.mockRejectedValue(new Error('Network error'))
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load settings. Please try again.')
  })

  it('keeps Save changes disabled until a value changes', async () => {
    const user = userEvent.setup()
    renderPage()
    const input = await screen.findByRole('textbox', { name: 'Max products' })
    const save = screen.getByRole('button', { name: 'Save changes' })
    expect(save).toBeDisabled()

    await user.type(input, '0')
    expect(save).toBeEnabled()

    await user.type(input, '{Backspace}')
    expect(save).toBeDisabled()
  })

  it('saves each changed key in turn, switches as "true" or "false"', async () => {
    const user = userEvent.setup()
    let finishFirst: () => void = () => {}
    mockUpdateSiteConfig.mockImplementationOnce(
      (key: string, value: string) =>
        new Promise((resolve) => {
          finishFirst = () => resolve({ key, value, updated_at: '' })
        }),
    )
    renderPage()
    const input = await screen.findByRole('textbox', { name: 'Max products' })

    await user.click(screen.getByRole('switch', { name: 'Maintenance mode' }))
    await user.clear(input)
    await user.type(input, '20')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(mockUpdateSiteConfig).toHaveBeenCalledTimes(1)
    expect(mockUpdateSiteConfig).toHaveBeenLastCalledWith('maintenance_mode', 'true')

    finishFirst()

    expect(await screen.findByText('Settings saved.')).toBeInTheDocument()
    expect(mockUpdateSiteConfig).toHaveBeenCalledTimes(2)
    expect(mockUpdateSiteConfig).toHaveBeenLastCalledWith('max_products', '20')
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
  })

  it('keeps a failed value with an inline alert while the other keys save', async () => {
    const user = userEvent.setup()
    mockUpdateSiteConfig.mockImplementation((key: string, value: string) =>
      key === 'max_products'
        ? Promise.reject(new Error('422'))
        : Promise.resolve({ key, value, updated_at: '' }),
    )
    renderPage()
    const input = await screen.findByRole('textbox', { name: 'Max products' })

    await user.click(screen.getByRole('switch', { name: 'Maintenance mode' }))
    await user.clear(input)
    await user.type(input, '20')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to save setting "max_products". Please try again.')
    expect(input).toHaveValue('20')
    expect(screen.getByRole('switch', { name: 'Maintenance mode' })).toBeChecked()
    expect(mockUpdateSiteConfig).toHaveBeenCalledTimes(2)
    expect(screen.queryByText('Settings saved.')).not.toBeInTheDocument()
    // Only max_products is still unsaved, so Save changes stays available for a retry.
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled()
  })

  it('says so when there are no settings', async () => {
    mockGetSiteConfig.mockResolvedValue([])
    renderPage()
    expect(await screen.findByText('No settings found.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/pages/admin/SettingsPage.test.tsx`
Expected: FAIL, `Tests  5 failed | 2 passed (7)`.
- All 5 failures read `Unable to find role="textbox" and name "Max products"`, because today's input is named `max_products`.
- The two that pass: `shows an error message when getSiteConfig fails` and `says so when there are no settings`.

- [ ] **Step 3: Rewrite the page**

Replace the whole of `frontend/src/pages/admin/SettingsPage.tsx` with:

```tsx
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Box, Stack, Switch, useToast } from '@shehandon/vcs-ui'
import { getSiteConfig, updateSiteConfig } from '../../api/admin'
import { AdminPageHeader } from '../../components/admin/AdminPageHeader'
import { FormSection } from '../../components/admin/FormSection'
import { StickyActionBar } from '../../components/admin/StickyActionBar'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { PageLoader } from '../../components/ui/PageLoader'
import type { SiteConfig } from '../../types'
import styles from './SettingsPage.module.css'

/** `max_products` → `Max products`. */
function settingLabel(key: string): string {
  const words = key.replace(/_/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** A setting stored as "true" / "false" is a switch; anything else is free text. */
function isBooleanSetting(config: SiteConfig): boolean {
  return config.value === 'true' || config.value === 'false'
}

/** Owner-only site settings. Saves only the changed keys, one request each, in order. */
export function SettingsPage() {
  const { toast } = useToast()
  const [configs, setConfigs] = useState<SiteConfig[]>([])
  const [values, setValues] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getSiteConfig()
      .then((data) => {
        setConfigs(data)
        setValues(Object.fromEntries(data.map((c) => [c.key, c.value])))
      })
      .catch(() => setLoadError('Failed to load settings. Please try again.'))
      .finally(() => setLoading(false))
  }, [])

  const changed = configs.filter((c) => values[c.key] !== c.value)

  function setValue(key: string, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (changed.length === 0) return
    setSaving(true)
    setErrors({})
    const failed: Record<string, string> = {}
    for (const config of changed) {
      try {
        const updated = await updateSiteConfig(config.key, values[config.key])
        setConfigs((prev) => prev.map((c) => (c.key === config.key ? updated : c)))
      } catch {
        // The edited value stays in `values`, so the key is still marked changed and can be retried.
        failed[config.key] = `Failed to save setting "${config.key}". Please try again.`
      }
    }
    setErrors(failed)
    setSaving(false)
    if (Object.keys(failed).length === 0) toast({ title: 'Settings saved.', variant: 'success' })
  }

  return (
    <Box px={{ base: '4', md: '8' }} py={{ base: '6', md: '12' }}>
      <AdminPageHeader title="Site settings" description="Store-wide limits and switches." />

      {loading && <PageLoader />}
      {loadError && <p role="alert" className={styles.error}>{loadError}</p>}
      {!loading && !loadError && configs.length === 0 && <p className={styles.empty}>No settings found.</p>}

      {configs.length > 0 && (
        <form className={styles.form} onSubmit={(e) => void handleSubmit(e)}>
          <FormSection title="Settings">
            <Stack direction="column" gap="6">
              {configs.map((config) => (
                <div key={config.key}>
                  {isBooleanSetting(config) ? (
                    <>
                      {/* Not Switch's `description`: it sits inside the label, so the key would join the switch's name. */}
                      <Switch
                        label={settingLabel(config.key)}
                        aria-describedby={`setting-${config.key}`}
                        checked={values[config.key] === 'true'}
                        onChange={(e) => setValue(config.key, String(e.target.checked))}
                      />
                      <p id={`setting-${config.key}`} className={styles.key}>{config.key}</p>
                    </>
                  ) : (
                    <Input
                      label={settingLabel(config.key)}
                      helperText={config.key}
                      value={values[config.key] ?? ''}
                      onChange={(e) => setValue(config.key, e.target.value)}
                    />
                  )}
                  {errors[config.key] && (
                    <p role="alert" className={styles.error}>{errors[config.key]}</p>
                  )}
                </div>
              ))}
            </Stack>
          </FormSection>

          <StickyActionBar>
            <Button type="submit" loading={saving} disabled={changed.length === 0}>Save changes</Button>
          </StickyActionBar>
        </form>
      )}
    </Box>
  )
}
```

- [ ] **Step 4: Replace the page's CSS module**

The table, `.title` and `.success` rules go. Replace the whole of `frontend/src/pages/admin/SettingsPage.module.css` with:

```css
/* Settings page: the form stack, the raw key under each field, and the alerts.
   Page padding lives on vcs-ui Box; fields sit in a FormSection card. */
.form {
  display: flex;
  flex-direction: column;
  gap: var(--sp-6);
}

.key {
  margin-top: var(--sp-1);
  font-family: monospace;
  font-size: 0.75rem;
  color: var(--text-muted);
}

.empty {
  font-size: 0.875rem;
  color: var(--text-muted);
}

.error {
  margin-top: var(--sp-2);
  color: var(--danger);
  font-size: 0.75rem;
  letter-spacing: 0.05em;
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npx vitest run src/pages/admin/SettingsPage.test.tsx`
Expected: PASS, 7 tests, with no stderr beyond the React Router notices.

- [ ] **Step 6: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  396 passed (396)`, `Test Files  71 passed (71)`; build succeeds. (This task: +4 tests, +0 test files.)
- Kept, 3 (one renamed): `shows max_products config key with its current value`; `calls updateSiteConfig with the correct key and value when Save is clicked` → `calls updateSiteConfig with the correct key and value when Save changes is clicked`; `shows an error message when getSiteConfig fails`.
- Added, 4: `keeps Save changes disabled until a value changes`; `saves each changed key in turn, switches as "true" or "false"`; `keeps a failed value with an inline alert while the other keys save`; `says so when there are no settings`.
- Removed: none.

- [ ] **Step 7 (controller): Settings in the browser, read-only and write-guarded**

Use the shared browser session, signed in as the owner. Clear the console first.

At 390, 768 and 1440 px, visit `/admin/settings`:
- Expected: one `h1` `Site settings`, the description `Store-wide limits and switches.`, and one `h2` `Settings`.
- There is one field per item of the `GET /admin/settings` response (network panel, `200`), in the same order. Each label is the readable key, with the raw key shown under it.
- Every key whose value is `true` or `false` (in production, at least `maintenance_mode` and `allow_registrations`) is a switch, and every other key is a text field holding its value.
- `Save changes` is disabled.
- At 390 px, scrolled to the top, `Save changes` is visible without scrolling: its `getBoundingClientRect().bottom <= window.innerHeight` → `true`.
- `document.documentElement.scrollWidth <= window.innerWidth` → `true`, and the console is clean.

Guarded save, at 1440 px only. **Never touch the `maintenance_mode` or `allow_registrations` switches**, even guarded.
1. Install the write guard from `## Controller checks` ("The write guard"), run its probe, and read `window.__writeGuard` → `true`.
2. In `Max wishlist items`, add a `0` to the end of the value. Expected: `Save changes` becomes enabled.
3. Press `Save changes`.
4. Expected:
   - `window.__blockedWrites` has exactly one entry beyond the probe: `method` `"PUT"`, with a `url` ending in `/admin/settings/max_wishlist_items`;
   - the inline alert `Failed to save setting "max_wishlist_items". Please try again.` under that field;
   - the field still holds the edited value, and `Save changes` is still enabled;
   - no `Settings saved.` toast;
   - the network panel shows **no** `PUT`.
5. Reload the page (this drops the guard and the edit). Expected: `Max wishlist items` shows its original value.

- [ ] **Step 8: Update `CLAUDE.md`**

In `### Frontend patterns`, insert this bullet immediately before the bullet that starts `- Buttons: use the wrapper` (so it follows Task 11's product-form bullet):

```
- Site settings (`pages/admin/SettingsPage`, owner only): one `FormSection` listing every `site_config` key in API order, labelled from the key (`max_products` → `Max products`) with the raw key underneath. A key saved as `true` / `false` is a vcs-ui `Switch`; its raw key is linked with `aria-describedby`, not the Switch's `description`, which sits inside the label and would join the switch's name. Every other key is an `Input` with the key as `helperText`. `Save changes` in a `StickyActionBar` is disabled until a value differs from its saved one. It saves only the changed keys, one `updateSiteConfig` at a time. A key that fails keeps its edited value and shows an inline `role="alert"`; the `Settings saved.` toast shows only when every key saved.
```

- [ ] **Step 9: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/pages/admin/SettingsPage.tsx frontend/src/pages/admin/SettingsPage.module.css \
  frontend/src/pages/admin/SettingsPage.test.tsx CLAUDE.md
git commit -F- <<'MSG'
feat: settings as one form that saves only the changed keys

A sticky Save changes bar saves each changed key in turn; a key that fails
keeps its value and shows an inline alert. Switches for true/false keys.

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
MSG
```

---

## Controller checks

These are the controller's own steps. They run after Task 12, in the shared browser session, against the already-running dev servers (Vite `http://localhost:5173`, FastAPI `http://localhost:8000`). Never start, stop or restart them.

**Every check is read-only.** The dev backend uses the production database.
- Nothing is created, edited, deleted, reordered, toggled, promoted, enabled, disabled or saved.
- A write flow may be exercised **only** under the write guard below. The check asserts the attempted request's method and path, and the request never leaves the page.
- **Log out** is looked at and never clicked.
- The controller never types a password.

**Widths and failures.**
- Each page is checked at 390, 768 and 1440 px, with the console cleared first.
- A check fails if any value differs from the expected one. Report it; never edit the expectation.

**The write guard.** Paste this with the browser's JavaScript tool on an admin page, after it has loaded:

```js
(() => {
  if (window.__writeGuard) return 'already installed'
  window.__writeGuard = true
  window.__blockedWrites = []
  const SAFE = new Set(['GET', 'HEAD', 'OPTIONS'])
  const open = XMLHttpRequest.prototype.open
  const send = XMLHttpRequest.prototype.send
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this.__method = String(method).toUpperCase()
    this.__url = String(url)
    return open.call(this, method, url, ...rest)
  }
  XMLHttpRequest.prototype.send = function (body) {
    if (!SAFE.has(this.__method)) {
      window.__blockedWrites.push({ method: this.__method, url: this.__url })
      // Never sent. Fail it like a dropped connection, so the page shows its error path
      // (axios 1.18's XHR adapter rejects with ERR_NETWORK from onerror).
      setTimeout(() => this.dispatchEvent(new ProgressEvent('error')), 0)
      return
    }
    return send.call(this, body)
  }
  const nativeFetch = window.fetch
  window.fetch = (input, init = {}) => {
    const method = String(init.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase()
    if (!SAFE.has(method)) {
      window.__blockedWrites.push({ method, url: String(input instanceof Request ? input.url : input) })
      return Promise.reject(new TypeError('Blocked by the write guard'))
    }
    return nativeFetch(input, init)
  }
  return 'installed'
})()
```

**Then run the probe.** The probe path doesn't exist, so even an unguarded probe writes nothing:

```js
new Promise((resolve) => {
  const xhr = new XMLHttpRequest()
  xhr.onerror = () => resolve({ failed: true, last: window.__blockedWrites.at(-1) })
  xhr.onload = () => resolve({ failed: false, status: xhr.status })
  xhr.open('POST', 'http://localhost:8000/__write_guard_probe')
  xhr.send('{}')
})
```

Expected: `{ failed: true, last: { method: 'POST', url: 'http://localhost:8000/__write_guard_probe' } }`, and the network panel shows **no** request to `__write_guard_probe`. If the probe returns `failed: false`, stop: the guard isn't working.

**Keeping the guard installed.**
- The guard lives in the page, so a reload or a typed URL drops it. Moving between admin pages by clicking sidebar links keeps it.
- Before **every** guarded action, read `window.__writeGuard` → `true`. If it is `undefined`, install the guard and run the probe again first.
- For each guarded action, note `n = window.__blockedWrites.length` first. Expect `n + 1` afterwards, with the newest entry's method and path as stated.

- [ ] **C1: Guest access to the admin**

This check needs a browser without the owner's session.
- If the automation browser is already signed in, **do not log out** to get a guest. Skip the browser part and record "C1 skipped: browser already signed in".
- `RequireAdmin` renders `<Navigate to="/" replace />` for both `!user` and a client role, and `src/components/guards/guards.test.tsx` covers that branch (`redirects to / when user has client role`). It passes in C7.

While signed out, visit `/admin`, `/admin/products/new` and `/admin/settings` at 1440 px.

Expected: each ends on `/`, the storefront home, with no admin sidebar ever painted and a clean console.

Then ask the owner to sign in themselves, if the browser has no session. Never type a password.

- [ ] **C2: The admin shell, signed in as the owner**

Routes checked (together, "every admin route"):
- `/admin`
- `/admin/products`, `/admin/products/new`, and `/admin/products/<id>` (open the first row of `/admin/products`)
- `/admin/categories`, `/admin/attributes`, `/admin/colors-sizes`
- `/admin/enquiries`, `/admin/clients`
- `/admin/collaborators`
- `/admin/settings`

At each width, on every admin route, expect:

**From 768 px, the Espresso Night sidebar:**
- the inverted logo (`img[alt="The Alienz"]`, computed `filter` → `invert(1)`) linking to `/admin`;
- the groups in order: *(untitled)* Dashboard; **Catalogue**: Products, Categories, Attributes, Colours & Sizes; **Customers**: Enquiries, Clients; **Brand**: Collaborators; **Settings**: Settings;
- the footer's `View shop` link to `/` and a `Log out` button. **Do not click `Log out`.**

**Below 768 px (390 px):**
- the sidebar is hidden, and the menu button opens the mobile menu with the same groups and items;
- Esc closes it, and focus returns to the menu button;
- nothing in the menu is clicked except to navigate.

**The active item:**
- exactly one nav link has `aria-current="page"`: Dashboard only on `/admin`, Products on all three product routes, and the matching item elsewhere.

**The Enquiries badge:**
- read `enquiries.new` from the `GET /admin/dashboard` response in the network panel;
- if it is > 0, the Enquiries item shows a badge with that number and `aria-label` `"<n> new"`;
- if it is 0, there is no badge;
- the layout refetches the dashboard on each route change, and the badge value doesn't change during the checks (they write nothing).

**Every page:**
- `document.documentElement.scrollWidth <= window.innerWidth` → `true`;
- the console is clean (no errors, no warnings).

- [ ] **C3: Compact density applies to the admin subtree**

At 1440 px on `/admin`, run:

```js
(() => {
  const el = document.querySelector('[data-density="compact"]')
  return {
    found: Boolean(el),
    admin: el && getComputedStyle(el).getPropertyValue('--density').trim(),
    root: getComputedStyle(document.documentElement).getPropertyValue('--density').trim(),
  }
})()
```

Expected: `{ found: true, admin: '.8', root: '1.2' }`. The browser may print `0.8`, which counts as equal.
- `root` is the storefront's `comfy` density. `admin` is vcs-ui's `[data-density=compact]{--density:.8}`, now applied to the admin subtree.
- Also on `/`, `document.querySelector('[data-density="compact"]')` → `null`: the storefront keeps comfy spacing.
- If Task 3's density spike dropped the attribute (recorded in its task), expect `found: false` instead, and confirm that Task 3's note says so.

- [ ] **C4: Every admin page's header and data (read-only)**

At each width, visit each route by clicking sidebar links. Expected on every page: `document.querySelectorAll('h1').length` → `1`, holding the page title.
- **`/admin`:**
  - `h1` `Dashboard`;
  - four stats: `Active products` (`<active> / <max>`), `New enquiries`, `New clients (30 days)`, and `Storage quota` (`<quota_mb> MB`, with no "used" anywhere), matching the `GET /admin/dashboard` response;
  - a donut labelled `Enquiries by status` and a bar chart labelled `Enquiries in the last 14 days`, each with its visually hidden text equivalent in the DOM;
  - up to 5 recent enquiries linking to `/admin/enquiries`, then `View all`;
  - no `Acceptance Rate` gauge.
- **`/admin/products`:**
  - `h1` `Products` and a `New product` link to `/admin/products/new`;
  - the grid's row count across its pages equals `total` from the first `GET /admin/products` response;
  - the requests use `page_size=100` and stop once `total` is reached;
  - each row shows a photo or placeholder, the name, the category or `—`, a `€` price and the status badges;
  - typing a product's name into the grid's search narrows the rows (a client-side filter: no new request).
- **`/admin/products/new` and `/admin/products/<id>`:** as in Task 11, Step 10, points 1–2.
- **`/admin/categories`:**
  - `h1` `Categories`, a `Name` field with `Add category`, and a list named `Categories`;
  - each item has `Move <name> up` / `Move <name> down` (the first item's Up and the last item's Down disabled), a `Show in navbar` switch and `Delete`;
  - the items come in the `GET /categories` order.
- **`/admin/attributes`:**
  - `h1` `Attributes`, with tabs `Models`, `Fits`, `Materials` and `Accessory styles`;
  - opening each tab for the first time sends exactly one `GET /admin/ref/attributes?type=<type>`, and going back to a tab sends none;
  - each panel shows its list, or `No <label> yet.`.
- **`/admin/colors-sizes`:**
  - `h1` `Colours & Sizes`, and two sections, `Colours` and `Sizes`: side by side at 1440 px, stacked at 390 and 768 px;
  - each colour row shows a swatch with a 1px taupe boundary, the name and the hex;
  - an empty list reads `No colours added yet.` / `No sizes added yet.`.
- **`/admin/enquiries`:**
  - `h1` `Enquiries`, a `Status` select (All / New / Read / Accepted / Rejected), and a grid whose row count equals the response `total`;
  - choosing `Accepted` narrows the rows with no new request; then set it back to `All`;
  - clicking a row opens the `Enquiry` drawer, with the product, customer, size / colour / quantity, date, the full message and the status actions. It is full screen at 390 px. Esc closes it. **No status button is pressed here.**
- **`/admin/clients`:**
  - `h1` `Clients`, and a grid whose row count equals the response `total`;
  - each row has role and status badges and `Disable` or `Enable`;
  - `Promote to admin` appears only on rows whose role is `client` (the owner is signed in).
- **`/admin/collaborators`:**
  - `h1` `Collaborators` and `Add collaborator`, with a list that has move buttons, thumbnails, type badges, `Edit` and `Delete`;
  - `Add collaborator` opens the `Add collaborator` drawer; close it with Esc, **without saving**.
- **`/admin/settings`:** as in Task 12, Step 7 (the read-only part).

- [ ] **C5: The sticky action bar stays visible**

At 390 and 1440 px, on `/admin/products/<id>` and `/admin/settings`:
1. Run `getComputedStyle(document.querySelector('main')).overflowX` → `"clip"` and `…overflowY` → `"visible"`.
2. Scroll to the top.
   - If `document.documentElement.scrollHeight > window.innerHeight`, then the bar's submit button (`form button[type="submit"]`) has `getBoundingClientRect().bottom <= window.innerHeight` and `top >= 0`. The bar is on screen before any scrolling.
   - At 1440 px, Settings may fit without scrolling. Then only confirm that the button is on screen.
3. Scroll halfway: the button is still on screen, pinned to the bottom edge.
4. Scroll to the bottom. The last `FormSection` card's `getBoundingClientRect().bottom` is ≤ the bar's `getBoundingClientRect().top`, so the bar covers no content. The bar's background is the Ivory token, with a top border.

- [ ] **C6: Write flows, only under the write guard**

Run at 1440 px, moving between pages with sidebar links.
- Before the first flow, install the write guard and run its probe (see "The write guard").
- Before each action, read `window.__writeGuard` → `true` and note `n`.
- Each flow expects `window.__blockedWrites.length === n + 1`, with the newest entry's method, and a `url` ending in the path shown.
- The network panel must show **no** request with that method.

| # | Page and action | Blocked request | Expected on the page |
|---|---|---|---|
| a | `/admin/products`: the first row's `Delete`, then confirm `Delete` in `Delete Product` | `DELETE /admin/products/<id>` | toast `Failed to delete product. Please try again.`; the row is still listed |
| b | `/admin/products/<id>`: `Save` with no changes | `PUT /admin/products/<id>` | toast `Failed to save product. Please try again.`; still on the form |
| c | `/admin/categories`: `Move <first> down` | `PATCH /admin/categories/reorder` | the order returns to the original; toast `Couldn't save the new order.` |
| d | `/admin/categories`: the first item's `Show in navbar` switch | `PATCH /admin/categories/<id>/navbar` | the page shows Task 8's failure feedback; after C6's reload the switch is in its original state |
| e | `/admin/attributes`, `Models` tab (skip if it has fewer than 2 items; use the first tab that has 2): `Move <first> down` | `PATCH /admin/ref/attributes/reorder` | the order is restored; toast `Couldn't save the new order.` |
| f | `/admin/colors-sizes`: `Move <first colour> down` | `PATCH /admin/ref/colors/reorder` | the order is restored; toast `Couldn't save the new order.` |
| g | `/admin/collaborators`: `Move <first> down` | `PATCH /collaborators/reorder` | the order is restored; toast `Couldn't save the new order.` |
| h | `/admin/collaborators`: the first item's `Edit`, then `Save` in the `Edit collaborator` drawer with no changes | `PUT /collaborators/<id>` | the existing save-failure toast; close the drawer with Esc |
| i | `/admin/enquiries`: open the first row; press `Mark read` if its status is New, otherwise `Accept` | `PATCH /admin/enquiries/<id>` | inline `role="alert"` `Failed to update enquiry. Please try again.`; the status badge is unchanged |
| j | `/admin/clients`: `Disable` (or `Enable`) on the first row, confirming if asked | `PUT /admin/clients/<id>/disable` (or `/enable`) | the existing failure toast; the status badge is unchanged |
| k | `/admin/clients`, only if a `client` row exists: `Promote to admin`, then confirm `Promote to Admin` | `POST /admin/clients/<id>/promote` | the existing failure toast; the role badge is still `client` |
| l | `/admin/settings`: add `0` to `Max wishlist items`, then `Save changes`. **Never touch `maintenance_mode` or `allow_registrations`.** | `PUT /admin/settings/max_wishlist_items` | inline alert `Failed to save setting "max_wishlist_items". Please try again.`; no `Settings saved.` toast |

Then **reload** each page from the table (this drops the guard; it is fine, because only reads follow).
- Expected: the product, its fields, the category, attribute, colour and collaborator orders, the navbar switch, the enquiry's status, the client's status and role, and `max_wishlist_items` are all exactly as they were before C6.
- Finally, read the session's network log (`read_network_requests`, filtered to `localhost:8000`). Expected: apart from `GET` and the CORS preflight `OPTIONS` requests, every request is `POST /auth/refresh`, the session restore each full page load makes. There is no `POST`, `PUT`, `PATCH` or `DELETE` to any other path. Blocked attempts never reach the log.

- [ ] **C7: The final gate**

From `frontend/`:
- Run `npx vitest run`. Expected: `Tests  396 passed (396)` and `Test Files  71 passed (71)`, with no `act()` warnings and no output beyond the pre-existing React Router notices.
- Run `npm run build`. Expected: it succeeds.

From the repo root:
- Run `pytest`. Expected: `1 failed, 29 passed, 93 skipped`; the backend is unchanged, and the failure is the known `test_image_processor.py::test_thumbnail_is_300x300`.
- Run `pytest -m no_db`. Expected: it passes.

Then run:
- `git log --oneline 00920ba..HEAD` → 12 commits, one per task, each ending with the two trailer lines.
- `git diff --stat 00920ba..HEAD -- api migrations tests requirements.txt vercel.json` → no output (D2: frontend only).
- `grep -rnE "components/ui/(Chip|Dialog)|SortHeader|topBar" frontend/src` → no output.
- `ls frontend/src | grep __spike_` → no output.
- `git status --short` → clean, apart from the untracked `frontend/CLAUDE.md`, `frontend/src/pages/admin/CLAUDE.md` and `node-compile-cache/`.
- `git branch --show-current` → `feat/atelier-redesign`.

---

## Plan 4 done when

- [ ] All 12 tasks are committed on `feat/atelier-redesign`, and nothing was committed to `main`.
- [ ] `npx vitest run` gives `Tests  396 passed (396)` and `Test Files  71 passed (71)`, with pristine output.
- [ ] `npm run build` passes.
- [ ] `pytest` gives `1 failed, 29 passed, 93 skipped`, the failure being the known `test_thumbnail_is_300x300`.
- [ ] Frontend only (D2): `git diff 00920ba..HEAD -- api migrations tests` is empty.
- [ ] API layer:
  - client enable, disable and promote parse narrow responses, so their success toasts show (B5);
  - `getAdminProduct` replaces the form's direct client call (B12);
  - `AdminProductFilters` is `{ page?, page_size? }` (B11);
  - `fetchAllPages` fails loudly past 50 pages.
- [ ] Shell:
  - grouped navigation (Catalogue, Customers, Brand, and Settings for the owner only);
  - the new-enquiry badge only when there are new enquiries;
  - one active item with `aria-current="page"`;
  - `View shop`, and `Log out` behind the confirm (B8);
  - compact density on the admin subtree only, unless Task 3 recorded that it was dropped.
- [ ] Every admin page renders exactly one `AdminPageHeader` holding its only `h1`, and has a test file.
- [ ] Dashboard:
  - four stats, with no storage "used" figure (B6);
  - the status donut and the 14-day bars, each with a text equivalent;
  - the 5 most recent enquiries;
  - the Acceptance Rate gauge is removed and recorded as an owner-visible change.
- [ ] Lists: products, enquiries and clients load every row through `fetchAllPages` and use `DataGrid`'s own search, sort and paging.
  - `SortHeader`, the external `Pagination`, the debounce and the `topBar` selector are gone (B10).
  - Enquiries open in a drawer that keeps the B13 product merge.
  - `Promote to admin` shows only to the owner (B7).
- [ ] Categories, collaborators, attributes and colours & sizes reorder through `SortableList`, by drag or by the move buttons. A failed reorder restores the order and toasts (B9).
  - Collaborators edit in a drawer, and `ui/Dialog` is deleted.
- [ ] Product form:
  - four sections and a sticky Cancel / Save bar;
  - colours through `ColorSwatches`;
  - every existing message kept;
  - a save after a partial image-upload failure updates rather than duplicates (B14);
  - `ImageUploader` has square cells with 3:4 thumbnails;
  - `ui/Chip` is deleted.
- [ ] Settings: one sectioned form whose sticky `Save changes` saves only the changed keys, in sequence. A failed key keeps its value and shows an inline alert.
- [ ] The sticky action bar stays on screen inside `AppShell`: `<main>` is `overflow-x: clip; overflow-y: visible`.
- [ ] `CLAUDE.md` describes the admin building blocks, the shell, the list and sortable-list patterns, the product form, the settings form and the `<main>` overflow rule.
- [ ] Controller checks C1–C7 all passed (C1 may be recorded as skipped when the browser was already signed in).
  - No browser check ever sent a write to the production database: every write flow ran under the write guard, and apart from `GET` and CORS `OPTIONS` preflights, the network log holds no request other than `POST /auth/refresh`.
- [ ] Plan 5 (cleanup and release) is still to come; this branch is not merged yet.
