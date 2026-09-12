# Atelier Redesign — Plan 3: Auth and Account

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the auth pages and rebuild the customer account area (Overview, Enquiries, Wishlist, Profile) on the Atelier Ivory brand layer, and make the four small additive backend changes (B1–B4) that these pages and Plan 2's storefront need.

**Architecture:** Backend first. Three additive tasks in `api/routers/` add product fields to the customer's enquiries, a second image to product lists, the category to the product detail, and fix the wishlist contract. Each keeps its row shaping in a pure helper with `no_db` tests. Then the auth shell (`AuthLayout`, `AuthMessage`, `useFeaturedImage`) and its pages. Then an `AccountLayout` layout route with link tabs, and each account page in its own task. Every task leaves the suite green and the app building.

**Tech Stack:** FastAPI + psycopg2 (`RealDictCursor`) + pytest; React 18 + TypeScript (strict), Vite, `@shehandon/vcs-ui` 0.31.1, react-router-dom 6.30, zod 3.25, lucide-react, CSS Modules, Vitest 4 + Testing Library + user-event + jsdom.

**Spec:** `docs/superpowers/specs/2026-09-11-atelier-redesign-design.md`: §4.1 auth, §4.2 account, §6 data flow and errors, §7.1–§7.4 backend changes, §8 testing.

**This is Plan 3 of 5.** Plans 1–2 are on branch `feat/atelier-redesign`. Plan 4 is admin; Plan 5 is cleanup + release.

**Starting point:** `feat/atelier-redesign` at `5d00e07`.
- From `frontend/`: `npx vitest run` gives `Tests  214 passed (214)` and `Test Files  44 passed (44)`, with clean output; `npm run build` passes.
- From the repo root: `pytest` gives `1 failed, 18 passed, 88 skipped`. The failure is the known `tests/test_image_processor.py::test_thumbnail_is_300x300`, out of scope. DB-backed tests skip with "Cannot connect to test DB" because the local `clothing_test` database is unreachable.
- macOS has no `timeout` command.

## Global Constraints

- Branch: `feat/atelier-redesign`. Never commit to `main`.
- vcs-ui version: `@shehandon/vcs-ui` `0.31.1` exactly (already installed; `package.json` range `^0.31.1`).
- Palette (hex, exact): Ivory `#F4F1EA`, Parchment `#FBF9F4`, Sand `#D9CFBD`, Stone `#6B6258`, Espresso `#1A1714`, Espresso Night `#171411`, Cream `#EDE6D8`, Champagne `#A8864F`, Bronze `#7A5F30`, Gold on Night `#C9AD78`, strong border `#BFB29B`, dark border `#2A2622`.
- Champagne is decorative only (lines, headings ≥ 1.5rem) — never small text. Small gold text uses Bronze.
- Every text colour must meet WCAG AA (≥ 4.5:1).
- Fonts: `--font-display` Cormorant, `--font-sans` Urbanist. Font sizes in `rem` only.
- Square corners: `--radius-base: 0px`. No `border-radius` on product imagery.
- Components: functional, named exports, `readonly` props, theme tokens only (no hard-coded colours in component CSS; a colour swatch's hex from the API is the only inline colour, because it is data).
- CSS: CSS Modules, BEM-free camelCase class names (existing convention), mobile-first `min-width` media queries, breakpoint `768px` = `md`, `1024px` = `lg`.
- Tests first for every behaviour; run with `npx vitest run <path>` from `frontend/`, and backend tests with `pytest <path>` from the repo root.
- Every commit message ends with:
  ```
  Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
  ```
- `CLAUDE.md` must stay in sync with every change (project rule). Never touch its context-mode block or the migrations list (Plan 5). Never stage `frontend/CLAUDE.md` or `frontend/src/pages/admin/CLAUDE.md`. Never read, print or stage `frontend/.npmrc` (it holds a token). Stage explicit paths only — never `git add -A` or `git add .`.
- **D1 (Plan 2):** the dark-surface accent is in `theme.css`; use `data-mode="dark"` on dark surfaces, never re-derive it.
- **D2 revised — Backend:** exactly the four additive backend changes B1–B4 (Tasks 1–3):
  - Existing response fields keep their names and types. No migrations. Parameterised SQL only. Type hints on new Python functions.
  - Only existing frontend API functions are called, except the fixed `addToWishlist` path (B4).
- **D3 Preserve behaviour.** Every behaviour in the "Behaviour inventory" below keeps working; the task that moves a behaviour tests it.
- **D4 No dead code.** The task that replaces a component deletes the old component, its CSS module and its tests in the same task and updates every import.
- **D5 Tests.**
  - Tooling: Vitest + Testing Library + user-event + jsdom.
  - Mock API modules with `vi.mock`. Wrap components that use vcs-ui `useToast` in vcs-ui `ToastProvider`, and routing components in `MemoryRouter`.
  - Page tests are updated, not deleted, unless their subject is deleted.
  - Test output must be pristine: no `act()` warnings, no jsdom "Not implemented" errors, and no `console.error` from Zod. The React Router v7 future-flag notices printed once per file are pre-existing and left to Plan 5; nothing beyond them is allowed.
  - The suite stays green after every task, and each task states the exact expected counts.
  - `npm run build` runs `tsc` over `src`, test files included, with `noUnusedLocals` and `noUnusedParameters`. Test code must type-check too.
- **D6 Verify, don't assume.** Every vcs-ui behaviour relied on below is in "Verified facts"; see that section for how each was checked.
- **D7 Browser checks are controller steps.**
  - Steps marked "(controller)" run in the shared browser session against the already-running dev servers (Vite `http://localhost:5173`, FastAPI `http://localhost:8000`). Never start, stop or restart them.
  - Browser widths: 390, 768 and 1440 px.
  - If a value differs from the expected one, stop and report. Never edit the expected value.
- **D8 "See more" never alone.** `ProductGrid` shows only an odd number of products beside the "See more" tile, so the tile always shares a row at 2 and 4 columns (Task 6).
- **D9 Copy (verbatim).** Hero kicker `New Season`; headline `Quiet Luxury, ` + italic `Made to Move`; hero CTA `Shop the edit` → `/shop`; brand statement `Designed for those who move differently.`; Not-found heading `This page has moved on` with a button to `/shop`; product-page CTA `Enquire about this piece`.
- **D10** Product, category, colour and collaborator names are data: render them exactly as received — no `text-transform`, no string changes.
- **Async test hygiene:** a test that renders a component which fetches must let every mocked request settle inside `act()` before it ends. Either `await screen.findBy…` on the final state, or `await settle()` from `frontend/src/test-utils.ts`.
- **Production database:**
  - The dev backend (`uvicorn` on :8000) uses the production Supabase database.
  - Browser checks never send a write: no enquiry send, wishlist add or remove, profile or address save, password change, register or resend.
  - SQL checks run read-only (`conn.set_session(readonly=True)`) and print aggregates or booleans only, never personal data.
- **Signed-in checks:** account pages need a signed-in user. The controller never types a password. It batches every signed-in browser check into one controller step after the last account task (C4). If the automation browser has no session, it asks the owner to sign in first.
- **Backend tests:**
  - DB-backed pytest tests skip locally; that is expected.
  - Pure row-shaping logic is extracted into functions with `@pytest.mark.no_db` unit tests, so something runs locally.
  - Each backend task states the expected `pytest` totals.
- **Screen-reader-only text** uses the global `.visually-hidden` utility (`styles/global.css`); it is the only such mechanism.
- **D11 Copy (verbatim, Plan 3).**
  - Auth headline `Curated luxury` / `for the discerning few.`; default auth subtitle `Sign in to access your account, orders and wishlist.`; footer `© {year} The Alienz`.
  - Account heading `My Account`; tabs `Overview`, `Enquiries`, `Wishlist`, `Profile`; greeting `Welcome back, {first_name}`.
  - Enquiries empty `No enquiries yet` / `When you enquire about a piece, it appears here.`; wishlist empty `Your wishlist is empty` / `Tap the heart on any piece to save it here.`; both actions `Explore the collection` → `/shop`.
  - Toasts `Profile updated.`, `Address saved.`, `Password changed.`.

## Verified facts

These facts were read from vcs-ui 0.31.1's type definitions (`node_modules/@shehandon/vcs-ui/dist/types`) and its `dist/style.css`, from this repository's code, or from Plan 2's spikes. No new spike was needed. Tasks that depend on a fact repeat it in their intro.

| Area | Verified fact |
|---|---|
| vcs-ui `Tabs` | `items: { value, label, content }[]`, `value` / `onChange`; renders `role="tablist"` of `<button role="tab" aria-selected>` and only the active panel's content; no `href`. Not used (Task 7 uses links). |
| vcs-ui `Badge` | `<span>`; `variant` `solid` / `subtle` / `outline`; `color` `default` / `success` / `warning` / `danger` / `info` / `accent` / `secondary` / `highlight`; `size` `sm` / `md` / `lg`. `BadgeProps` is exported. Subtle = `color: var(--<color>)` on `background: var(--<color>-soft)` (`default` uses `--accent` / `--accent-soft`). |
| Badge contrast (computed from the tokens) | Info `#1f5fa8` on `#e9f1fb` 5.66:1; success `#16794c` on `#e7f4ee` 4.79:1; danger `#b42318` on `#fdeceb` 5.75:1; default (Espresso on `color-mix(Espresso 12%, Parchment)`) 13.28:1. All ≥ 4.5:1, so no token change is planned. C4 confirms the computed values. |
| vcs-ui `Card` | Root `<div>`; `padding` `none` / `sm` / `md` / `lg` (`lg` = `var(--sp-6)`); `href` renders a plain `<a>` (SPA reload — never used). Background `var(--glass-bg)`, which the gilded skin leaves at `var(--surface)` = Parchment (`theme.css`). So account cards are Parchment with no extra CSS. `._card--outline` border is `1px solid var(--border)` (specificity 0,1,0). |
| vcs-ui `EmptyState` | `title?: string` renders as `<p>` (not a heading), `description?: string` as `<div>`, `action` in an actions `<div>`. |
| vcs-ui `Skeleton` | `<div aria-hidden="true">`; `variant` `text` / `rect` / `circle`, `lines`, `animation`. |
| vcs-ui `useToast` | `useToast()` → `{ toast, dismiss }`; `toast({ title: string, description?: string, variant?: 'default' \| 'success' \| 'warning' \| 'danger' \| 'info' \| 'highlight' })`. Inside `ToastProvider` the title text is findable with `findByText`. |
| vcs-ui `Input` / `Container` / `Grid` / `Stack` | `Input` has `revealable` and passes HTML input attributes (`autoComplete`). Required labels may be decorated, so tests match label names with a prefix (`/^Phone/`). `Container` takes `size` and responsive `padding` (`{ base: '4', md: '6' }`). `Grid` / `Stack` take `as`, responsive `columns` / `gap`, and HTML attributes. |
| jsdom / Node | `window.matchMedia` is undefined (`useIsBelowMd` handles it). Node's ICU writes the en-GB short month for September as `Sept`, so date tests avoid September. |
| TypeScript | `npm run build` = `tsc && vite build`; `tsconfig.json` includes `src`, so test files are type-checked. `strict`, `noUnusedLocals` and `noUnusedParameters` are on; `noUncheckedIndexedAccess` is off. Vitest `globals: true`. |
| Router / auth code | `RequireAuth` redirects guests to `/auth/login` with `state={{ from: location }}`, and `WishlistButton` does the same (`navigate('/auth/login', { state: { from: location } })`). `LoginPage` always navigates to `/account`. `AuthContext` exposes no user setter. `SiteHeader` shows no user name, so a changed name shows in the Overview greeting and the Profile form. |
| Confirm email | `ConfirmEmailPage` shows "Invalid link" for `?resend=1&email=…` (no token), so Register's "Resend confirmation" link is broken today. |
| Login | The "Remember me" checkbox's state is never read, and the refresh cookie always has the same `max_age` (`api/routers/auth.py`). |
| `ProductGrid` | Props `{ label, products, seeMore?, loading?, skeletonCount?, showWishlist? }`; `<ul role="list">`; columns `{ base: 2, lg: 4 }`; imports `ProductCard` and `ProductCardSkeleton` from `./ProductCard`. |
| Frontend schemas | `EnquirySchema` already has `product_name` / `product_slug` / `product_thumbnail_url` (`.nullable().default(null)`), `quantity` and `rejection_reason`. `ProductSchema.category` is `.optional()` (not nullable) and the schema is `.passthrough()`. `WishlistItemSchema` requires `id` / `user_id` / `product_id` (uuid) and `created_at`, with `product` optional. Zod strips unknown keys. |
| Address contract (found while writing this plan) | `AddressSchema` requires `user_id` (uuid), but `GET /account/address` and `PUT /account/address` return only `id, street, city, country, postal_code, is_default`. So `getAddress` throws a `ZodError` for anyone with a saved address, which `ProfilePage` swallows. `upsertAddress` throws after every successful save, showing "Failed to save address." Task 10 removes `user_id` from `AddressSchema` and `Address` (frontend only). |
| Wishlist contract (B4) | `addToWishlist` posts to `/account/wishlist` with a JSON body, but the route is `POST /account/wishlist/{product_id}` (405). `GET /account/wishlist` returns flat rows `{id, product_id, name, slug, price, primary_thumbnail}` that `WishlistItemSchema` rejects. |
| Frontend test setup | `useAuth` is mocked per file. `EnquiryDrawer.test.tsx` uses a hoisted `auth` state object with a `USER` whose phone is `+39 111`. `App.test.tsx` mocks `./api/auth`, `./api/products` (`getProducts` resolves `{ items: [] … }`), `./api/categories` and `./api/collaborators`, and uses `settle()`. Fixtures `makeProduct` / `makeImage` / `makeProducts` are in `src/test-fixtures.ts`. |
| Backend tests | `tests/conftest.py`: `clean_tables` (autouse) skips DB tests when it cannot connect; `@pytest.mark.no_db` bypasses it. `db` fixture: autocommit `RealDictCursor`. Helpers: `register_user` (activates the user), `login_user`, `auth_header`. Each test file defines its own `_owner_token` (`/setup` + login). `api.routers.*` import cleanly without a database, so `no_db` tests can import them. |
| Backend schema / models | `product_images`: `id, product_id, url, thumbnail_url, storage_path NOT NULL, thumb_path NOT NULL, is_primary, sort_order` (all NOT NULL). `enquiries`: `phone, size, color, quantity, rejection_reason`. `categories`: `id, name, slug, sort_order, show_in_navbar`. `wishlist_items`: `id, user_id, product_id, created_at NOT NULL`. `EnquiryIn`: `{name, email, phone='', message='', product_id?, size='', color='', quantity=1}`. `ProductIn`: `category_ids` (the primary `category_id` is its first element; there is no `category_id` field). `CategoryIn`: `{name, sort_order=0}`; `POST /admin/categories` returns `{id, name, slug, sort_order, show_in_navbar}`. |
| Auth brand panel contrast | Worst case is a white image under the night overlay. At 85% (`color-mix(in srgb, var(--brand-night) 85%, transparent)`): Cream 9.51:1, Gold on Night 5.47:1. At 70%, Gold on Night falls to 3.14:1, so the overlay is 85%. |
| Production (read-only, aggregates only) | 3 enquiries, all `accepted`, all from 1 user and with a `product_id`; the §7.1 query returns a product name, slug and thumbnail for all 3. All 15 active products have exactly one primary image and a non-primary image, and resolve a category. `wishlist_items` has 0 rows. 0 active users have an empty phone. |

## Behaviour inventory (D3)

| Behaviour today | Where it lives now | Moved/kept by | Covered by |
|---|---|---|---|
| `/account`, `/account/orders`, `/account/wishlist`, `/account/profile` inside `RequireAuth` (guests → `/auth/login` with `state.from`); `/auth/*` standalone; unknown paths → public Not-found | `App.tsx` | Task 7: same paths, now inside an `AccountLayout` layout route. Unknown `/account/*` → Not-found inside `RequireAuth` but outside `AccountLayout` (P2-31: guests sign in first). | `App.test.tsx`, `AccountLayout.test.tsx` |
| Login: `Sign In`, `Welcome back — please enter your details.`, Email, revealable Password, `Forgot password?`, `Invalid email or password.`, `Don't have an account? Create one`; after sign-in → `/account` | `LoginPage.tsx` | Task 5: copy kept. After sign-in, returns to `state.from` when it is a same-site path outside `/auth`, else `/account` (M4). **Owner-visible:** the "Remember me" checkbox is removed; it never did anything. | `LoginPage.test.tsx`, `returnPath.test.ts` |
| Register: First/Last Name side by side from `sm`, Email, Phone, Password, Repeat Password; `Passwords do not match.` live and on submit; the axios `detail` else `Registration failed. Please try again.`; "Check your email" state with a resend link | `RegisterPage.tsx` | Task 5 (the "Check your email" state uses `AuthMessage`) | `RegisterPage.test.tsx` |
| Forgot password: `Password Reset`, `Please contact the store to reset your password.`, `Remembered it? Back to sign in` | `ForgotPasswordPage.tsx` | Task 6 (+ a `Contact the store` button → `/contact`) | `ForgotPasswordPage.test.tsx` (new) |
| Confirm email: `?token=` → success / expired (resend form) / invalid; resend copy `Resend`, `New link sent — check your inbox.`, `Failed to send. Please try again.` | `ConfirmEmailPage.tsx` | Task 6: same states via `AuthMessage`, plus a resend state for `?resend=1&email=` (was "Invalid link": broken resend link) | `ConfirmEmailPage.test.tsx` |
| Auth split screen: brand panel (gradient, text wordmark) + form panel; brand panel hidden below md with a text wordmark | `AuthLayout.tsx` | Task 4: Espresso Night panel with featured image, inverted logo; slim logo bar below md | `AuthLayout.test.tsx` (new) |
| Account overview: `My Account`, `Welcome, {first_name}`, links My Orders / Wishlist / Profile & Address | `AccountDashboardPage.tsx` | Tasks 7: `My Account` moves to `AccountLayout`; `Welcome back, {first_name}` + three card links (Enquiries, Wishlist, Profile) | `AccountDashboardPage.test.tsx` (new) |
| Enquiries: `getMyEnquiries()` first page; `Failed to load enquiries. Please try again.`; list of message / status / date; empty `No orders yet.` | `OrdersPage.tsx` | Task 8: product cards with status badges. **Owner-visible:** empty copy becomes `No enquiries yet` + `Explore the collection`. | `OrdersPage.test.tsx` (new), `enquiryDisplay.test.ts` (new) |
| Wishlist page: loads the list; Remove asks `Remove this item from your wishlist?` (title `Remove from Wishlist`, `Remove`, danger) and removes through the context's `remove`; `Failed to load wishlist. Please try again.`, `Failed to remove item. Please try again.`; empty message | `WishlistPage.tsx` | Task 9: `ProductGrid` with a tertiary Remove per card; `EmptyState` | `WishlistPage.test.tsx`, `ProductGrid.test.tsx` |
| Profile: Personal details (First/Last Name, Phone, email shown), Delivery address (Street, City, Country, Postal Code), Change password (min 8, match, cleared on success); inline success and error text; address load errors swallowed | `ProfilePage.tsx` | Task 10: three Parchment cards; success toasts replace the inline success text; errors stay inline; the address load failure is shown; the saved profile updates the signed-in user | `ProfilePage.test.tsx` (new), `AuthContext.test.tsx` |
| Wishlist hearts toggle via `addToWishlist` / `removeFromWishlist` | `contexts/WishlistContext.tsx`, `api/wishlist.ts` | Task 3 fixes the add path (B4) | `api/wishlist.test.ts` (new); `WishlistContext.test.tsx` unchanged |
| Enquiry drawer: guests type Name / Email / Phone; signed-in users send their profile's name / email / phone | `EnquiryDrawer.tsx` | Task 11: a signed-in user without a phone is asked for one (P2-29) | `EnquiryDrawer.test.tsx` |
| `GET /account/enquiries` → `id, user_id, product_id, name, email, phone, message, size, color, status, created_at` | `api/routers/account.py` | Task 1 adds `quantity`, `rejection_reason`, `product_name`, `product_slug`, `product_thumbnail_url` | `tests/test_account.py` |
| `GET /products` items: primary image only | `api/routers/products.py` | Task 2 adds the first non-primary image (P2-11). A product with no primary image but other images now lists one image, which the frontend's `primaryImage()` falls back to: an improvement. The admin list is unchanged. | `tests/test_products.py` |
| `GET /products/{slug}`: no `category` | `api/routers/products.py` | Task 2 adds `category` when the product has one (P2-26: breadcrumb + "You may also like") | `tests/test_products.py`, `schemas.test.ts` |
| `GET /account/wishlist`: flat rows | `api/routers/wishlist.py` | Task 3 keeps the six flat fields, adds `user_id`, `created_at`, `product` | `tests/test_wishlist.py`, `api/wishlist.test.ts` |

**Pre-existing issues this plan fixes on the way:**
- The wishlist has never worked with real data (B4, Task 3).
- Register's "Resend confirmation" link lands on "Invalid link" (Task 6).
- The Profile page cannot load or save an address because `AddressSchema` expects a `user_id` the API never sends (Task 10).
- Login's "Remember me" is a no-op (Task 5).
- Login ignores `state.from` (M4, Task 5).
- Cards never swap images (P2-11, Task 2).
- The product page has no category crumb or "You may also like" (P2-26, Task 2).
- `/account/nope` shows the public 404 to guests (P2-31, Task 7).
- Signed-in enquiries can go out without a phone (P2-29, Task 11).

**Side effect to know about:** `updateUser` replaces `user`, so `WishlistProvider` (an effect on `[user]`) re-fetches the saved ids once after a profile save. That is one extra `GET /account/wishlist` and is harmless.

**Out of scope:** pagination of `/account/enquiries` beyond the first 20; the admin enquiry list's thumbnail choice (Plan 4); `tests/test_products.py::test_filter_by_category` posts a `category_id` that `ProductIn` ignores (DB-backed, skipped locally; Plan 4).

## File Structure

| File | Status | Responsibility |
|---|---|---|
| `api/routers/account.py` | Modify | B1: enquiry product fields; `_account_enquiry()` |
| `api/routers/products.py` | Modify | B2: `PRODUCT_CARD_COLUMNS` / `PRODUCT_CARD_JOINS`, secondary image in `_normalise_product_row()`; B3: `_category_from_row()`, `category` on the detail |
| `api/routers/wishlist.py` | Modify | B4: `_wishlist_item()`, list with nested product |
| `tests/test_account.py`, `tests/test_products.py`, `tests/test_wishlist.py` | Modify | `no_db` helper tests + DB-backed endpoint tests |
| `frontend/src/api/wishlist.ts` (+ `wishlist.test.ts`) | Modify / Create | B4: add path `POST /account/wishlist/{id}`; contract test |
| `frontend/src/api/schemas/schemas.test.ts` | Modify | `ProductSchema.category`, `AddressSchema` contract tests |
| `frontend/src/hooks/useFeaturedImage.ts` (+ test) | Create | First featured product's primary image URL for the auth panel |
| `frontend/src/pages/auth/AuthLayout.tsx` (+ css, new test) | Rewrite | Auth shell (§4.1) |
| `frontend/src/pages/auth/AuthMessage.tsx` (+ css, test) | Create | Centred auth status message |
| `frontend/src/utils/returnPath.ts` (+ test) | Create | Zod-validated "return after sign-in" path |
| `frontend/src/pages/auth/LoginPage.tsx`, `RegisterPage.tsx`, `ForgotPasswordPage.tsx`, `ConfirmEmailPage.tsx` (+ tests) | Modify | Pages on the new shell; return path; resend mode |
| `frontend/src/pages/account/AccountLayout.tsx` (+ css, test) | Create | Account heading + link tabs + outlet (§4.2) |
| `frontend/src/App.tsx` (+ `App.test.tsx`) | Modify | Account layout route; `/account/*` not-found inside `RequireAuth` |
| `frontend/src/pages/account/AccountDashboardPage.tsx` (+ css, new test) | Rewrite | Overview |
| `frontend/src/pages/account/enquiryDisplay.ts` (+ test) | Create | Status → badge label/colour; `5 Mar 2026` dates |
| `frontend/src/pages/account/OrdersPage.tsx` (+ css, new test) | Rewrite | Enquiries |
| `frontend/src/components/brand/ProductGrid.tsx` (+ css, test) | Modify | `renderAction` slot |
| `frontend/src/pages/account/WishlistPage.tsx` (+ css, test) | Rewrite | Wishlist |
| `frontend/src/contexts/AuthContext.tsx` (+ test) | Modify | `updateUser` |
| `frontend/src/api/schemas/account.ts`, `frontend/src/types/index.ts`, `frontend/src/api/account.ts` | Modify | `Address` without `user_id` |
| `frontend/src/pages/account/ProfilePage.tsx` (+ css, new test) | Rewrite | Profile |
| `frontend/src/components/brand/EnquiryDrawer.tsx` (+ test) | Modify | Phone for signed-in users without one |
| `CLAUDE.md` | Modify | Kept in sync per task |

---

### Task 1: Product fields on the customer's enquiries (B1, spec §7.1)

`GET /account/enquiries` today returns no product data, no `quantity` and no `rejection_reason`, so the Enquiries page (Task 8) cannot show the product. This task replaces the query with the spec §7.1 query. The thumbnail is the primary image's `thumbnail_url` (primary first, then `sort_order`): the card image the customer recognises. The count query does not change. The row conversion moves into a pure `_account_enquiry()` so a `no_db` test covers it locally.

The DB-backed tests follow `tests/test_enquiries.py`. They create the enquiry with `POST /enquiries` and the user's bearer token, patching both email senders. They create the product via `/setup` + `/admin/products` with a local `_owner_token`, and insert images with the `db` fixture (`url, thumbnail_url, storage_path, thumb_path` are all NOT NULL).

**Files:**
- Modify: `api/routers/account.py:29-61` (`get_my_enquiries`) + new `_account_enquiry()` above it
- Test: `tests/test_account.py`
- Modify: `CLAUDE.md` (Backend patterns, the `account.py` bullet)

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces:
  - `_account_enquiry(row: dict) -> dict` in `api/routers/account.py`.
  - `GET /account/enquiries` items: `{ id, user_id, product_id, name, email, phone, message, size, color, quantity, status, rejection_reason, created_at, product_name, product_slug, product_thumbnail_url }`. The last three are `null` for a general enquiry or a deleted product. The frontend `EnquirySchema` already reads all of these (Task 8).

- [ ] **Step 1: Write the failing tests**

Replace the whole of `tests/test_account.py` with the following. The five existing tests are unchanged; the import block, the `_owner_token` helper and the four tests at the end are new.

```python
import os
import uuid
from datetime import datetime, timezone
from unittest.mock import patch

import pytest

from api.routers.account import _account_enquiry
from tests.conftest import register_user, login_user, auth_header

SETUP_PAYLOAD = {
    "email": os.environ.get("ADMIN_EMAIL", "owner@example.com"),
    "password": os.environ.get("ADMIN_PASSWORD", "ownerpassword"),
    "first_name": "Owner",
    "last_name": "User",
}


def _owner_token(client):
    client.post("/setup", json=SETUP_PAYLOAD)
    r = client.post("/auth/login", json={
        "email": SETUP_PAYLOAD["email"],
        "password": SETUP_PAYLOAD["password"],
    })
    return r.json()["access_token"]


def test_get_own_profile(client):
    register_user(client, "alice@example.com", "pass1234", "Alice", "Smith")
    token = login_user(client, "alice@example.com", "pass1234")
    r = client.get("/account/profile", headers=auth_header(token))
    assert r.status_code == 200
    assert r.json()["email"] == "alice@example.com"
    assert r.json()["first_name"] == "Alice"


def test_update_profile(client):
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    r = client.put("/account/profile", json={"first_name": "Alicia", "last_name": "Brown"},
                   headers=auth_header(token))
    assert r.status_code == 200
    assert r.json()["first_name"] == "Alicia"


def test_change_password(client):
    register_user(client, "alice@example.com", "oldpass")
    token = login_user(client, "alice@example.com", "oldpass")
    r = client.post("/account/change-password",
                    json={"current_password": "oldpass", "new_password": "newpass123"},
                    headers=auth_header(token))
    assert r.status_code == 200
    # Old password no longer works
    r2 = client.post("/auth/login", json={"email": "alice@example.com", "password": "oldpass"})
    assert r2.status_code == 401


def test_save_address(client):
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    r = client.put("/account/address", json={
        "street": "123 Main St", "city": "London",
        "country": "UK", "postal_code": "SW1A 1AA",
    }, headers=auth_header(token))
    assert r.status_code == 200
    assert r.json()["city"] == "London"


def test_get_address(client):
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    client.put("/account/address", json={
        "street": "10 Downing St", "city": "London",
        "country": "UK", "postal_code": "SW1A 2AA",
    }, headers=auth_header(token))
    r = client.get("/account/address", headers=auth_header(token))
    assert r.status_code == 200
    assert r.json()["street"] == "10 Downing St"


# ── GET /account/enquiries ────────────────────────────────────────────────────

def _enquiry_row(**overrides) -> dict:
    """A GET /account/enquiries row as psycopg2 returns it."""
    row = {
        "id": uuid.UUID("00000000-0000-0000-0000-0000000000e1"),
        "user_id": uuid.UUID("00000000-0000-0000-0000-0000000000d1"),
        "product_id": uuid.UUID("00000000-0000-0000-0000-0000000000a1"),
        "name": "Ada Lovelace", "email": "ada@example.com", "phone": "+39 111",
        "message": "Is it lined?", "size": "M", "color": "Blue", "quantity": 2,
        "status": "accepted", "rejection_reason": None,
        "created_at": datetime(2026, 3, 5, 12, 0, tzinfo=timezone.utc),
        "product_name": "Blue Dress", "product_slug": "blue-dress",
        "product_thumbnail_url": "https://cdn.test/primary-thumb.webp",
    }
    row.update(overrides)
    return row


@pytest.mark.no_db
def test_account_enquiry_converts_ids_and_dates():
    assert _account_enquiry(_enquiry_row()) == {
        "id": "00000000-0000-0000-0000-0000000000e1",
        "user_id": "00000000-0000-0000-0000-0000000000d1",
        "product_id": "00000000-0000-0000-0000-0000000000a1",
        "name": "Ada Lovelace", "email": "ada@example.com", "phone": "+39 111",
        "message": "Is it lined?", "size": "M", "color": "Blue", "quantity": 2,
        "status": "accepted", "rejection_reason": None,
        "created_at": "2026-03-05T12:00:00+00:00",
        "product_name": "Blue Dress", "product_slug": "blue-dress",
        "product_thumbnail_url": "https://cdn.test/primary-thumb.webp",
    }


@pytest.mark.no_db
def test_account_enquiry_leaves_a_general_enquiry_without_product_fields():
    item = _account_enquiry(_enquiry_row(
        product_id=None, product_name=None, product_slug=None, product_thumbnail_url=None,
    ))
    assert item["product_id"] is None
    assert item["product_name"] is None
    assert item["product_slug"] is None
    assert item["product_thumbnail_url"] is None


def test_my_enquiries_include_the_product_and_its_primary_thumbnail(client, db):
    owner_token = _owner_token(client)
    product = client.post("/admin/products", json={
        "name": "Blue Dress", "price": 49.99, "is_active": True,
    }, headers=auth_header(owner_token)).json()
    with db.cursor() as cur:
        # The non-primary image sorts first: the thumbnail must still be the primary one.
        cur.execute(
            """
            INSERT INTO product_images (product_id, url, thumbnail_url, storage_path, thumb_path, is_primary, sort_order)
            VALUES (%s, 'https://cdn.test/other.webp', 'https://cdn.test/other-thumb.webp',
                    'p/other.webp', 'p/other_thumb.webp', FALSE, 0),
                   (%s, 'https://cdn.test/primary.webp', 'https://cdn.test/primary-thumb.webp',
                    'p/primary.webp', 'p/primary_thumb.webp', TRUE, 1)
            """,
            (product["id"], product["id"]),
        )
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    with patch("api.routers.enquiries.send_enquiry_notification"), \
         patch("api.routers.enquiries.send_enquiry_confirmation"):
        r = client.post("/enquiries", json={
            "name": "Alice", "email": "alice@example.com", "phone": "555-0100",
            "product_id": product["id"], "size": "M", "color": "Blue", "quantity": 2,
        }, headers=auth_header(token))
    assert r.status_code == 201, r.text

    r = client.get("/account/enquiries", headers=auth_header(token))
    assert r.status_code == 200
    [item] = r.json()["items"]
    assert item["product_id"] == product["id"]
    assert item["product_name"] == "Blue Dress"
    assert item["product_slug"] == "blue-dress"
    assert item["product_thumbnail_url"] == "https://cdn.test/primary-thumb.webp"
    assert item["quantity"] == 2
    assert item["rejection_reason"] is None
    assert (item["size"], item["color"]) == ("M", "Blue")


def test_general_enquiry_has_no_product_fields(client):
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    with patch("api.routers.enquiries.send_enquiry_notification"), \
         patch("api.routers.enquiries.send_enquiry_confirmation"):
        r = client.post("/enquiries", json={
            "name": "Alice", "email": "alice@example.com", "message": "Do you ship to Rome?",
        }, headers=auth_header(token))
    assert r.status_code == 201, r.text

    [item] = client.get("/account/enquiries", headers=auth_header(token)).json()["items"]
    assert item["product_id"] is None
    assert item["product_name"] is None
    assert item["product_slug"] is None
    assert item["product_thumbnail_url"] is None
    assert item["quantity"] == 1
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pytest tests/test_account.py -v`
Expected: collection error — `ImportError: cannot import name '_account_enquiry' from 'api.routers.account'` (`1 error`).

- [ ] **Step 3: Implement**

In `api/routers/account.py`, replace the whole `get_my_enquiries` function (lines 29–61) with:

```python
def _account_enquiry(row: dict) -> dict:
    """One GET /account/enquiries item, with psycopg2 types converted to JSON-safe primitives.

    product_name, product_slug and product_thumbnail_url are None for a general
    enquiry and for an enquiry whose product was deleted.
    """
    item = dict(row)
    item["id"] = str(item["id"])
    item["user_id"] = str(item["user_id"]) if item["user_id"] else None
    item["product_id"] = str(item["product_id"]) if item["product_id"] else None
    item["created_at"] = item["created_at"].isoformat() if item["created_at"] else None
    return item


@router.get("/enquiries")
def get_my_enquiries(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
    conn=Depends(get_db),
) -> dict:
    offset = (page - 1) * page_size
    with conn.cursor() as cur:
        # The thumbnail is the primary image's (then the lowest sort_order): the product card's image.
        cur.execute(
            """
            SELECT e.id, e.user_id, e.product_id, e.name, e.email, e.phone, e.message,
                   e.size, e.color, e.quantity, e.status, e.rejection_reason, e.created_at,
                   p.name AS product_name,
                   p.slug AS product_slug,
                   (SELECT pi.thumbnail_url FROM product_images pi
                    WHERE pi.product_id = p.id
                    ORDER BY pi.is_primary DESC, pi.sort_order ASC
                    LIMIT 1) AS product_thumbnail_url
            FROM enquiries e
            LEFT JOIN products p ON p.id = e.product_id
            WHERE e.user_id = %s
            ORDER BY e.created_at DESC
            LIMIT %s OFFSET %s
            """,
            (current_user["id"], page_size, offset),
        )
        rows = cur.fetchall()
        cur.execute("SELECT COUNT(*) AS total FROM enquiries WHERE user_id = %s", (current_user["id"],))
        total = cur.fetchone()["total"]

    items = [_account_enquiry(row) for row in rows]
    return {"items": items, "total": total, "page": page, "page_size": page_size}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `pytest tests/test_account.py -v`
Expected: `2 passed, 7 skipped` (the two `no_db` tests pass; the five existing and two new DB tests skip with "Cannot connect to test DB").

- [ ] **Step 5: Run the whole backend suite**

Run: `pytest`
Expected: `1 failed, 20 passed, 90 skipped` (the failure is the known `test_thumbnail_is_300x300`).

- [ ] **Step 6: Update `CLAUDE.md`**

In the Backend patterns section, replace:

```
- `account.py` covers: `GET/PUT /account/profile`, `POST /account/change-password`, `GET/PUT /account/address`, `GET /account/enquiries`. All profile/user endpoints must return `is_active` — omitting it causes the frontend Zod `UserSchema` to reject the response.
```

with:

```
- `account.py` covers: `GET/PUT /account/profile`, `POST /account/change-password`, `GET/PUT /account/address`, `GET /account/enquiries`. All profile/user endpoints must return `is_active` — omitting it causes the frontend Zod `UserSchema` to reject the response. `GET /account/enquiries` also returns each enquiry's `quantity` and `rejection_reason`, and its product's `product_name`, `product_slug` and `product_thumbnail_url` (the primary image's thumbnail); all three are `null` for a general enquiry or a deleted product. `_account_enquiry()` shapes each row.
```

- [ ] **Step 7 (controller): Check the query read-only against production**

From the repo root (reads `DATABASE_URL` from `.env` through `api.config`; prints counts only):

```bash
cd /Users/don/Desktop/Software/alienz
python3 - <<'EOF'
import psycopg2
from psycopg2.extras import RealDictCursor
from api.config import settings

QUERY = """
SELECT e.id, e.user_id, e.product_id, e.name, e.email, e.phone, e.message,
       e.size, e.color, e.quantity, e.status, e.rejection_reason, e.created_at,
       p.name AS product_name,
       p.slug AS product_slug,
       (SELECT pi.thumbnail_url FROM product_images pi
        WHERE pi.product_id = p.id
        ORDER BY pi.is_primary DESC, pi.sort_order ASC
        LIMIT 1) AS product_thumbnail_url
FROM enquiries e
LEFT JOIN products p ON p.id = e.product_id
WHERE e.user_id = %s
ORDER BY e.created_at DESC
LIMIT %s OFFSET %s
"""

conn = psycopg2.connect(dsn=settings.database_url, cursor_factory=RealDictCursor)
conn.set_session(readonly=True)
try:
    with conn.cursor() as cur:
        cur.execute("SELECT DISTINCT user_id FROM enquiries WHERE user_id IS NOT NULL")
        user_ids = [r["user_id"] for r in cur.fetchall()]
        totals = {"users": len(user_ids), "rows": 0, "product_name": 0, "product_slug": 0,
                  "product_thumbnail_url": 0, "int_quantity": 0}
        for user_id in user_ids:
            cur.execute(QUERY, (user_id, 100, 0))
            for row in cur.fetchall():
                totals["rows"] += 1
                for key in ("product_name", "product_slug", "product_thumbnail_url"):
                    totals[key] += row[key] is not None
                totals["int_quantity"] += isinstance(row["quantity"], int)
    print(totals)
finally:
    conn.close()
EOF
```

Expected: `{'users': 1, 'rows': 3, 'product_name': 3, 'product_slug': 3, 'product_thumbnail_url': 3, 'int_quantity': 3}`.

- [ ] **Step 8: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add api/routers/account.py tests/test_account.py CLAUDE.md
git commit -F- <<'EOF'
feat: add product name, slug and thumbnail to the customer's enquiries

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 2: Second image in product lists and category on the product detail (B2 + B3, spec §7.2–§7.3)

Two additive changes to `api/routers/products.py`:
- **B2 (P2-11).** `GET /products` also returns each product's first non-primary image (lowest `sort_order`, via a `LEFT JOIN LATERAL`) after the primary one, so product cards swap images on hover. The list's column list and joins move into module constants, `PRODUCT_CARD_COLUMNS` and `PRODUCT_CARD_JOINS`, because Task 3's wishlist query reuses them.
  - `_normalise_product_row` pops the four `secondary_*` keys with a `None` default. So `admin_list_products`, which does not select them, is unchanged.
  - The primary image stays exactly as today (its `sort_order` is still reported as 0).
- **B3 (P2-26).** `GET /products/{slug}` joins the product's primary category and adds `category: {id, name, slug, sort_order, show_in_navbar}`. It **omits the key** when there is none, because the frontend `ProductSchema.category` is `.optional()`, not nullable. The pure `_category_from_row()` pops the five `cat_*` columns.

The frontend needs no code change. `ProductCard` already swaps to `secondaryImage()` and `ProductDetailPage` already reads `product.category`. Two schema tests pin that contract.

**Files:**
- Modify: `api/routers/products.py` (new constants after `_parse_uuid_array`; `_normalise_product_row`; new `_category_from_row`; the `list_products` SELECT; `get_product`)
- Test: `tests/test_products.py`
- Test: `frontend/src/api/schemas/schemas.test.ts`
- Modify: `CLAUDE.md` (Backend patterns, the `_normalise_product_row()` bullet)

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces (all in `api/routers/products.py`):
  - `PRODUCT_CARD_COLUMNS: str` is the SELECT list of a product-card row (aliases: `p` = products, `c` = categories, `pi` = primary image, `sec` = secondary image). It yields the columns `_normalise_product_row` expects: `primary_image_id`, `primary_url`, `primary_thumbnail`, `secondary_image_id`, `secondary_url`, `secondary_thumbnail`, `secondary_sort_order`.
  - `PRODUCT_CARD_JOINS: str` is the joins to append after `FROM products p` (or after a `JOIN products p …`): the category join plus the two image joins.
  - `_normalise_product_row(row: dict) -> dict` returns `images` = `[primary?, secondary?]`. The secondary image is `{"id", "product_id", "url", "thumbnail_url", "is_primary": False, "sort_order": int}`.
  - `_category_from_row(row: dict) -> dict | None`.
  - `GET /products/{slug}` gains `category` only when the product has a `category_id`.

- [ ] **Step 1: Write the failing tests**

Replace the whole of `tests/test_products.py` with the following. The eight existing tests are unchanged; the import block and everything under the two new section comments are new.

```python
import os
import uuid
from datetime import datetime, timezone
from decimal import Decimal

import pytest

from api.routers.products import _category_from_row, _normalise_product_row
from tests.conftest import auth_header

SETUP_PAYLOAD = {
    "email": os.environ.get("ADMIN_EMAIL", "owner@example.com"),
    "password": os.environ.get("ADMIN_PASSWORD", "ownerpassword"),
    "first_name": "Owner",
    "last_name": "User",
}


def _owner_token(client):
    client.post("/setup", json=SETUP_PAYLOAD)
    r = client.post("/auth/login", json={
        "email": SETUP_PAYLOAD["email"],
        "password": SETUP_PAYLOAD["password"],
    })
    return r.json()["access_token"]


def _create_product(client, token, name="Blue Dress", price=49.99):
    return client.post("/admin/products", json={
        "name": name,
        "description": "A lovely dress",
        "price": price,
        "sizes": ["S", "M", "L"],
        "colors": ["Blue", "Black"],
        "is_active": True,
    }, headers=auth_header(token)).json()


def test_public_products_returns_only_active(client):
    token = _owner_token(client)
    _create_product(client, token, "Active Dress")
    client.post("/admin/products", json={
        "name": "Draft Dress", "price": 29.99, "is_active": False,
    }, headers=auth_header(token))
    r = client.get("/products")
    assert r.status_code == 200
    names = [p["name"] for p in r.json()["items"]]
    assert "Active Dress" in names
    assert "Draft Dress" not in names


def test_public_product_detail_by_slug(client):
    token = _owner_token(client)
    _create_product(client, token, "Red Blouse")
    r = client.get("/products/red-blouse")
    assert r.status_code == 200
    assert r.json()["name"] == "Red Blouse"


def test_product_detail_404_for_inactive(client):
    token = _owner_token(client)
    client.post("/admin/products", json={
        "name": "Hidden Item", "price": 10.00, "is_active": False,
    }, headers=auth_header(token))
    r = client.get("/products/hidden-item")
    assert r.status_code == 404


def test_max_products_limit_enforced(client, db):
    with db.cursor() as cur:
        cur.execute("UPDATE site_config SET value = '1' WHERE key = 'max_products'")
    token = _owner_token(client)
    _create_product(client, token, "First Product")
    r = client.post("/admin/products", json={
        "name": "Second Product", "price": 20.00,
    }, headers=auth_header(token))
    assert r.status_code == 422


def test_admin_can_update_product(client):
    token = _owner_token(client)
    product = _create_product(client, token)
    r = client.put(f"/admin/products/{product['id']}",
                   json={"name": "Updated Dress", "price": 59.99, "is_active": True,
                         "sizes": ["M"], "colors": ["Red"]},
                   headers=auth_header(token))
    assert r.status_code == 200
    assert r.json()["name"] == "Updated Dress"


def test_admin_can_delete_product(client):
    token = _owner_token(client)
    product = _create_product(client, token)
    r = client.delete(f"/admin/products/{product['id']}", headers=auth_header(token))
    assert r.status_code == 204


def test_filter_by_category(client):
    token = _owner_token(client)
    cat = client.post("/admin/categories", json={"name": "Skirts"},
                      headers=auth_header(token)).json()
    client.post("/admin/products", json={
        "name": "Mini Skirt", "price": 39.99, "is_active": True,
        "category_id": cat["id"],
    }, headers=auth_header(token))
    _create_product(client, token, "Blue Top")
    r = client.get(f"/products?category={cat['slug']}")
    assert len(r.json()["items"]) == 1
    assert r.json()["items"][0]["name"] == "Mini Skirt"


# ── Product-card rows: primary + secondary image (B2) ─────────────────────────

PRODUCT_ID = "00000000-0000-0000-0000-0000000000a1"
PRIMARY_ID = uuid.UUID("00000000-0000-0000-0000-0000000000b1")
SECONDARY_ID = uuid.UUID("00000000-0000-0000-0000-0000000000b2")
SECONDARY_KEYS = ("secondary_image_id", "secondary_url", "secondary_thumbnail", "secondary_sort_order")

PRIMARY_COLUMNS = {
    "primary_image_id": PRIMARY_ID,
    "primary_url": "https://cdn.test/1.webp",
    "primary_thumbnail": "https://cdn.test/1-thumb.webp",
}
SECONDARY_COLUMNS = {
    "secondary_image_id": SECONDARY_ID,
    "secondary_url": "https://cdn.test/2.webp",
    "secondary_thumbnail": "https://cdn.test/2-thumb.webp",
    "secondary_sort_order": 3,
}
PRIMARY_IMAGE = {
    "id": str(PRIMARY_ID), "product_id": PRODUCT_ID,
    "url": "https://cdn.test/1.webp", "thumbnail_url": "https://cdn.test/1-thumb.webp",
    "is_primary": True, "sort_order": 0,
}
SECONDARY_IMAGE = {
    "id": str(SECONDARY_ID), "product_id": PRODUCT_ID,
    "url": "https://cdn.test/2.webp", "thumbnail_url": "https://cdn.test/2-thumb.webp",
    "is_primary": False, "sort_order": 3,
}


def _card_row(**overrides) -> dict:
    """A GET /products row as psycopg2 returns it, with no images."""
    row = {
        "id": uuid.UUID(PRODUCT_ID),
        "name": "Blue Dress", "slug": "blue-dress", "description": "", "price": Decimal("49.99"),
        "sizes": [], "colors": [], "models": [], "fits": [], "materials": [], "accessory_styles": [],
        "is_active": True, "is_featured": False,
        "category_id": None, "category_ids": [], "category_name": None,
        "created_at": datetime(2026, 3, 5, 12, 0, tzinfo=timezone.utc),
        "updated_at": datetime(2026, 3, 5, 12, 0, tzinfo=timezone.utc),
        "primary_image_id": None, "primary_url": None, "primary_thumbnail": None,
        "secondary_image_id": None, "secondary_url": None, "secondary_thumbnail": None,
        "secondary_sort_order": None,
    }
    row.update(overrides)
    return row


@pytest.mark.no_db
def test_normalise_lists_the_primary_then_the_secondary_image():
    result = _normalise_product_row(_card_row(**PRIMARY_COLUMNS, **SECONDARY_COLUMNS))
    assert result["images"] == [PRIMARY_IMAGE, SECONDARY_IMAGE]
    assert not any(key in result for key in SECONDARY_KEYS)


@pytest.mark.no_db
def test_normalise_lists_only_the_primary_image_when_there_is_no_other():
    assert _normalise_product_row(_card_row(**PRIMARY_COLUMNS))["images"] == [PRIMARY_IMAGE]


@pytest.mark.no_db
def test_normalise_lists_the_secondary_image_when_there_is_no_primary():
    assert _normalise_product_row(_card_row(**SECONDARY_COLUMNS))["images"] == [SECONDARY_IMAGE]


@pytest.mark.no_db
def test_normalise_lists_no_images_when_there_are_none():
    assert _normalise_product_row(_card_row())["images"] == []


@pytest.mark.no_db
def test_normalise_accepts_an_admin_row_without_secondary_columns():
    row = _card_row(**PRIMARY_COLUMNS)
    for key in SECONDARY_KEYS:
        del row[key]
    assert _normalise_product_row(row)["images"] == [PRIMARY_IMAGE]


def test_list_includes_the_first_non_primary_image(client, db):
    token = _owner_token(client)
    product = _create_product(client, token, "Linen Shirt")
    with db.cursor() as cur:
        cur.execute(
            """
            INSERT INTO product_images (product_id, url, thumbnail_url, storage_path, thumb_path, is_primary, sort_order)
            VALUES (%s, 'https://cdn.test/a.webp', 'https://cdn.test/a-thumb.webp', 'p/a.webp', 'p/a_thumb.webp', TRUE, 2),
                   (%s, 'https://cdn.test/b.webp', 'https://cdn.test/b-thumb.webp', 'p/b.webp', 'p/b_thumb.webp', FALSE, 1),
                   (%s, 'https://cdn.test/c.webp', 'https://cdn.test/c-thumb.webp', 'p/c.webp', 'p/c_thumb.webp', FALSE, 0)
            """,
            (product["id"], product["id"], product["id"]),
        )
    [item] = client.get("/products").json()["items"]
    assert [(i["url"], i["is_primary"], i["sort_order"]) for i in item["images"]] == [
        ("https://cdn.test/a.webp", True, 0),
        ("https://cdn.test/c.webp", False, 0),
    ]


# ── Product detail: category (B3) ─────────────────────────────────────────────

@pytest.mark.no_db
def test_category_from_row_builds_the_category_and_pops_its_columns():
    category_id = uuid.UUID("00000000-0000-0000-0000-0000000000c1")
    row = {"id": "p1", "cat_id": category_id, "cat_name": "Dresses", "cat_slug": "dresses",
           "cat_sort_order": 2, "cat_show_in_navbar": True}
    assert _category_from_row(row) == {
        "id": "00000000-0000-0000-0000-0000000000c1", "name": "Dresses", "slug": "dresses",
        "sort_order": 2, "show_in_navbar": True,
    }
    assert row == {"id": "p1"}


@pytest.mark.no_db
def test_category_from_row_returns_none_without_a_category():
    row = {"id": "p1", "cat_id": None, "cat_name": None, "cat_slug": None,
           "cat_sort_order": None, "cat_show_in_navbar": None}
    assert _category_from_row(row) is None
    assert row == {"id": "p1"}


def test_product_detail_includes_its_category(client):
    token = _owner_token(client)
    cat = client.post("/admin/categories", json={"name": "Dresses"}, headers=auth_header(token)).json()
    client.post("/admin/products", json={
        "name": "Silk Dress", "price": 89.0, "is_active": True, "category_ids": [cat["id"]],
    }, headers=auth_header(token))
    r = client.get("/products/silk-dress")
    assert r.status_code == 200
    assert r.json()["category"] == {
        "id": cat["id"], "name": "Dresses", "slug": "dresses", "sort_order": 0, "show_in_navbar": False,
    }


def test_product_detail_without_a_category_has_no_category_key(client):
    token = _owner_token(client)
    _create_product(client, token, "Plain Tee")
    r = client.get("/products/plain-tee")
    assert r.status_code == 200
    assert "category" not in r.json()
```

Append to `frontend/src/api/schemas/schemas.test.ts`. Change its imports to:

```ts
import { describe, it, expect } from 'vitest'
import { UserSchema } from './auth'
import { AdminDashboardSchema } from './admin'
import { ProductSchema } from './products'
```

and add these two tests inside the existing `describe('Schemas', …)` block, after the last test:

```ts
  it('ProductSchema keeps the category of a product detail response', () => {
    const result = ProductSchema.parse({
      id: 'p1', name: 'Silk Dress', slug: 'silk-dress', price: 89,
      category: { id: 'c1', name: 'Dresses', slug: 'dresses', sort_order: 0, show_in_navbar: false },
    })
    expect(result.category).toEqual({ id: 'c1', name: 'Dresses', slug: 'dresses', sort_order: 0, show_in_navbar: false })
  })

  it('ProductSchema leaves category undefined when the response omits it', () => {
    const result = ProductSchema.parse({ id: 'p1', name: 'Plain Tee', slug: 'plain-tee', price: 20 })
    expect(result.category).toBeUndefined()
  })
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pytest tests/test_products.py -v`
Expected: collection error — `ImportError: cannot import name '_category_from_row' from 'api.routers.products'` (`1 error`).

Run (from `frontend/`): `npx vitest run src/api/schemas/schemas.test.ts`
Expected: PASS (5 tests). These two pin the contract the backend now meets; the schema already supports it.

- [ ] **Step 3: Implement**

In `api/routers/products.py`, insert after `_parse_uuid_array` (after line 26):

```python
# Product-card rows (GET /products, GET /account/wishlist): the product, its primary
# category's name, its primary image and its first non-primary image by sort_order
# (the card's hover image). `_normalise_product_row` turns the primary_* and
# secondary_* columns into `images`. These strings contain no "%": they are formatted
# into queries whose values psycopg2 parameterises.
PRODUCT_CARD_COLUMNS = """
    p.id, p.name, p.slug, p.description, p.price,
    p.sizes, p.colors, p.models, p.fits, p.materials, p.accessory_styles,
    p.is_active, p.is_featured,
    p.category_id, p.category_ids, c.name AS category_name,
    p.created_at, p.updated_at,
    pi.id AS primary_image_id,
    pi.url AS primary_url,
    pi.thumbnail_url AS primary_thumbnail,
    sec.id AS secondary_image_id,
    sec.url AS secondary_url,
    sec.thumbnail_url AS secondary_thumbnail,
    sec.sort_order AS secondary_sort_order
"""

PRODUCT_CARD_JOINS = """
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = TRUE
    LEFT JOIN LATERAL (
        SELECT si.id, si.url, si.thumbnail_url, si.sort_order
        FROM product_images si
        WHERE si.product_id = p.id AND si.is_primary = FALSE
        ORDER BY si.sort_order ASC
        LIMIT 1
    ) sec ON TRUE
"""
```

Replace the whole `_normalise_product_row` function with:

```python
def _normalise_product_row(row: dict) -> dict:
    """Convert all psycopg2 types to JSON-safe Python primitives.

    `images` is the primary image (reported with sort_order 0), then the first
    non-primary image. Only product-card queries select the secondary_* columns;
    the admin list does not, so they default to None.
    """
    row["id"] = str(row["id"])
    row["category_id"] = str(row["category_id"]) if row.get("category_id") else None
    row["category_ids"] = _parse_uuid_array(row.get("category_ids"))
    row["price"] = float(row["price"])
    row["is_active"] = bool(row.get("is_active", False))
    row["is_featured"] = bool(row.get("is_featured", False))
    row["sizes"] = list(row.get("sizes") or [])
    row["colors"] = list(row.get("colors") or [])
    row["models"] = list(row.get("models") or [])
    row["fits"] = list(row.get("fits") or [])
    row["materials"] = list(row.get("materials") or [])
    row["accessory_styles"] = list(row.get("accessory_styles") or [])
    row["description"] = row.get("description") or ""
    row["created_at"] = row["created_at"].isoformat() if row.get("created_at") else ""
    row["updated_at"] = row["updated_at"].isoformat() if row.get("updated_at") else ""

    thumb_id = row.pop("primary_image_id", None)
    primary_url = row.pop("primary_url", None)
    primary_thumb = row.pop("primary_thumbnail", None)
    secondary_id = row.pop("secondary_image_id", None)
    secondary_url = row.pop("secondary_url", None)
    secondary_thumb = row.pop("secondary_thumbnail", None)
    secondary_sort = row.pop("secondary_sort_order", None)

    images: list[dict] = []
    if thumb_id:
        images.append({
            "id": str(thumb_id),
            "product_id": row["id"],
            "url": primary_url or "",
            "thumbnail_url": primary_thumb or "",
            "is_primary": True,
            "sort_order": 0,
        })
    if secondary_id:
        images.append({
            "id": str(secondary_id),
            "product_id": row["id"],
            "url": secondary_url or "",
            "thumbnail_url": secondary_thumb or "",
            "is_primary": False,
            "sort_order": int(secondary_sort),
        })
    row["images"] = images

    return row


def _category_from_row(row: dict) -> dict | None:
    """Pops the cat_* columns of a product detail row; returns its category, or None when it has none."""
    category_id = row.pop("cat_id", None)
    name = row.pop("cat_name", None)
    slug = row.pop("cat_slug", None)
    sort_order = row.pop("cat_sort_order", None)
    show_in_navbar = row.pop("cat_show_in_navbar", None)
    if category_id is None:
        return None
    return {
        "id": str(category_id),
        "name": name,
        "slug": slug,
        "sort_order": int(sort_order),
        "show_in_navbar": bool(show_in_navbar),
    }
```

In `list_products`, replace the first `cur.execute(...)` call (the SELECT, today's lines 121–139) with:

```python
        cur.execute(
            f"""
            SELECT {PRODUCT_CARD_COLUMNS}
            FROM products p
            {PRODUCT_CARD_JOINS}
            {where}
            ORDER BY p.created_at DESC
            LIMIT %s OFFSET %s
            """,
            params + [page_size, offset],
        )
```

(The `COUNT(*)` query below it does not change.)

Replace the whole `get_product` function with:

```python
@router.get("/products/{slug}")
def get_product(slug: str, conn=Depends(get_db)):
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT p.id, p.name, p.slug, p.description, p.price,
                   p.sizes, p.colors, p.models, p.fits, p.materials, p.accessory_styles,
                   p.is_active, p.is_featured,
                   p.category_id, p.category_ids,
                   p.created_at, p.updated_at,
                   c.id AS cat_id, c.name AS cat_name, c.slug AS cat_slug,
                   c.sort_order AS cat_sort_order, c.show_in_navbar AS cat_show_in_navbar
            FROM products p
            LEFT JOIN categories c ON c.id = p.category_id
            WHERE p.slug = %s AND p.is_active = TRUE
            """,
            (slug,),
        )
        product = cur.fetchone()
        if not product:
            raise HTTPException(status_code=404, detail="Product not found")
        cur.execute(
            "SELECT id, url, thumbnail_url, is_primary, sort_order "
            "FROM product_images WHERE product_id = %s ORDER BY sort_order",
            (str(product["id"]),),
        )
        images = cur.fetchall()
    result = dict(product)
    category = _category_from_row(result)
    result["id"] = str(result["id"])
    result["category_id"] = str(result["category_id"]) if result.get("category_id") else None
    result["category_ids"] = _parse_uuid_array(result.get("category_ids"))
    result["price"] = float(result["price"])
    result["is_active"] = bool(result.get("is_active", False))
    result["is_featured"] = bool(result.get("is_featured", False))
    result["sizes"] = list(result.get("sizes") or [])
    result["colors"] = list(result.get("colors") or [])
    result["models"] = list(result.get("models") or [])
    result["fits"] = list(result.get("fits") or [])
    result["materials"] = list(result.get("materials") or [])
    result["accessory_styles"] = list(result.get("accessory_styles") or [])
    result["description"] = result.get("description") or ""
    result["created_at"] = result["created_at"].isoformat() if result.get("created_at") else ""
    result["updated_at"] = result["updated_at"].isoformat() if result.get("updated_at") else ""
    result["images"] = [
        {
            "id": str(img["id"]),
            "product_id": result["id"],
            "url": img["url"],
            "thumbnail_url": img["thumbnail_url"],
            "is_primary": bool(img["is_primary"]),
            "sort_order": int(img["sort_order"]),
        }
        for img in images
    ]
    # Omitted rather than null when there is none: the frontend's ProductSchema.category is optional.
    if category is not None:
        result["category"] = category
    return result
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `pytest tests/test_products.py -v`
Expected: `7 passed, 10 skipped`.

- [ ] **Step 5: Run both suites**

Run: `pytest`
Expected: `1 failed, 27 passed, 93 skipped`.

Run (from `frontend/`): `npx vitest run && npm run build`
Expected: `Tests  216 passed (216)`, `Test Files  44 passed (44)`; build succeeds.

- [ ] **Step 6: Update `CLAUDE.md`**

In the Backend patterns section, replace:

```
- Every product endpoint that returns data must explicitly convert psycopg2 types to JSON-safe Python primitives (`str()` for UUIDs, `float()` for Decimal price, `.isoformat()` for datetimes). Use `_normalise_product_row()` in `products.py` for list endpoints, and do it manually for detail endpoints.
```

with:

```
- Every product endpoint that returns data must explicitly convert psycopg2 types to JSON-safe Python primitives (`str()` for UUIDs, `float()` for Decimal price, `.isoformat()` for datetimes). Use `_normalise_product_row()` in `products.py` for list endpoints, and do it manually for detail endpoints. Product-card queries (`GET /products`, `GET /account/wishlist`) select `PRODUCT_CARD_COLUMNS` with `PRODUCT_CARD_JOINS` (both in `products.py`), so each item's `images` is the primary image, then the first non-primary image by `sort_order` (the card's hover image). The admin list selects no secondary image. `GET /products/{slug}` adds `category` (`{id, name, slug, sort_order, show_in_navbar}`, from the primary `category_id`, via `_category_from_row()`) and omits the key when the product has none, because the frontend `ProductSchema.category` is optional.
```

- [ ] **Step 7 (controller): Check the live list and detail against production data**

The dev backend reloads on file changes; never restart it. If the responses below lack the new fields, stop and report.

Run with `ctx_execute` (language `javascript`):

```js
const list = await fetch('http://localhost:8000/products?page_size=50')
const body = await list.json()
const withTwo = body.items.filter((p) => p.images.length === 2 && p.images[0].is_primary && !p.images[1].is_primary).length
const detailRes = await fetch(`http://localhost:8000/products/${body.items[0].slug}`)
const detail = await detailRes.json()
console.log(JSON.stringify({
  listStatus: list.status, items: body.items.length, withTwo,
  detailStatus: detailRes.status, hasCategory: 'category' in detail,
  categoryKeys: detail.category ? Object.keys(detail.category).sort() : null,
}))
```

Expected: `{"listStatus":200,"items":15,"withTwo":15,"detailStatus":200,"hasCategory":true,"categoryKeys":["id","name","show_in_navbar","slug","sort_order"]}`.

Then the read-only SQL count (prints a number only):

```bash
cd /Users/don/Desktop/Software/alienz
python3 - <<'EOF'
import psycopg2
from api.config import settings

conn = psycopg2.connect(dsn=settings.database_url)
conn.set_session(readonly=True)
try:
    with conn.cursor() as cur:
        cur.execute("""
            SELECT COUNT(*) FROM products p
            WHERE p.is_active = TRUE
              AND EXISTS (SELECT 1 FROM product_images si WHERE si.product_id = p.id AND si.is_primary = FALSE)
        """)
        print({"active_with_non_primary_image": cur.fetchone()[0]})
finally:
    conn.close()
EOF
```

Expected: `{'active_with_non_primary_image': 15}` — equal to `withTwo`.

- [ ] **Step 8: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add api/routers/products.py tests/test_products.py frontend/src/api/schemas/schemas.test.ts CLAUDE.md
git commit -F- <<'EOF'
feat: second image in product lists, category on the product detail

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 3: Wishlist contract (B4, spec §7.4)

The wishlist has never worked with real data:
- `addToWishlist` posts to `/account/wishlist` with a JSON body, but the backend route is `POST /account/wishlist/{product_id}`. The request gets a 405, and every heart click shows the "Could not update your wishlist" toast.
- `GET /account/wishlist` returns flat rows, which `WishlistItemSchema` rejects (it needs `user_id`, `created_at`, and `product` for the page).

The fix:
- **Backend.** `list_wishlist` keeps the six existing flat fields with the same values and JSON types (nothing may be removed) and adds `user_id`, `created_at` (ISO string) and `product`. The `product` is the list-endpoint shape from `_normalise_product_row`, with primary and secondary image. The query reuses Task 2's constants and aliases the wishlist columns (`w.id AS wishlist_id`, `w.created_at AS wishlisted_at`) because the product columns reuse those names. The pure `_wishlist_item()` computes the flat fields before `_normalise_product_row` pops `primary_thumbnail`.
- **Frontend.** `addToWishlist(productId)` posts to `/account/wishlist/${productId}` with no body.

**Files:**
- Modify: `api/routers/wishlist.py` (imports; new `_wishlist_item`; `list_wishlist`)
- Test: `tests/test_wishlist.py`
- Modify: `frontend/src/api/wishlist.ts`
- Create: `frontend/src/api/wishlist.test.ts`
- Modify: `CLAUDE.md` (Backend patterns: new `wishlist.py` bullet)

**Interfaces:**
- Consumes: `PRODUCT_CARD_COLUMNS`, `PRODUCT_CARD_JOINS`, `_normalise_product_row(row: dict) -> dict` (Task 2, `api/routers/products.py`).
- Produces:
  - `_wishlist_item(row: dict) -> dict` in `api/routers/wishlist.py`.
  - `GET /account/wishlist` items: `{ id, product_id, name, slug, price, primary_thumbnail, user_id, created_at, product }`. The frontend `WishlistItemSchema` reads `id, user_id, product_id, created_at, product` and strips the rest.
  - `addToWishlist(productId: string): Promise<void>` → `POST /account/wishlist/{productId}`.

- [ ] **Step 1: Write the failing tests**

Replace the whole of `tests/test_wishlist.py` with the following. The existing tests are unchanged, except that `test_list_wishlist` now also asserts the new fields. The import block and the two `no_db` tests at the end are new.

```python
import os
import uuid
from datetime import datetime, timezone
from decimal import Decimal

import pytest

from api.routers.wishlist import _wishlist_item
from tests.conftest import register_user, login_user, auth_header

SETUP_PAYLOAD = {
    "email": os.environ.get("ADMIN_EMAIL", "owner@example.com"),
    "password": os.environ.get("ADMIN_PASSWORD", "ownerpassword"),
    "first_name": "Owner",
    "last_name": "User",
}


def _owner_token(client):
    client.post("/setup", json=SETUP_PAYLOAD)
    r = client.post("/auth/login", json={"email": SETUP_PAYLOAD["email"], "password": SETUP_PAYLOAD["password"]})
    return r.json()["access_token"]


def _create_product(client, token, name="Silk Blouse"):
    return client.post("/admin/products", json={
        "name": name, "price": 69.99, "is_active": True,
    }, headers=auth_header(token)).json()


def test_add_to_wishlist(client):
    owner_token = _owner_token(client)
    product = _create_product(client, owner_token)
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    r = client.post(f"/account/wishlist/{product['id']}", headers=auth_header(token))
    assert r.status_code == 201


def test_list_wishlist(client):
    owner_token = _owner_token(client)
    product = _create_product(client, owner_token)
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    client.post(f"/account/wishlist/{product['id']}", headers=auth_header(token))
    user_id = client.get("/account/profile", headers=auth_header(token)).json()["id"]
    r = client.get("/account/wishlist", headers=auth_header(token))
    assert r.status_code == 200
    assert len(r.json()) == 1
    [item] = r.json()
    # The original flat fields are kept…
    assert item["product_id"] == product["id"]
    assert item["name"] == "Silk Blouse"
    assert item["slug"] == "silk-blouse"
    assert item["price"] == 69.99
    assert item["primary_thumbnail"] is None
    # …and the fields the frontend's WishlistItemSchema needs are added.
    assert item["user_id"] == user_id
    assert isinstance(item["created_at"], str) and item["created_at"]
    assert item["product"]["id"] == product["id"]
    assert item["product"]["name"] == "Silk Blouse"
    assert item["product"]["images"] == []


def test_remove_from_wishlist(client):
    owner_token = _owner_token(client)
    product = _create_product(client, owner_token)
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    client.post(f"/account/wishlist/{product['id']}", headers=auth_header(token))
    r = client.delete(f"/account/wishlist/{product['id']}", headers=auth_header(token))
    assert r.status_code == 204
    assert client.get("/account/wishlist", headers=auth_header(token)).json() == []


def test_wishlist_cap_enforced(client, db):
    with db.cursor() as cur:
        cur.execute("UPDATE site_config SET value = '1' WHERE key = 'max_wishlist_items'")
    owner_token = _owner_token(client)
    p1 = _create_product(client, owner_token, name="Product A")
    p2 = _create_product(client, owner_token, name="Product B")
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    client.post(f"/account/wishlist/{p1['id']}", headers=auth_header(token))
    r = client.post(f"/account/wishlist/{p2['id']}", headers=auth_header(token))
    assert r.status_code == 422


def test_duplicate_wishlist_item_rejected(client):
    owner_token = _owner_token(client)
    product = _create_product(client, owner_token)
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    client.post(f"/account/wishlist/{product['id']}", headers=auth_header(token))
    r = client.post(f"/account/wishlist/{product['id']}", headers=auth_header(token))
    assert r.status_code == 409


# ── GET /account/wishlist item shape (B4) ─────────────────────────────────────

WISHLIST_ID = uuid.UUID("00000000-0000-0000-0000-0000000000c1")
USER_ID = uuid.UUID("00000000-0000-0000-0000-0000000000d1")
PRODUCT_ID = uuid.UUID("00000000-0000-0000-0000-0000000000a1")
IMAGE_ID = uuid.UUID("00000000-0000-0000-0000-0000000000b1")
SAVED_AT = datetime(2026, 3, 5, 12, 0, tzinfo=timezone.utc)


def _wishlist_row(**overrides) -> dict:
    """A GET /account/wishlist row as psycopg2 returns it: wishlist columns + product-card columns."""
    row = {
        "wishlist_id": WISHLIST_ID, "user_id": USER_ID, "product_id": PRODUCT_ID, "wishlisted_at": SAVED_AT,
        "id": PRODUCT_ID, "name": "Silk Blouse", "slug": "silk-blouse", "description": "",
        "price": Decimal("69.99"),
        "sizes": ["S"], "colors": [], "models": [], "fits": [], "materials": [], "accessory_styles": [],
        "is_active": True, "is_featured": False,
        "category_id": None, "category_ids": [], "category_name": None,
        "created_at": SAVED_AT, "updated_at": SAVED_AT,
        "primary_image_id": IMAGE_ID, "primary_url": "https://cdn.test/1.webp",
        "primary_thumbnail": "https://cdn.test/1-thumb.webp",
        "secondary_image_id": None, "secondary_url": None, "secondary_thumbnail": None,
        "secondary_sort_order": None,
    }
    row.update(overrides)
    return row


@pytest.mark.no_db
def test_wishlist_item_keeps_the_flat_fields_and_adds_the_product():
    item = _wishlist_item(_wishlist_row())
    assert {key: item[key] for key in item if key != "product"} == {
        "id": str(WISHLIST_ID),
        "product_id": str(PRODUCT_ID),
        "name": "Silk Blouse",
        "slug": "silk-blouse",
        "price": 69.99,
        "primary_thumbnail": "https://cdn.test/1-thumb.webp",
        "user_id": str(USER_ID),
        "created_at": "2026-03-05T12:00:00+00:00",
    }
    product = item["product"]
    assert product["id"] == str(PRODUCT_ID)
    assert product["price"] == 69.99
    assert product["images"] == [{
        "id": str(IMAGE_ID), "product_id": str(PRODUCT_ID),
        "url": "https://cdn.test/1.webp", "thumbnail_url": "https://cdn.test/1-thumb.webp",
        "is_primary": True, "sort_order": 0,
    }]
    assert not {"wishlist_id", "wishlisted_at", "user_id", "product_id"} & product.keys()


@pytest.mark.no_db
def test_wishlist_item_for_a_product_without_images():
    item = _wishlist_item(_wishlist_row(primary_image_id=None, primary_url=None, primary_thumbnail=None))
    assert item["primary_thumbnail"] is None
    assert item["product"]["images"] == []
```

Create `frontend/src/api/wishlist.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { addToWishlist, getWishlist, removeFromWishlist } from './wishlist'

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), delete: vi.fn() }))
vi.mock('./client', () => ({ getApiClient: () => api }))

const PRODUCT_ID = '00000000-0000-0000-0000-0000000000a1'
const USER_ID = '00000000-0000-0000-0000-0000000000d1'

/** A GET /account/wishlist response in the backend's shape (api/routers/wishlist.py, _wishlist_item). */
const RESPONSE = [
  {
    id: '00000000-0000-0000-0000-0000000000c1',
    product_id: PRODUCT_ID,
    name: 'Silk Blouse',
    slug: 'silk-blouse',
    price: 69.99,
    primary_thumbnail: 'https://cdn.test/1-thumb.webp',
    user_id: USER_ID,
    created_at: '2026-03-05T12:00:00+00:00',
    product: {
      id: PRODUCT_ID,
      name: 'Silk Blouse',
      slug: 'silk-blouse',
      description: '',
      price: 69.99,
      sizes: ['S'],
      colors: [],
      models: [],
      fits: [],
      materials: [],
      accessory_styles: [],
      is_active: true,
      is_featured: false,
      category_id: null,
      category_ids: [],
      category_name: null,
      created_at: '2026-03-01T12:00:00+00:00',
      updated_at: '2026-03-01T12:00:00+00:00',
      images: [
        { id: 'i1', product_id: PRODUCT_ID, url: 'https://cdn.test/1.webp', thumbnail_url: 'https://cdn.test/1-thumb.webp', is_primary: true, sort_order: 0 },
        { id: 'i2', product_id: PRODUCT_ID, url: 'https://cdn.test/2.webp', thumbnail_url: 'https://cdn.test/2-thumb.webp', is_primary: false, sort_order: 1 },
      ],
    },
  },
]

beforeEach(() => {
  api.get.mockReset()
  api.post.mockReset()
  api.delete.mockReset()
})

describe('wishlist API', () => {
  it('adds a product with POST /account/wishlist/{id} and no body', async () => {
    api.post.mockResolvedValue({ status: 201, data: { id: 'w1', product_id: PRODUCT_ID } })
    await addToWishlist(PRODUCT_ID)
    expect(api.post).toHaveBeenCalledWith(`/account/wishlist/${PRODUCT_ID}`)
  })

  it('removes a product with DELETE /account/wishlist/{id}', async () => {
    api.delete.mockResolvedValue({ status: 204, data: '' })
    await removeFromWishlist(PRODUCT_ID)
    expect(api.delete).toHaveBeenCalledWith(`/account/wishlist/${PRODUCT_ID}`)
  })

  it('parses the list with each saved product', async () => {
    api.get.mockResolvedValue({ data: RESPONSE })
    const [item] = await getWishlist()
    expect(api.get).toHaveBeenCalledWith('/account/wishlist')
    expect(item.product_id).toBe(PRODUCT_ID)
    expect(item.user_id).toBe(USER_ID)
    expect(item.created_at).toBe('2026-03-05T12:00:00+00:00')
    expect(item.product?.name).toBe('Silk Blouse')
    expect(item.product?.images.map((image) => image.is_primary)).toEqual([true, false])
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pytest tests/test_wishlist.py -v`
Expected: collection error — `ImportError: cannot import name '_wishlist_item' from 'api.routers.wishlist'` (`1 error`).

Run (from `frontend/`): `npx vitest run src/api/wishlist.test.ts`
Expected: FAIL — `1 failed | 2 passed`. The add test fails because `post` was called with `"/account/wishlist", { product_id: … }`.

- [ ] **Step 3: Implement**

Replace the top of `api/routers/wishlist.py` (imports, `router`, and the whole `list_wishlist` function, lines 1–25) with:

```python
import psycopg2.errors
from fastapi import APIRouter, Depends, HTTPException

from api.db import get_db
from api.dependencies import get_current_user, get_config
from api.routers.products import PRODUCT_CARD_COLUMNS, PRODUCT_CARD_JOINS, _normalise_product_row

router = APIRouter(prefix="/account/wishlist", tags=["wishlist"])


def _wishlist_item(row: dict) -> dict:
    """One GET /account/wishlist item.

    Keeps the original flat fields (id, product_id, name, slug, price, primary_thumbnail)
    and adds user_id, created_at and `product` in the GET /products list shape.
    """
    product = dict(row)
    wishlist_id = product.pop("wishlist_id")
    user_id = product.pop("user_id")
    product_id = product.pop("product_id")
    wishlisted_at = product.pop("wishlisted_at")
    item = {
        "id": str(wishlist_id),
        "product_id": str(product_id),
        "name": product["name"],
        "slug": product["slug"],
        "price": float(product["price"]),
        # Read before _normalise_product_row pops it into `images`.
        "primary_thumbnail": product.get("primary_thumbnail"),
        "user_id": str(user_id),
        "created_at": wishlisted_at.isoformat(),
    }
    item["product"] = _normalise_product_row(product)
    return item


@router.get("")
def list_wishlist(conn=Depends(get_db), current_user: dict = Depends(get_current_user)) -> list[dict]:
    with conn.cursor() as cur:
        # Wishlist columns are aliased: the product-card columns reuse id and created_at.
        cur.execute(
            f"""
            SELECT w.id AS wishlist_id, w.user_id, w.product_id, w.created_at AS wishlisted_at,
                   {PRODUCT_CARD_COLUMNS}
            FROM wishlist_items w
            JOIN products p ON p.id = w.product_id
            {PRODUCT_CARD_JOINS}
            WHERE w.user_id = %s
            ORDER BY w.created_at DESC
            """,
            (current_user["id"],),
        )
        return [_wishlist_item(dict(r)) for r in cur.fetchall()]
```

(`add_to_wishlist` and `remove_from_wishlist` below it do not change.)

In `frontend/src/api/wishlist.ts`, replace `addToWishlist` with:

```ts
export async function addToWishlist(productId: string): Promise<void> {
  await getApiClient().post(`/account/wishlist/${productId}`)
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `pytest tests/test_wishlist.py -v`
Expected: `2 passed, 5 skipped`.

Run (from `frontend/`): `npx vitest run src/api/wishlist.test.ts src/contexts/WishlistContext.test.tsx`
Expected: PASS (3 + 8 tests), no stderr output.

- [ ] **Step 5: Run both suites and the build**

Run: `pytest`
Expected: `1 failed, 29 passed, 93 skipped`.

Run (from `frontend/`): `npx vitest run && npm run build`
Expected: `Tests  219 passed (219)`, `Test Files  45 passed (45)`; build succeeds.

- [ ] **Step 6: Update `CLAUDE.md`**

In the Backend patterns section, insert this bullet directly after the `account.py` bullet:

```
- `wishlist.py`: `POST` / `DELETE /account/wishlist/{product_id}`. `GET /account/wishlist` returns, per item, the original flat fields (`id`, `product_id`, `name`, `slug`, `price`, `primary_thumbnail`) plus `user_id`, `created_at` and `product` (the `GET /products` item shape). `_wishlist_item()` builds each item. The frontend `WishlistItemSchema` reads `id`, `user_id`, `product_id`, `created_at` and `product`; `addToWishlist` posts to `/account/wishlist/{id}` with no body.
```

- [ ] **Step 7 (controller): Check the new query compiles against production**

Read-only; the nil UUID matches no user, so it prints a count only:

```bash
cd /Users/don/Desktop/Software/alienz
python3 - <<'EOF'
import psycopg2
from api.config import settings
from api.routers.products import PRODUCT_CARD_COLUMNS, PRODUCT_CARD_JOINS

QUERY = f"""
SELECT w.id AS wishlist_id, w.user_id, w.product_id, w.created_at AS wishlisted_at,
       {PRODUCT_CARD_COLUMNS}
FROM wishlist_items w
JOIN products p ON p.id = w.product_id
{PRODUCT_CARD_JOINS}
WHERE w.user_id = %s
ORDER BY w.created_at DESC
"""

conn = psycopg2.connect(dsn=settings.database_url)
conn.set_session(readonly=True)
try:
    with conn.cursor() as cur:
        cur.execute(QUERY, ("00000000-0000-0000-0000-000000000000",))
        print({"rows": len(cur.fetchall())})
finally:
    conn.close()
EOF
```

Expected: `{'rows': 0}` (no SQL error). The signed-in `GET /account/wishlist` check is in C4.

- [ ] **Step 8: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add api/routers/wishlist.py tests/test_wishlist.py frontend/src/api/wishlist.ts frontend/src/api/wishlist.test.ts CLAUDE.md
git commit -F- <<'EOF'
fix: wishlist add path and list shape match between frontend and backend

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 4: Auth shell — `useFeaturedImage`, `AuthMessage`, `AuthLayout` (spec §4.1)

The brand panel becomes an Espresso Night `data-mode="dark"` surface, with no hard-coded colours (today's CSS has gradients, `rgba()` and `#fff`; all go):
- The first featured product's primary image `url`, as a decorative `<img alt="">`, sits under an overlay built from a token: `color-mix(in srgb, var(--brand-night) 85%, transparent)`. The 85% keeps Gold on Night text at 5.47:1 even over a white image; see Verified facts. Without an image the panel is the plain night surface.
- The panel shows the inverted logo linking to `/`, the Cormorant headline, the page's subtitle and the footer.
- Below md the panel collapses to a slim night bar with the logo only. The separate `mobileWordmark` text link goes.
- The headline becomes a `<p>`, not today's `<h2>`, so the page's `<h1>` is its first heading.

The image comes from a new hook, `useFeaturedImage()`. A failed request leaves it `undefined`, because the image is decorative and the panel is complete without it, and the hook makes no state update after unmount.

The new `AuthMessage` (a centred h1, description and actions) is used by Tasks 5–6. The shared form typography stays in `AuthLayout.module.css`.

Every auth page test mocks the hook (`vi.mock('../../hooks/useFeaturedImage', …)`) rather than the products API.

**Files:**
- Create: `frontend/src/hooks/useFeaturedImage.ts`
- Test: `frontend/src/hooks/useFeaturedImage.test.ts`
- Create: `frontend/src/pages/auth/AuthMessage.tsx`, `frontend/src/pages/auth/AuthMessage.module.css`
- Test: `frontend/src/pages/auth/AuthMessage.test.tsx`
- Rewrite: `frontend/src/pages/auth/AuthLayout.tsx`, `frontend/src/pages/auth/AuthLayout.module.css`
- Test: `frontend/src/pages/auth/AuthLayout.test.tsx` (new)
- Modify: `frontend/src/pages/auth/LoginPage.test.tsx`, `RegisterPage.test.tsx`, `ConfirmEmailPage.test.tsx` (hook mock only)
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes: `getProducts(filters): Promise<PaginatedResponse<Product>>` (`api/products`); `primaryImage(images: readonly ProductImage[]): ProductImage | undefined` (`components/brand/productImages`); `makeProduct`, `makeImage` (`test-fixtures`); `settle()` (`test-utils`).
- Produces:
  - `export function useFeaturedImage(): string | undefined` (`hooks/useFeaturedImage`).
  - `export function AuthMessage(props: { readonly title: string; readonly description?: ReactNode; readonly children?: ReactNode }): JSX.Element` renders the title as the page's `h1`, then the description, then the children (actions) in a centred column.
  - `export function AuthLayout(props: { readonly children: ReactNode; readonly brandSubtitle?: string }): JSX.Element` (props unchanged).
  - `AuthLayout.module.css` keeps the classes `heading`, `subheading`, `inlineLink`, `error`, `foot` for the pages.

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/hooks/useFeaturedImage.test.ts`:

```ts
import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PaginatedResponse, Product } from '../types'
import { makeImage, makeProduct } from '../test-fixtures'
import { settle } from '../test-utils'
import { useFeaturedImage } from './useFeaturedImage'

const mockGetProducts = vi.hoisted(() => vi.fn())
vi.mock('../api/products', () => ({ getProducts: mockGetProducts }))

function page(items: Product[]): PaginatedResponse<Product> {
  return { items, total: items.length, page: 1, page_size: 1 }
}

beforeEach(() => {
  mockGetProducts.mockReset()
})

describe('useFeaturedImage', () => {
  it("returns the first featured product's primary image URL", async () => {
    mockGetProducts.mockResolvedValue(page([
      makeProduct({
        images: [
          makeImage({ id: 'i2', url: 'https://cdn.test/other.webp', sort_order: 0 }),
          makeImage({ id: 'i1', url: 'https://cdn.test/primary.webp', is_primary: true, sort_order: 1 }),
        ],
      }),
    ]))
    const { result } = renderHook(() => useFeaturedImage())
    await waitFor(() => expect(result.current).toBe('https://cdn.test/primary.webp'))
    expect(mockGetProducts).toHaveBeenCalledWith({ featured: true, page_size: 1 })
  })

  it('returns undefined when there is no featured product', async () => {
    mockGetProducts.mockResolvedValue(page([]))
    const { result } = renderHook(() => useFeaturedImage())
    await settle()
    expect(result.current).toBeUndefined()
  })

  it('returns undefined when the request fails', async () => {
    mockGetProducts.mockRejectedValue(new Error('offline'))
    const { result } = renderHook(() => useFeaturedImage())
    await settle()
    expect(result.current).toBeUndefined()
  })
})
```

Create `frontend/src/pages/auth/AuthMessage.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuthMessage } from './AuthMessage'

describe('AuthMessage', () => {
  it('shows the title as the page heading, then the description and the actions', () => {
    render(
      <AuthMessage title="Email confirmed" description="Your account is now active.">
        <button type="button">Sign in</button>
      </AuthMessage>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Email confirmed' })).toBeInTheDocument()
    expect(screen.getByText('Your account is now active.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('renders only the title when there is nothing else', () => {
    const { container } = render(<AuthMessage title="Confirming your email…" />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Confirming your email…')
    expect(container.querySelectorAll('p')).toHaveLength(0)
  })
})
```

Create `frontend/src/pages/auth/AuthLayout.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthLayout } from './AuthLayout'

const featured = vi.hoisted(() => ({ url: undefined as string | undefined }))
vi.mock('../../hooks/useFeaturedImage', () => ({ useFeaturedImage: () => featured.url }))

const DEFAULT_SUBTITLE = 'Sign in to access your account, orders and wishlist.'

function renderLayout(brandSubtitle?: string) {
  return render(
    <MemoryRouter>
      <AuthLayout brandSubtitle={brandSubtitle}>
        <h1>Sign In</h1>
      </AuthLayout>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  featured.url = undefined
})

describe('AuthLayout', () => {
  it('shows the logo linking home, the headline, the default subtitle and the year', () => {
    renderLayout()
    const logo = screen.getByRole('img', { name: 'The Alienz' })
    expect(logo).toHaveAttribute('src', '/logo.png')
    expect(screen.getByRole('link', { name: 'The Alienz' })).toHaveAttribute('href', '/')
    expect(screen.getByText(/^Curated luxury/)).toHaveTextContent(/^Curated luxury\s*for the discerning few\.$/)
    expect(screen.getByText(DEFAULT_SUBTITLE)).toBeInTheDocument()
    expect(screen.getByText(`© ${new Date().getFullYear()} The Alienz`)).toBeInTheDocument()
  })

  it("uses the page's subtitle when given", () => {
    renderLayout('Create an account to save your favourites and track enquiries.')
    expect(screen.getByText('Create an account to save your favourites and track enquiries.')).toBeInTheDocument()
    expect(screen.queryByText(DEFAULT_SUBTITLE)).not.toBeInTheDocument()
  })

  it('shows the featured image as decoration only when there is one', () => {
    const { container, unmount } = renderLayout()
    expect(container.querySelectorAll('img')).toHaveLength(1)
    unmount()

    featured.url = 'https://cdn.test/featured.webp'
    const view = renderLayout()
    const image = view.container.querySelector('img[src="https://cdn.test/featured.webp"]')
    expect(image).toHaveAttribute('alt', '')
  })

  it('links back to the store and renders the page content', () => {
    renderLayout()
    expect(screen.getByRole('link', { name: 'Back to store' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('heading', { level: 1, name: 'Sign In' })).toBeInTheDocument()
  })
})
```

In `frontend/src/pages/auth/LoginPage.test.tsx` and `frontend/src/pages/auth/RegisterPage.test.tsx`, add this line directly after the existing `vi.mock('../../hooks/useAuth', …)` call. In `frontend/src/pages/auth/ConfirmEmailPage.test.tsx`, add it directly after the existing `vi.mock('../../api/auth', …)` call:

```ts
vi.mock('../../hooks/useFeaturedImage', () => ({ useFeaturedImage: () => undefined }))
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/hooks/useFeaturedImage.test.ts src/pages/auth/AuthMessage.test.tsx src/pages/auth/AuthLayout.test.tsx`
Expected: FAIL — 3 failed test files.
- `useFeaturedImage.test.ts` fails with `Failed to resolve import "./useFeaturedImage"`.
- `AuthMessage.test.tsx` fails with `Failed to resolve import "./AuthMessage"`.
- `AuthLayout.test.tsx` fails, either because its hook mock cannot be resolved yet or with `Unable to find an accessible element with the role "img" and name "The Alienz"`.

The three page tests only gained the hook mock, so they are not part of this red check. Step 6 runs them.

- [ ] **Step 3: Implement the hook**

Create `frontend/src/hooks/useFeaturedImage.ts`:

```ts
import { useEffect, useState } from 'react'
import { getProducts } from '../api/products'
import { primaryImage } from '../components/brand/productImages'

/**
 * The first featured product's primary image URL, for the auth brand panel.
 * Undefined until it loads, and when there is no featured product or image.
 */
export function useFeaturedImage(): string | undefined {
  const [url, setUrl] = useState<string | undefined>(undefined)

  useEffect(() => {
    let active = true
    getProducts({ featured: true, page_size: 1 })
      .then((page) => {
        const first = page.items[0]
        const image = first ? primaryImage(first.images) : undefined
        if (active && image) setUrl(image.url)
      })
      .catch(() => {
        // The image is decorative and the brand panel is complete without it,
        // so a failed request leaves it out.
      })
    return () => {
      active = false
    }
  }, [])

  return url
}
```

- [ ] **Step 4: Implement `AuthMessage`**

Create `frontend/src/pages/auth/AuthMessage.tsx`:

```tsx
import type { ReactNode } from 'react'
import layout from './AuthLayout.module.css'
import styles from './AuthMessage.module.css'

interface Props {
  /** The page's h1. */
  readonly title: string
  readonly description?: ReactNode
  /** Actions: links, buttons or a small form. */
  readonly children?: ReactNode
}

/** Centred status message for the auth pages (check your email, confirmed, expired…). */
export function AuthMessage({ title, description, children }: Props) {
  return (
    <div className={styles.message}>
      <div>
        <h1 className={layout.heading}>{title}</h1>
        {description && <p className={layout.subheading}>{description}</p>}
      </div>
      {children && <div className={styles.actions}>{children}</div>}
    </div>
  )
}
```

Create `frontend/src/pages/auth/AuthMessage.module.css`:

```css
/* Centred auth status message. Heading and text styles come from AuthLayout.module.css. */
.message {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-6);
  text-align: center;
}

.actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-4);
  width: 100%;
}

/* A form among the actions (the resend form) keeps full-width, left-aligned fields. */
.actions > form {
  align-self: stretch;
  text-align: left;
}
```

- [ ] **Step 5: Rewrite `AuthLayout`**

Replace the whole of `frontend/src/pages/auth/AuthLayout.tsx` with:

```tsx
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Box, Grid, Stack } from '@shehandon/vcs-ui'
import { useFeaturedImage } from '../../hooks/useFeaturedImage'
import styles from './AuthLayout.module.css'

const DEFAULT_SUBTITLE = 'Sign in to access your account, orders and wishlist.'

interface Props {
  readonly children: ReactNode
  /** Sub-line shown under the brand headline (defaults to the sign-in copy). */
  readonly brandSubtitle?: string
}

/**
 * Shared shell for the auth pages (spec §4.1): an Espresso Night brand panel (the first
 * featured product's image under a night overlay, the inverted logo, the headline) beside
 * an ivory form panel. Below md the brand panel is a slim bar with only the logo.
 */
export function AuthLayout({ children, brandSubtitle = DEFAULT_SUBTITLE }: Props) {
  const imageUrl = useFeaturedImage()

  return (
    <Grid columns={{ base: 1, md: 2 }} gap="0" className={styles.split}>
      <Box className={styles.brand} data-mode="dark">
        {imageUrl && (
          <>
            <img src={imageUrl} alt="" className={styles.image} />
            <span className={styles.overlay} aria-hidden="true" />
          </>
        )}
        <div className={styles.brandInner}>
          <Link to="/" className={styles.logoLink}>
            <img src="/logo.png" alt="The Alienz" className={styles.logo} />
          </Link>
          <div className={styles.brandCopy}>
            <p className={styles.brandHeadline}>
              Curated luxury
              <br />
              for the discerning few.
            </p>
            <p className={styles.brandSub}>{brandSubtitle}</p>
          </div>
          <span className={styles.brandFoot}>© {new Date().getFullYear()} The Alienz</span>
        </div>
      </Box>

      <Box className={styles.formPanel}>
        <Stack direction="column" gap="6" className={styles.formInner}>
          <Link to="/" className={styles.backToStore}>
            <ArrowLeft size={14} strokeWidth={1.5} aria-hidden="true" />
            Back to store
          </Link>
          {children}
        </Stack>
      </Box>
    </Grid>
  )
}
```

Replace the whole of `frontend/src/pages/auth/AuthLayout.module.css` with:

```css
/* Auth shell + shared form typography. Tokens only. The brand panel is a
   data-mode="dark" surface, so --text and --text-muted resolve to Cream and
   Gold on Night there (theme.css). */

.split {
  min-height: 100dvh;
  grid-template-rows: auto 1fr;
}

/* ── Brand panel: a slim night bar with only the logo below md ── */
.brand {
  position: relative;
  overflow: hidden;
  background: var(--brand-night);
  color: var(--text);
}

.image,
.overlay,
.brandCopy,
.brandFoot {
  display: none;
}

.brandInner {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--sp-8);
  min-height: 100%;
  padding: var(--sp-4) var(--sp-6);
}

.logoLink {
  align-self: flex-start;
}

.logoLink:focus-visible {
  outline: 1px solid var(--text);
  outline-offset: 4px;
}

/* The source logo is black; invert it to read on the night surface. */
.logo {
  display: block;
  height: 1.25rem;
  width: auto;
  filter: invert(1);
}

.brandHeadline {
  font-family: var(--font-display);
  font-size: clamp(2rem, 3.5vw, 3rem);
  font-weight: 400;
  line-height: 1.15;
  letter-spacing: 0.01em;
  color: var(--text);
}

.brandSub {
  margin-top: var(--sp-4);
  max-width: 34ch;
  font-size: 0.9375rem;
  font-weight: 300;
  line-height: 1.7;
  letter-spacing: 0.02em;
  color: var(--text);
}

/* Gold on Night: 5.47:1 even over a white image under the 85% overlay. */
.brandFoot {
  font-size: 0.6875rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--text-muted);
}

/* ── Form panel ── */
.formPanel {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: var(--sp-8) var(--sp-6) var(--sp-12);
  background: var(--bg);
}

.formInner {
  width: 100%;
  max-width: 24rem;
}

/* Back-to-store link (no site header on auth pages). */
.backToStore {
  display: inline-flex;
  align-self: flex-start;
  align-items: center;
  gap: var(--sp-2);
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-muted);
  text-decoration: none;
  white-space: nowrap;
  transition: color var(--dur) var(--ease);
}

.backToStore:hover {
  color: var(--text);
}

.backToStore:focus-visible {
  outline: 1px solid var(--text);
  outline-offset: 2px;
}

/* ── Shared form typography ── */
.heading {
  font-family: var(--font-display);
  font-size: 2rem;
  font-weight: 400;
  letter-spacing: 0.02em;
}

.subheading {
  margin-top: var(--sp-2);
  font-size: 0.875rem;
  font-weight: 300;
  letter-spacing: 0.02em;
  color: var(--text-muted);
}

.inlineLink {
  font-size: 0.8125rem;
  letter-spacing: 0.02em;
  color: var(--brand-bronze);
  text-decoration: underline;
  text-underline-offset: 0.2em;
  white-space: nowrap;
}

.error {
  font-size: 0.75rem;
  letter-spacing: 0.03em;
  color: var(--danger);
}

.foot {
  font-size: 0.8125rem;
  letter-spacing: 0.02em;
  color: var(--text-muted);
}

@media (min-width: 768px) {
  .split {
    grid-template-rows: 1fr;
  }

  .image {
    display: block;
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* 85%: Gold on Night small text keeps 5.47:1 over the brightest image. */
  .overlay {
    display: block;
    position: absolute;
    inset: 0;
    background: color-mix(in srgb, var(--brand-night) 85%, transparent);
  }

  .brandInner {
    padding: clamp(2rem, 5vw, 4rem);
  }

  .logo {
    height: 1.5rem;
  }

  .brandCopy,
  .brandFoot {
    display: block;
  }

  .formPanel {
    align-items: center;
    padding: clamp(2rem, 5vw, 4rem);
  }
}
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npx vitest run src/hooks/useFeaturedImage.test.ts src/pages/auth`
Expected: PASS — 19 tests in 6 files (3 + 2 + 4 + 2 + 3 + 5), no stderr output beyond the React Router notices.

- [ ] **Step 7: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  228 passed (228)`, `Test Files  48 passed (48)`; build succeeds.

- [ ] **Step 8: Update `CLAUDE.md`**

In the Repository Structure block, replace:

```
│       ├── hooks/       # useAuth, useDragSort, useNavbarCategories, useDrawerFocus, useMediaQuery
```

with:

```
│       ├── hooks/       # useAuth, useDragSort, useNavbarCategories, useDrawerFocus, useMediaQuery, useFeaturedImage
```

In Frontend patterns, insert this bullet directly before the line that starts with `- Body font is **Urbanist**`:

```
- Auth pages share `pages/auth/AuthLayout`. On the left is a `data-mode="dark"` Espresso Night brand panel: the first featured product's primary image (from `hooks/useFeaturedImage`) under an 85% night overlay, the inverted logo linking home, the headline and a per-page `brandSubtitle`. On the right is the ivory form panel (max-width 24rem, "Back to store" link). Below md the brand panel is a slim bar with only the logo. Status screens use `pages/auth/AuthMessage` (a centred h1, description and actions). Tests of auth pages mock `hooks/useFeaturedImage`.
```

In the brand-name bullet, replace `shown in \`SiteHeader\` and \`SiteFooter\`;` with `shown in \`SiteHeader\`, \`SiteFooter\` and the auth brand panel;`.

- [ ] **Step 9: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/hooks/useFeaturedImage.ts frontend/src/hooks/useFeaturedImage.test.ts \
  frontend/src/pages/auth/AuthMessage.tsx frontend/src/pages/auth/AuthMessage.module.css \
  frontend/src/pages/auth/AuthMessage.test.tsx frontend/src/pages/auth/AuthLayout.tsx \
  frontend/src/pages/auth/AuthLayout.module.css frontend/src/pages/auth/AuthLayout.test.tsx \
  frontend/src/pages/auth/LoginPage.test.tsx frontend/src/pages/auth/RegisterPage.test.tsx \
  frontend/src/pages/auth/ConfirmEmailPage.test.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: Atelier auth shell with the featured image, inverted logo and AuthMessage

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 5: Login (return after sign-in) and Register

**Login (M4).** `RequireAuth` and `WishlistButton` send guests to `/auth/login` with `state: { from: location }`, but `LoginPage` always goes to `/account`. A new `returnPathFrom(state)` validates the state with Zod and returns `pathname + search + hash`, but only for a same-site path outside `/auth`: it must start with `/` and not with `//` or `/\`, which browsers treat as another host. Anything else returns `/account`. The page navigates there with `{ replace: true }`.

The "Remember me" checkbox is removed. Its state is never read, and the refresh cookie always has the same `max_age`, so it promised something it did not do. This is an owner-visible change (Behaviour inventory).

Login copy is unchanged.

**Register.** Restyle only: the fields, validation, errors and copy are unchanged. The "Check your email" state uses `AuthMessage`.

**Files:**
- Create: `frontend/src/utils/returnPath.ts`
- Test: `frontend/src/utils/returnPath.test.ts`
- Rewrite: `frontend/src/pages/auth/LoginPage.tsx`
- Modify: `frontend/src/pages/auth/LoginPage.test.tsx`
- Modify: `frontend/src/pages/auth/RegisterPage.tsx`, `frontend/src/pages/auth/RegisterPage.test.tsx`
- Modify: `frontend/src/pages/auth/AuthLayout.module.css` (add `.forgot`)
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes: `AuthLayout`, `AuthMessage`, `AuthLayout.module.css` classes (Task 4); `useAuth().login(email, password): Promise<void>`, `useAuth().register(email, password, firstName, lastName, phone)`.
- Produces: `export function returnPathFrom(state: unknown): string` (`utils/returnPath`).

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/utils/returnPath.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { returnPathFrom } from './returnPath'

function from(pathname: string, search = '', hash = '') {
  return { from: { pathname, search, hash } }
}

describe('returnPathFrom', () => {
  it('returns the path with its query and hash', () => {
    expect(returnPathFrom(from('/shop', '?category=dresses', '#top'))).toBe('/shop?category=dresses#top')
    expect(returnPathFrom({ from: { pathname: '/shop/blue-dress' } })).toBe('/shop/blue-dress')
  })

  it('falls back to /account without state', () => {
    expect(returnPathFrom(undefined)).toBe('/account')
    expect(returnPathFrom(null)).toBe('/account')
  })

  it('falls back to /account for a state that is not an object', () => {
    expect(returnPathFrom('/shop')).toBe('/account')
  })

  it('falls back to /account when the pathname is missing', () => {
    expect(returnPathFrom({ from: { search: '?page=2' } })).toBe('/account')
  })

  it('never returns to another site', () => {
    expect(returnPathFrom(from('//evil.example'))).toBe('/account')
    expect(returnPathFrom(from('/\\evil.example'))).toBe('/account')
    expect(returnPathFrom(from('https://evil.example/'))).toBe('/account')
  })

  it('never returns to a page under /auth', () => {
    expect(returnPathFrom(from('/auth/login'))).toBe('/account')
  })

  it('never returns to /auth itself', () => {
    expect(returnPathFrom(from('/auth'))).toBe('/account')
  })
})
```

Replace the whole of `frontend/src/pages/auth/LoginPage.test.tsx` with the following. The first two tests are unchanged; `signIn` and the last two tests are new.

```tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, it, expect, vi } from 'vitest'
import { LoginPage } from './LoginPage'

const mockLogin = vi.hoisted(() => vi.fn())
vi.mock('../../hooks/useAuth', () => ({
  useAuth: vi.fn().mockReturnValue({ login: mockLogin, user: null }),
}))
vi.mock('../../hooks/useFeaturedImage', () => ({ useFeaturedImage: () => undefined }))

async function signIn() {
  await userEvent.type(screen.getByLabelText(/email/i), 'a@b.com')
  await userEvent.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'secret')
  await userEvent.click(screen.getByRole('button', { name: /sign in/i }))
}

describe('LoginPage', () => {

it('calls login with email and password', async () => {
  mockLogin.mockResolvedValue(undefined)
  render(
    <MemoryRouter>
      <Routes>
        <Route path="*" element={<LoginPage />} />
      </Routes>
    </MemoryRouter>
  )
  await userEvent.type(screen.getByLabelText(/email/i), 'a@b.com')
  await userEvent.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'secret')
  await userEvent.click(screen.getByRole('button', { name: /sign in/i }))
  expect(mockLogin).toHaveBeenCalledWith('a@b.com', 'secret')
})

it('shows error message when login fails', async () => {
  mockLogin.mockRejectedValueOnce(new Error('Invalid credentials'))
  render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>
  )
  fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'a@b.com' } })
  fireEvent.change(screen.getByLabelText(/password/i, { selector: 'input' }), { target: { value: 'wrong' } })
  fireEvent.click(screen.getByRole('button', { name: /sign in/i }))
  await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())
})

it('returns to the page the guest came from', async () => {
  mockLogin.mockResolvedValue(undefined)
  render(
    <MemoryRouter
      initialEntries={[{ pathname: '/auth/login', state: { from: { pathname: '/shop/blue-dress', search: '', hash: '' } } }]}
    >
      <Routes>
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/shop/blue-dress" element={<p>Blue Dress page</p>} />
      </Routes>
    </MemoryRouter>,
  )
  await signIn()
  expect(await screen.findByText('Blue Dress page')).toBeInTheDocument()
})

it('goes to the account page when there is nowhere to return to', async () => {
  mockLogin.mockResolvedValue(undefined)
  render(
    <MemoryRouter initialEntries={['/auth/login']}>
      <Routes>
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/account" element={<p>Account page</p>} />
      </Routes>
    </MemoryRouter>,
  )
  // "Remember me" is gone: it never did anything.
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  await signIn()
  expect(await screen.findByText('Account page')).toBeInTheDocument()
})

})
```

In `frontend/src/pages/auth/RegisterPage.test.tsx`, in the first test (`shows check-email message after successful registration`), add after its last `expect(…)` line:

```tsx
    expect(screen.getByRole('link', { name: 'Resend confirmation' })).toHaveAttribute(
      'href',
      '/auth/confirm-email?resend=1&email=alice%40example.com',
    )
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/utils/returnPath.test.ts src/pages/auth/LoginPage.test.tsx`
Expected: FAIL. `returnPath.test.ts` fails with `Failed to resolve import "./returnPath"`. In `LoginPage.test.tsx`, `returns to the page the guest came from` fails with `Unable to find an element with the text: Blue Dress page`, and `goes to the account page…` fails because a checkbox is present.

- [ ] **Step 3: Implement `returnPathFrom`**

Create `frontend/src/utils/returnPath.ts`:

```ts
import { z } from 'zod'

/** Where to go after signing in when there is nowhere to return to. */
const DEFAULT_RETURN_PATH = '/account'

/** The router state RequireAuth and WishlistButton pass to /auth/login: `{ from: location }`. */
const ReturnStateSchema = z.object({
  from: z.object({
    pathname: z.string(),
    search: z.string().default(''),
    hash: z.string().default(''),
  }),
})

/**
 * The in-app path to return to after signing in, read from the login page's router
 * state. Anything that is not a same-site path ("//host" and "/\host" are other
 * sites), or that points back into /auth, falls back to /account.
 */
export function returnPathFrom(state: unknown): string {
  const parsed = ReturnStateSchema.safeParse(state)
  if (!parsed.success) return DEFAULT_RETURN_PATH
  const { pathname, search, hash } = parsed.data.from
  const isSameSite = pathname.startsWith('/') && !pathname.startsWith('//') && !pathname.startsWith('/\\')
  const isAuthPage = pathname === '/auth' || pathname.startsWith('/auth/')
  if (!isSameSite || isAuthPage) return DEFAULT_RETURN_PATH
  return `${pathname}${search}${hash}`
}
```

- [ ] **Step 4: Rewrite `LoginPage`**

Replace the whole of `frontend/src/pages/auth/LoginPage.tsx` with:

```tsx
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Stack } from '@shehandon/vcs-ui'
import { useAuth } from '../../hooks/useAuth'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { returnPathFrom } from '../../utils/returnPath'
import { AuthLayout } from './AuthLayout'
import styles from './AuthLayout.module.css'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await login(email, password)
      // Back to where the guest was sent from (RequireAuth, the wishlist heart), else the account page.
      navigate(returnPathFrom(location.state), { replace: true })
    } catch {
      setError('Invalid email or password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <Stack as="form" direction="column" gap="5" onSubmit={(e) => void handleSubmit(e)}>
        <div>
          <h1 className={styles.heading}>Sign In</h1>
          <p className={styles.subheading}>Welcome back — please enter your details.</p>
        </div>

        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />

        <Input
          label="Password"
          type="password"
          revealable
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        <Link to="/auth/forgot-password" className={`${styles.inlineLink} ${styles.forgot}`}>
          Forgot password?
        </Link>

        {error && <p className={styles.error} role="alert">{error}</p>}

        <Button type="submit" loading={loading}>Sign In</Button>

        <p className={styles.foot}>
          Don&apos;t have an account? <Link to="/auth/register" className={styles.inlineLink}>Create one</Link>
        </p>
      </Stack>
    </AuthLayout>
  )
}
```

In `frontend/src/pages/auth/AuthLayout.module.css`, insert after the `.inlineLink` rule:

```css
/* Login's "Forgot password?" sits at the end of the row under the password. */
.forgot {
  align-self: flex-end;
}
```

- [ ] **Step 5: Move Register's "Check your email" state to `AuthMessage`**

In `frontend/src/pages/auth/RegisterPage.tsx`:

1. Add `import { AuthMessage } from './AuthMessage'` after `import { AuthLayout } from './AuthLayout'`.
2. Add after the imports:

```tsx
const BRAND_SUBTITLE = 'Create an account to save your favourites and track enquiries.'
```

3. Replace the whole `if (submitted) { … }` block with:

```tsx
  if (submitted) {
    return (
      <AuthLayout brandSubtitle={BRAND_SUBTITLE}>
        <AuthMessage
          title="Check your email"
          description={
            <>
              We&apos;ve sent a confirmation link to <strong>{email}</strong>. Click it to activate your account.
            </>
          }
        >
          <p className={styles.foot}>
            Didn&apos;t receive it?{' '}
            <Link to={`/auth/confirm-email?resend=1&email=${encodeURIComponent(email)}`} className={styles.inlineLink}>
              Resend confirmation
            </Link>
          </p>
        </AuthMessage>
      </AuthLayout>
    )
  }
```

4. In the form's `return`, replace `<AuthLayout brandSubtitle="Create an account to save your favourites and track enquiries.">` with `<AuthLayout brandSubtitle={BRAND_SUBTITLE}>`.

The form itself (fields, live `Passwords do not match.`, error handling, copy) does not change.

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npx vitest run src/utils/returnPath.test.ts src/pages/auth`
Expected: PASS — 25 tests in 6 files (returnPath 7, AuthLayout 4, AuthMessage 2, ConfirmEmail 5, Login 4, Register 3), no stderr output beyond the React Router notices.

- [ ] **Step 7: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  237 passed (237)`, `Test Files  49 passed (49)`; build succeeds.

- [ ] **Step 8: Update `CLAUDE.md`**

In the Repository Structure block, replace:

```
│       └── utils/       # compressImage.ts, isPlainLeftClick.ts
```

with:

```
│       └── utils/       # compressImage.ts, isPlainLeftClick.ts, returnPath.ts
```

In the Auth flow section, add this bullet after the one that starts with `` - `secure` on the refresh cookie``:

```
- After signing in, `LoginPage` goes to `returnPathFrom(location.state)` (`utils/returnPath.ts`). That is the `state.from` location which `RequireAuth` and `WishlistButton` pass to `/auth/login`, when it is a same-site path outside `/auth`; otherwise `/account`. There is no "Remember me" option: the refresh cookie always has the same lifetime.
```

- [ ] **Step 9: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/utils/returnPath.ts frontend/src/utils/returnPath.test.ts \
  frontend/src/pages/auth/LoginPage.tsx frontend/src/pages/auth/LoginPage.test.tsx \
  frontend/src/pages/auth/RegisterPage.tsx frontend/src/pages/auth/RegisterPage.test.tsx \
  frontend/src/pages/auth/AuthLayout.module.css CLAUDE.md
git commit -F- <<'EOF'
feat: return to the previous page after sign-in; drop the no-op Remember me

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 6: Forgot password and Confirm email

**Forgot password.** An `AuthMessage` with h1 `Password Reset` and the description `Please contact the store to reset your password.`. Its actions are a secondary `ButtonLink` `Contact the store` → `/contact`, and the foot `Remembered it? Back to sign in` → `/auth/login`. The existing TODO comment stays, because the backend has no reset flow.

**Confirm email.** Every state renders through `AuthMessage`:
- loading: `Confirming your email…` inside `role="status"`.
- success: `Email confirmed`, `Your account is now active.`, `ButtonLink` `Sign in` → `/auth/login`.
- expired: `Link has expired` + the resend form (existing copy).
- invalid: `Invalid link` + `Go to sign in`.

**Bug fix.** With no `token` but `resend=1` (Register's "Resend confirmation" link), the page shows a new resend state: h1 `Resend confirmation`, description `Enter your email and we'll send you a new confirmation link.`, and the same resend form with Email pre-filled from `?email=`. It never calls `confirmEmail`; today it shows "Invalid link". No token and no `resend=1` still shows invalid.

The initial state is derived from the URL, so the effect runs only when there is a token. The existing five tests keep their selectors: the DOM change does not force a selector change.

**Files:**
- Modify: `frontend/src/pages/auth/ForgotPasswordPage.tsx`
- Test: `frontend/src/pages/auth/ForgotPasswordPage.test.tsx` (new)
- Rewrite: `frontend/src/pages/auth/ConfirmEmailPage.tsx`
- Modify: `frontend/src/pages/auth/ConfirmEmailPage.test.tsx`
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes: `AuthLayout`, `AuthMessage`, `AuthLayout.module.css` (Task 4); `ButtonLink({ to, children, variant? })` (`components/brand/ButtonLink`); `confirmEmail(token)`, `resendConfirmation(email)` (`api/auth`).
- Produces: nothing new for later tasks.

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/pages/auth/ForgotPasswordPage.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ForgotPasswordPage } from './ForgotPasswordPage'

vi.mock('../../hooks/useFeaturedImage', () => ({ useFeaturedImage: () => undefined }))

function renderPage() {
  return render(
    <MemoryRouter>
      <ForgotPasswordPage />
    </MemoryRouter>,
  )
}

describe('ForgotPasswordPage', () => {
  it('asks the customer to contact the store', () => {
    renderPage()
    expect(screen.getByRole('heading', { level: 1, name: 'Password Reset' })).toBeInTheDocument()
    expect(screen.getByText('Please contact the store to reset your password.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Contact the store' })).toHaveAttribute('href', '/contact')
  })

  it('links back to sign in', () => {
    renderPage()
    expect(screen.getByRole('link', { name: 'Back to sign in' })).toHaveAttribute('href', '/auth/login')
  })
})
```

In `frontend/src/pages/auth/ConfirmEmailPage.test.tsx`:

1. Replace the `renderWithToken` function with:

```tsx
function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/auth/confirm-email" element={<ConfirmEmailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

function renderWithToken(token: string) {
  return renderAt(`/auth/confirm-email?token=${token}`)
}
```

2. In `shows success message on valid token`, add this line directly after `renderWithToken('validtoken123')`:

```tsx
    expect(screen.getByRole('status')).toHaveTextContent('Confirming your email…')
```

3. Add these three tests at the end of the `describe` block:

```tsx
  it("shows the resend form for Register's link without confirming anything", () => {
    renderAt('/auth/confirm-email?resend=1&email=ada%40example.com')
    expect(screen.getByRole('heading', { level: 1, name: 'Resend confirmation' })).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toHaveValue('ada@example.com')
    expect(mockConfirmEmail).not.toHaveBeenCalled()
  })

  it('sends a new link from the resend form', async () => {
    mockResendConfirmation.mockResolvedValue({ detail: 'If that account exists...' })
    renderAt('/auth/confirm-email?resend=1&email=ada%40example.com')
    fireEvent.click(screen.getByRole('button', { name: 'Resend' }))
    expect(await screen.findByText('New link sent — check your inbox.')).toBeInTheDocument()
    expect(mockResendConfirmation).toHaveBeenCalledWith('ada@example.com')
  })

  it('shows the invalid link message without a token', () => {
    renderAt('/auth/confirm-email')
    expect(screen.getByRole('heading', { level: 1, name: 'Invalid link' })).toBeInTheDocument()
    expect(mockConfirmEmail).not.toHaveBeenCalled()
  })
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/pages/auth/ForgotPasswordPage.test.tsx src/pages/auth/ConfirmEmailPage.test.tsx`
Expected: FAIL.
- `asks the customer to contact the store` fails: no link `Contact the store`.
- `shows success message on valid token` fails: no `status` role.
- The two resend-mode tests fail: the heading is `Invalid link`.
- `shows the invalid link message without a token` passes: that is today's behaviour, kept.

- [ ] **Step 3: Implement Forgot password**

Replace the whole of `frontend/src/pages/auth/ForgotPasswordPage.tsx` with:

```tsx
// TODO: This is a stub page. Implement password reset flow (send reset email, handle token) when backend supports it.
import { Link } from 'react-router-dom'
import { ButtonLink } from '../../components/brand/ButtonLink'
import { AuthLayout } from './AuthLayout'
import { AuthMessage } from './AuthMessage'
import styles from './AuthLayout.module.css'

export function ForgotPasswordPage() {
  return (
    <AuthLayout brandSubtitle="Reset your password to get back into your account.">
      <AuthMessage title="Password Reset" description="Please contact the store to reset your password.">
        <ButtonLink to="/contact" variant="secondary">Contact the store</ButtonLink>
        <p className={styles.foot}>
          Remembered it? <Link to="/auth/login" className={styles.inlineLink}>Back to sign in</Link>
        </p>
      </AuthMessage>
    </AuthLayout>
  )
}
```

- [ ] **Step 4: Rewrite Confirm email**

Replace the whole of `frontend/src/pages/auth/ConfirmEmailPage.tsx` with:

```tsx
import axios from 'axios'
import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Stack } from '@shehandon/vcs-ui'
import { confirmEmail, resendConfirmation } from '../../api/auth'
import { ButtonLink } from '../../components/brand/ButtonLink'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { AuthLayout } from './AuthLayout'
import { AuthMessage } from './AuthMessage'
import styles from './AuthLayout.module.css'

/**
 * loading / success / expired / invalid follow a `?token=` link from the email;
 * resend is Register's "Resend confirmation" link (`?resend=1&email=…`, no token).
 */
type State = 'loading' | 'success' | 'expired' | 'invalid' | 'resend'

const BRAND_SUBTITLE = 'Confirm your email to activate your account.'

function initialState(token: string, resend: boolean): State {
  if (token) return 'loading'
  return resend ? 'resend' : 'invalid'
}

export function ConfirmEmailPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''

  const [state, setState] = useState<State>(() => initialState(token, searchParams.get('resend') === '1'))
  const [resendEmail, setResendEmail] = useState(searchParams.get('email') ?? '')
  const [resendSent, setResendSent] = useState(false)
  const [resendLoading, setResendLoading] = useState(false)
  const [resendError, setResendError] = useState('')

  useEffect(() => {
    // Without a token there is nothing to confirm: the page starts in resend or invalid.
    if (!token) return
    confirmEmail(token)
      .then(() => setState('success'))
      .catch((err: unknown) => {
        const status = axios.isAxiosError(err) ? err.response?.status : undefined
        setState(status === 410 ? 'expired' : 'invalid')
      })
  }, [token])

  const handleResend = async (e: FormEvent) => {
    e.preventDefault()
    setResendError('')
    setResendLoading(true)
    try {
      await resendConfirmation(resendEmail)
      setResendSent(true)
    } catch {
      setResendError('Failed to send. Please try again.')
    } finally {
      setResendLoading(false)
    }
  }

  const resendForm = resendSent ? (
    <p className={styles.subheading} role="status">New link sent — check your inbox.</p>
  ) : (
    <Stack as="form" direction="column" gap="4" onSubmit={(e) => void handleResend(e)}>
      <Input
        label="Email"
        type="email"
        value={resendEmail}
        onChange={(e) => setResendEmail(e.target.value)}
        autoComplete="email"
        required
      />
      {resendError && <p className={styles.error} role="alert">{resendError}</p>}
      <Button type="submit" loading={resendLoading}>Resend</Button>
    </Stack>
  )

  return (
    <AuthLayout brandSubtitle={BRAND_SUBTITLE}>
      {state === 'loading' && (
        <div role="status">
          <AuthMessage title="Confirming your email…" />
        </div>
      )}
      {state === 'success' && (
        <AuthMessage title="Email confirmed" description="Your account is now active.">
          <ButtonLink to="/auth/login">Sign in</ButtonLink>
        </AuthMessage>
      )}
      {state === 'expired' && (
        <AuthMessage
          title="Link has expired"
          description="Your confirmation link is no longer valid. Enter your email to get a new one."
        >
          {resendForm}
        </AuthMessage>
      )}
      {state === 'resend' && (
        <AuthMessage
          title="Resend confirmation"
          description="Enter your email and we'll send you a new confirmation link."
        >
          {resendForm}
        </AuthMessage>
      )}
      {state === 'invalid' && (
        <AuthMessage title="Invalid link" description="This confirmation link is invalid or has already been used.">
          <ButtonLink to="/auth/login" variant="secondary">Go to sign in</ButtonLink>
        </AuthMessage>
      )}
    </AuthLayout>
  )
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npx vitest run src/pages/auth`
Expected: PASS — 23 tests in 6 files (AuthLayout 4, AuthMessage 2, ConfirmEmail 8, ForgotPassword 2, Login 4, Register 3), no stderr output beyond the React Router notices.

- [ ] **Step 6: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  242 passed (242)`, `Test Files  50 passed (50)`; build succeeds.

- [ ] **Step 7: Update `CLAUDE.md`**

In the auth-pages bullet added in Task 4, replace its last sentence, `Tests of auth pages mock \`hooks/useFeaturedImage\`.`, with:

```
`ConfirmEmailPage`: `?token=` confirms (loading, success, expired → resend form, invalid). `?resend=1&email=` (Register's "Resend confirmation" link) shows the resend form pre-filled and never calls `confirmEmail`. Forgot password is a contact-the-store message, because the backend has no reset flow. Tests of auth pages mock `hooks/useFeaturedImage`.
```

- [ ] **Step 8: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/pages/auth/ForgotPasswordPage.tsx frontend/src/pages/auth/ForgotPasswordPage.test.tsx \
  frontend/src/pages/auth/ConfirmEmailPage.tsx frontend/src/pages/auth/ConfirmEmailPage.test.tsx CLAUDE.md
git commit -F- <<'EOF'
fix: Register's resend link opens a resend form; auth messages on AuthMessage

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 7: `AccountLayout`, account routes and the Overview (spec §4.2, §8)

**`AccountLayout`** is a layout route inside `RequireAuth`. It contains a vcs-ui `Container size="lg"` with `padding={{ base: '4', md: '6' }}`, a `PageHeader title="My Account"`, then a `<nav aria-label="Account">` of four react-router `NavLink`s, then the `<Outlet />`. The links are Overview `/account` (`end`), Enquiries `/account/orders`, Wishlist `/account/wishlist` and Profile `/account/profile`.

The tabs are styled as line tabs:
- Inactive: `--text-muted`. Active (`NavLink` sets `aria-current="page"`): `--text` with a 1px `--text` underline.
- Hover: a Champagne underline. Focus-visible: an outline.
- They scroll sideways on narrow screens rather than wrap.

**Ruling: links, not vcs-ui `Tabs`.** vcs-ui `Tabs` render `<button role="tab">` with only the active panel's content and no `href`. That is the semantics of in-page panels, not route navigation: no middle-click, no copy link, no history entry. Spec §8 requires "AccountLayout tabs link to the four routes".

**Unknown account paths.** `/account/*` goes to `NotFoundPage` inside `RequireAuth` but outside `AccountLayout` (P2-31). A guest on `/account/nope` is asked to sign in first. A signed-in user sees the not-found page without the account tabs, with one h1.

**Account pages** no longer render their own `Container` or `h1`; each renders one `h2`. **Overview** (`AccountDashboardPage`; file name and route unchanged):
- An `h2` `Welcome back, {first_name}` (Cormorant).
- A grid (1 column, 3 from md) of three react-router `Link`s, each wrapping a vcs-ui `Card padding="lg"` (Parchment via `--glass-bg` → `--surface`). Never `Card href`, which renders a plain `<a>` and reloads the SPA.
- Each card title is an `h3`.
- Hover gives a Champagne border; focus-visible gives an outline on the link.

Until Tasks 8–10, the Enquiries, Wishlist and Profile pages still render their own container and `h1` inside the layout. Each of those tasks removes them.

**Files:**
- Create: `frontend/src/pages/account/AccountLayout.tsx`, `frontend/src/pages/account/AccountLayout.module.css`
- Test: `frontend/src/pages/account/AccountLayout.test.tsx`
- Modify: `frontend/src/App.tsx`, `frontend/src/App.test.tsx`
- Rewrite: `frontend/src/pages/account/AccountDashboardPage.tsx`, `frontend/src/pages/account/AccountDashboardPage.module.css`
- Test: `frontend/src/pages/account/AccountDashboardPage.test.tsx` (new)
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes: `PageHeader({ title, crumbs?, description? })` (`components/brand/PageHeader`, renders the `h1`); `useAuth().user`; `NotFoundPage`; `settle()`.
- Produces: `export function AccountLayout(): JSX.Element`. The account page it renders appears after the tabs, in a `div` with `padding-block: var(--sp-8) var(--sp-16)`, so pages add no outer spacing.

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/pages/account/AccountLayout.test.tsx`:

```tsx
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AccountLayout } from './AccountLayout'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<AccountLayout />}>
          <Route path="/account" element={<p>Overview content</p>} />
          <Route path="/account/orders" element={<p>Enquiries content</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

function currentTabs(): (string | null)[] {
  const nav = screen.getByRole('navigation', { name: 'Account' })
  return within(nav)
    .getAllByRole('link')
    .filter((link) => link.getAttribute('aria-current') === 'page')
    .map((link) => link.textContent)
}

describe('AccountLayout', () => {
  it('shows the My Account heading and links to the four account pages', () => {
    renderAt('/account')
    expect(screen.getByRole('heading', { level: 1, name: 'My Account' })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Account' })
    expect(within(nav).getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Overview', '/account'],
      ['Enquiries', '/account/orders'],
      ['Wishlist', '/account/wishlist'],
      ['Profile', '/account/profile'],
    ])
  })

  it('marks only Overview as the current page on /account', () => {
    renderAt('/account')
    expect(currentTabs()).toEqual(['Overview'])
  })

  it('marks only Enquiries as the current page on /account/orders', () => {
    renderAt('/account/orders')
    expect(currentTabs()).toEqual(['Enquiries'])
  })

  it('renders the account page below the tabs', () => {
    renderAt('/account/orders')
    expect(screen.getByText('Enquiries content')).toBeInTheDocument()
  })
})
```

Create `frontend/src/pages/account/AccountDashboardPage.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AccountDashboardPage } from './AccountDashboardPage'

const auth = vi.hoisted(() => ({
  user: {
    id: 'u1', email: 'ada@example.com', role: 'client' as const, first_name: 'Ada', last_name: 'Lovelace',
    phone: '+39 111', is_active: true, created_at: '',
  },
}))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => auth }))

function renderPage() {
  return render(
    <MemoryRouter>
      <AccountDashboardPage />
    </MemoryRouter>,
  )
}

describe('AccountDashboardPage', () => {
  it('welcomes the customer by first name', () => {
    renderPage()
    expect(screen.getByRole('heading', { level: 2, name: 'Welcome back, Ada' })).toBeInTheDocument()
  })

  it('links to the enquiries, wishlist and profile pages', () => {
    renderPage()
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Enquiries', 'Wishlist', 'Profile'])
    expect(screen.getByRole('link', { name: /^Enquiries/ })).toHaveAttribute('href', '/account/orders')
    expect(screen.getByRole('link', { name: /^Wishlist/ })).toHaveAttribute('href', '/account/wishlist')
    expect(screen.getByRole('link', { name: /^Profile/ })).toHaveAttribute('href', '/account/profile')
    expect(screen.getByText("Track the pieces you've asked about.")).toBeInTheDocument()
    expect(screen.getByText("Pieces you've saved for later.")).toBeInTheDocument()
    expect(screen.getByText('Your details, address and password.')).toBeInTheDocument()
  })
})
```

In `frontend/src/App.test.tsx`, add this test at the end of the `describe('App', …)` block:

```tsx
  it('asks a guest to sign in before an unknown account page', async () => {
    window.history.pushState({}, '', '/account/nope')
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Sign In' })).toBeInTheDocument()
    await settle()
  })
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/pages/account/AccountLayout.test.tsx src/pages/account/AccountDashboardPage.test.tsx src/App.test.tsx`
Expected: FAIL.
- `AccountLayout.test.tsx`: `Failed to resolve import "./AccountLayout"`.
- `AccountDashboardPage.test.tsx`: both tests fail (no level-2 heading `Welcome back, Ada`; no level-3 headings).
- `App.test.tsx`: `asks a guest to sign in…` fails, because the public `This page has moved on` page renders instead.

- [ ] **Step 3: Implement `AccountLayout`**

Create `frontend/src/pages/account/AccountLayout.tsx`:

```tsx
import { NavLink, Outlet } from 'react-router-dom'
import { Container } from '@shehandon/vcs-ui'
import { PageHeader } from '../../components/brand/PageHeader'
import styles from './AccountLayout.module.css'

interface AccountTab {
  readonly to: string
  readonly label: string
  /** Overview matches /account only, not every page below it. */
  readonly end: boolean
}

const TABS: readonly AccountTab[] = [
  { to: '/account', label: 'Overview', end: true },
  { to: '/account/orders', label: 'Enquiries', end: false },
  { to: '/account/wishlist', label: 'Wishlist', end: false },
  { to: '/account/profile', label: 'Profile', end: false },
]

/**
 * Account area shell (spec §4.2): the "My Account" heading, line tabs linking to the
 * four account routes (NavLink sets aria-current="page"), then the page. Links, not
 * vcs-ui Tabs: Tabs are buttons for in-page panels and have no href.
 */
export function AccountLayout() {
  return (
    <Container size="lg" padding={{ base: '4', md: '6' }}>
      <PageHeader title="My Account" />
      <nav aria-label="Account" className={styles.tabs}>
        <ul role="list" className={styles.tabList}>
          {TABS.map((tab) => (
            <li key={tab.to}>
              <NavLink to={tab.to} end={tab.end} className={styles.tab}>
                {tab.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className={styles.content}>
        <Outlet />
      </div>
    </Container>
  )
}
```

Create `frontend/src/pages/account/AccountLayout.module.css`:

```css
/* Line tabs linking to the four account pages. They scroll sideways on narrow
   screens rather than wrap. */
.tabs {
  overflow-x: auto;
  scrollbar-width: thin;
}

.tabList {
  display: flex;
  gap: var(--sp-6);
  width: max-content;
  min-width: 100%;
  list-style: none;
  /* The rule under the tabs; the active tab's own 1px underline covers it. */
  box-shadow: inset 0 -1px 0 var(--border);
}

/* Stone on ivory, 5.30:1. */
.tab {
  display: block;
  padding-block: var(--sp-3);
  border-bottom: 1px solid transparent;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  white-space: nowrap;
  color: var(--text-muted);
  transition: color var(--dur) var(--ease), border-color var(--dur) var(--ease);
}

.tab:hover {
  border-bottom-color: var(--brand-champagne);
}

/* After :hover so the active underline stays on hover. */
.tab[aria-current='page'] {
  color: var(--text);
  border-bottom-color: var(--text);
}

/* Inset: the scrolling list would clip an outline drawn outside the tab. */
.tab:focus-visible {
  outline: 1px solid var(--text);
  outline-offset: -2px;
}

.content {
  padding-block: var(--sp-8) var(--sp-16);
}
```

- [ ] **Step 4: Route the account pages through it**

In `frontend/src/App.tsx`:

1. Add `import { AccountLayout } from './pages/account/AccountLayout'` directly before `import { AccountDashboardPage } from './pages/account/AccountDashboardPage'`.
2. Replace:

```tsx
                  <Route element={<RequireAuth />}>
                    <Route path="/account" element={<AccountDashboardPage />} />
                    <Route path="/account/orders" element={<OrdersPage />} />
                    <Route path="/account/wishlist" element={<WishlistPage />} />
                    <Route path="/account/profile" element={<ProfilePage />} />
                  </Route>
```

with:

```tsx
                  <Route element={<RequireAuth />}>
                    <Route element={<AccountLayout />}>
                      <Route path="/account" element={<AccountDashboardPage />} />
                      <Route path="/account/orders" element={<OrdersPage />} />
                      <Route path="/account/wishlist" element={<WishlistPage />} />
                      <Route path="/account/profile" element={<ProfilePage />} />
                    </Route>
                    {/* Unknown account paths: guests sign in first; signed-in users get the
                        not-found page without the account tabs. */}
                    <Route path="/account/*" element={<NotFoundPage />} />
                  </Route>
```

- [ ] **Step 5: Rewrite the Overview**

Replace the whole of `frontend/src/pages/account/AccountDashboardPage.tsx` with:

```tsx
import { Link } from 'react-router-dom'
import { Card, Grid } from '@shehandon/vcs-ui'
import { useAuth } from '../../hooks/useAuth'
import styles from './AccountDashboardPage.module.css'

interface OverviewLink {
  readonly to: string
  readonly title: string
  readonly description: string
}

const LINKS: readonly OverviewLink[] = [
  { to: '/account/orders', title: 'Enquiries', description: "Track the pieces you've asked about." },
  { to: '/account/wishlist', title: 'Wishlist', description: "Pieces you've saved for later." },
  { to: '/account/profile', title: 'Profile', description: 'Your details, address and password.' },
]

/** Account overview: a greeting and a card link to each account page. */
export function AccountDashboardPage() {
  const { user } = useAuth()
  const firstName = user?.first_name ?? ''

  return (
    <>
      <h2 className={styles.greeting}>Welcome back{firstName ? `, ${firstName}` : ''}</h2>
      <Grid as="ul" role="list" columns={{ base: 1, md: 3 }} gap={{ base: '4', md: '6' }} className={styles.grid}>
        {LINKS.map((link) => (
          <li key={link.to}>
            {/* A router Link around the Card: Card's own href is a plain <a> that reloads the SPA. */}
            <Link to={link.to} className={styles.link}>
              <Card padding="lg" className={styles.card}>
                <h3 className={styles.cardTitle}>{link.title}</h3>
                <p className={styles.cardText}>{link.description}</p>
              </Card>
            </Link>
          </li>
        ))}
      </Grid>
    </>
  )
}
```

Replace the whole of `frontend/src/pages/account/AccountDashboardPage.module.css` with:

```css
/* The first name is data: no text-transform. */
.greeting {
  margin-bottom: var(--sp-6);
  font-family: var(--font-display);
  font-size: 1.75rem;
  font-weight: 500;
  line-height: 1.2;
  color: var(--text);
}

.grid {
  list-style: none;
}

.link {
  display: block;
  height: 100%;
}

.link:focus-visible {
  outline: 1px solid var(--text);
  outline-offset: 2px;
}

/* vcs-ui Card paints --glass-bg, which is --surface (Parchment) under the gilded skin. */
.card {
  height: 100%;
  transition: border-color var(--dur) var(--ease);
}

/* Champagne is a UI boundary here (3.01:1 on ivory). */
.link:hover .card,
.link:focus-visible .card {
  border-color: var(--brand-champagne);
}

.cardTitle {
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 500;
  line-height: 1.2;
  color: var(--text);
}

.cardText {
  margin-top: var(--sp-2);
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--text-muted);
}

@media (min-width: 768px) {
  .greeting {
    font-size: 2rem;
  }
}
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npx vitest run src/pages/account/AccountLayout.test.tsx src/pages/account/AccountDashboardPage.test.tsx src/App.test.tsx`
Expected: PASS — 9 tests (4 + 2 + 3), no stderr output beyond the React Router notices.

- [ ] **Step 7: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  249 passed (249)`, `Test Files  52 passed (52)`; build succeeds.

- [ ] **Step 8: Update `CLAUDE.md`**

In Frontend patterns, insert this bullet directly after the auth-pages bullet (the one starting `- Auth pages share`):

```
- Account pages sit in `pages/account/AccountLayout`, a layout route inside `RequireAuth` in `App.tsx`. It renders `PageHeader` "My Account", then a `<nav aria-label="Account">` of four `NavLink` line tabs, then the page. The tabs are Overview `/account` (with `end`), Enquiries `/account/orders`, Wishlist `/account/wishlist` and Profile `/account/profile`, with `aria-current="page"` on the active one. They are links, not vcs-ui `Tabs`, which are in-page panel buttons without an href. Account pages render no `Container` or `h1` of their own, only one `h2`: Overview's greeting, and a `.visually-hidden` `h2` on the others. Unknown `/account/*` paths render `NotFoundPage` inside `RequireAuth` but outside `AccountLayout`, so guests sign in first.
```

- [ ] **Step 9: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/pages/account/AccountLayout.tsx frontend/src/pages/account/AccountLayout.module.css \
  frontend/src/pages/account/AccountLayout.test.tsx frontend/src/App.tsx frontend/src/App.test.tsx \
  frontend/src/pages/account/AccountDashboardPage.tsx frontend/src/pages/account/AccountDashboardPage.module.css \
  frontend/src/pages/account/AccountDashboardPage.test.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: AccountLayout with link tabs, account overview cards, guarded account 404

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 8: Enquiries page (`OrdersPage`, route `/account/orders`)

The page loads `getMyEnquiries()`: the first page of 20 (pagination is unchanged and out of scope). The states are:
- **Loading:** three skeleton cards in the list, which has `aria-busy="true"`.
- **Error:** `role="alert"` `Failed to load enquiries. Please try again.` (unchanged).
- **Empty:** vcs-ui `EmptyState` with title `No enquiries yet`, description `When you enquire about a piece, it appears here.`, and action `ButtonLink` `Explore the collection` → `/shop`. This replaces `No orders yet.`.
- **List:** `<ul role="list" aria-label="Your enquiries">` with one vcs-ui `Card` per enquiry.

Each card shows:
- A 3:4 thumbnail (`product_thumbnail_url`, `alt=""`, square corners), or a placeholder block when it is null.
- An `h3` name: a `Link` to `/shop/${product_slug}` with `product_name` when both are present, else the text `General enquiry`.
- A `<dl>`: `Date` (`5 Mar 2026`), `Size` and `Colour` (each only when non-empty), and `Quantity`.
- The message, clamped to two lines by CSS. The full text stays in the DOM; the message is omitted when empty.
- A vcs-ui `Badge variant="subtle"`: `new` → `info` `New`, `read` → `default` `Read`, `accepted` → `success` `Accepted`, `rejected` → `danger` `Rejected`.
- `Reason: {rejection_reason}` for a rejected enquiry that has one.

The status map and the date formatter live in `enquiryDisplay.ts`. Badge contrast on the subtle backgrounds, computed from the tokens, is 4.79–13.28:1 (Verified facts); C4 confirms it in the browser. Test dates avoid September (Node's ICU writes `Sept` for en-GB) and use midday UTC.

The Card's layout is on an inner `div`, because vcs-ui's `._card` rule has the same specificity as a module class, so load order would decide.

**Files:**
- Create: `frontend/src/pages/account/enquiryDisplay.ts`
- Test: `frontend/src/pages/account/enquiryDisplay.test.ts`
- Rewrite: `frontend/src/pages/account/OrdersPage.tsx`, `frontend/src/pages/account/OrdersPage.module.css`
- Test: `frontend/src/pages/account/OrdersPage.test.tsx` (new)
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes: `getMyEnquiries(params?): Promise<PaginatedResponse<Enquiry>>` (`api/enquiries`); `Enquiry`, `EnquiryStatus` (`types`); `ButtonLink`; vcs-ui `Badge`, `BadgeProps`, `Card`, `EmptyState`, `Skeleton`; `AccountLayout` (Task 7) supplies the page spacing.
- Produces:
  - `export const ENQUIRY_STATUS_DISPLAY: Readonly<Record<EnquiryStatus, { readonly label: string; readonly color: NonNullable<BadgeProps['color']> }>>`.
  - `export function formatEnquiryDate(iso: string): string`.
  - (`pages/account/enquiryDisplay.ts`; Plan 4's admin enquiry list may reuse both.)

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/pages/account/enquiryDisplay.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { ENQUIRY_STATUS_DISPLAY, formatEnquiryDate } from './enquiryDisplay'

describe('ENQUIRY_STATUS_DISPLAY', () => {
  it('labels each status and picks its badge colour', () => {
    expect(ENQUIRY_STATUS_DISPLAY).toEqual({
      new: { label: 'New', color: 'info' },
      read: { label: 'Read', color: 'default' },
      accepted: { label: 'Accepted', color: 'success' },
      rejected: { label: 'Rejected', color: 'danger' },
    })
  })
})

describe('formatEnquiryDate', () => {
  // Dates avoid September (Node's ICU writes "Sept" for en-GB) and use midday UTC,
  // so every time zone formats the same day.
  it('writes the day, the short month and the year', () => {
    expect(formatEnquiryDate('2026-03-05T12:00:00Z')).toBe('5 Mar 2026')
    expect(formatEnquiryDate('2025-12-25T12:00:00+00:00')).toBe('25 Dec 2025')
  })
})
```

Create `frontend/src/pages/account/OrdersPage.test.tsx`:

```tsx
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Enquiry, PaginatedResponse } from '../../types'
import { OrdersPage } from './OrdersPage'

const mockGetMyEnquiries = vi.hoisted(() => vi.fn())
vi.mock('../../api/enquiries', () => ({ getMyEnquiries: mockGetMyEnquiries }))

function makeEnquiry(overrides: Partial<Enquiry> = {}): Enquiry {
  return {
    id: 'e1',
    user_id: 'u1',
    product_id: 'p1',
    product_name: 'Blue Dress',
    product_slug: 'blue-dress',
    product_thumbnail_url: 'https://cdn.test/blue-thumb.webp',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    phone: '+39 111',
    message: 'Is it lined?',
    size: 'M',
    color: 'Blue',
    quantity: 2,
    status: 'accepted',
    rejection_reason: null,
    created_at: '2026-03-05T12:00:00Z',
    ...overrides,
  }
}

function page(items: Enquiry[]): PaginatedResponse<Enquiry> {
  return { items, total: items.length, page: 1, page_size: 20 }
}

function renderPage() {
  return render(
    <MemoryRouter>
      <OrdersPage />
    </MemoryRouter>,
  )
}

function terms(item: HTMLElement): (string | null)[] {
  return Array.from(item.querySelectorAll('dt'), (term) => term.textContent)
}

beforeEach(() => {
  mockGetMyEnquiries.mockReset()
})

describe('OrdersPage', () => {
  it('shows three skeleton cards while loading', () => {
    mockGetMyEnquiries.mockReturnValue(new Promise(() => {}))
    renderPage()
    const list = screen.getByRole('list', { name: 'Your enquiries' })
    expect(list).toHaveAttribute('aria-busy', 'true')
    expect(within(list).getAllByRole('listitem')).toHaveLength(3)
  })

  it('shows an error when the enquiries cannot be loaded', async () => {
    mockGetMyEnquiries.mockRejectedValue(new Error('offline'))
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load enquiries. Please try again.')
  })

  it('invites a customer without enquiries to explore the collection', async () => {
    mockGetMyEnquiries.mockResolvedValue(page([]))
    renderPage()
    expect(await screen.findByText('No enquiries yet')).toBeInTheDocument()
    expect(screen.getByText('When you enquire about a piece, it appears here.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Explore the collection' })).toHaveAttribute('href', '/shop')
  })

  it('shows a product enquiry with its thumbnail, link, details, message and status', async () => {
    mockGetMyEnquiries.mockResolvedValue(page([makeEnquiry()]))
    renderPage()
    expect(await screen.findByRole('link', { name: 'Blue Dress' })).toHaveAttribute('href', '/shop/blue-dress')
    const item = screen.getByRole('listitem')
    const image = item.querySelector('img')
    expect(image).toHaveAttribute('src', 'https://cdn.test/blue-thumb.webp')
    expect(image).toHaveAttribute('alt', '')
    expect(terms(item)).toEqual(['Date', 'Size', 'Colour', 'Quantity'])
    expect(within(item).getByText('5 Mar 2026')).toBeInTheDocument()
    expect(within(item).getByText('M')).toBeInTheDocument()
    expect(within(item).getByText('Blue')).toBeInTheDocument()
    expect(within(item).getByText('2')).toBeInTheDocument()
    expect(within(item).getByText('Is it lined?')).toBeInTheDocument()
    expect(within(item).getByText('Accepted')).toBeInTheDocument()
  })

  it('shows a general enquiry without a product link, a thumbnail or empty details', async () => {
    mockGetMyEnquiries.mockResolvedValue(page([
      makeEnquiry({
        product_id: null, product_name: null, product_slug: null, product_thumbnail_url: null,
        size: '', color: '', quantity: 1, status: 'new',
      }),
    ]))
    renderPage()
    expect(await screen.findByText('General enquiry')).toBeInTheDocument()
    const item = screen.getByRole('listitem')
    expect(within(item).queryByRole('link')).not.toBeInTheDocument()
    expect(item.querySelector('img')).toBeNull()
    expect(terms(item)).toEqual(['Date', 'Quantity'])
    expect(within(item).getByText('New')).toBeInTheDocument()
  })

  it('gives the reason for a rejected enquiry', async () => {
    mockGetMyEnquiries.mockResolvedValue(page([makeEnquiry({ status: 'rejected', rejection_reason: 'Sold out in M' })]))
    renderPage()
    expect(await screen.findByText('Reason: Sold out in M')).toBeInTheDocument()
    expect(screen.getByText('Rejected')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/pages/account/enquiryDisplay.test.ts src/pages/account/OrdersPage.test.tsx`
Expected: FAIL. `enquiryDisplay.test.ts` fails with `Failed to resolve import "./enquiryDisplay"`. The `OrdersPage.test.tsx` tests fail; for example, no list named `Your enquiries` and no `No enquiries yet`.

- [ ] **Step 3: Implement `enquiryDisplay`**

Create `frontend/src/pages/account/enquiryDisplay.ts`:

```ts
import type { BadgeProps } from '@shehandon/vcs-ui'
import type { EnquiryStatus } from '../../types'

export interface EnquiryStatusDisplay {
  readonly label: string
  readonly color: NonNullable<BadgeProps['color']>
}

/** Badge label and colour per enquiry status (subtle badges; all ≥ 4.5:1 on their tint). */
export const ENQUIRY_STATUS_DISPLAY: Readonly<Record<EnquiryStatus, EnquiryStatusDisplay>> = {
  new: { label: 'New', color: 'info' },
  read: { label: 'Read', color: 'default' },
  accepted: { label: 'Accepted', color: 'success' },
  rejected: { label: 'Rejected', color: 'danger' },
}

/** "5 Mar 2026". */
export function formatEnquiryDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
```

- [ ] **Step 4: Rewrite the page**

Replace the whole of `frontend/src/pages/account/OrdersPage.tsx` with:

```tsx
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Card, EmptyState, Skeleton } from '@shehandon/vcs-ui'
import { getMyEnquiries } from '../../api/enquiries'
import { ButtonLink } from '../../components/brand/ButtonLink'
import type { Enquiry } from '../../types'
import { ENQUIRY_STATUS_DISPLAY, formatEnquiryDate } from './enquiryDisplay'
import styles from './OrdersPage.module.css'

const LIST_LABEL = 'Your enquiries'
const SKELETON_COUNT = 3

/** The customer's enquiries (first page of 20), newest first. Route: /account/orders. */
export function OrdersPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getMyEnquiries()
      .then((data) => {
        if (active) setEnquiries(data.items)
      })
      .catch(() => {
        if (active) setError('Failed to load enquiries. Please try again.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <>
      <h2 className="visually-hidden">Enquiries</h2>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {loading && (
        <ul role="list" aria-label={LIST_LABEL} aria-busy="true" className={styles.list}>
          {Array.from({ length: SKELETON_COUNT }, (_, i) => (
            <li key={i}>
              <EnquiryCardSkeleton />
            </li>
          ))}
        </ul>
      )}
      {!loading && !error && enquiries.length === 0 && (
        <EmptyState
          title="No enquiries yet"
          description="When you enquire about a piece, it appears here."
          action={<ButtonLink to="/shop">Explore the collection</ButtonLink>}
        />
      )}
      {!loading && enquiries.length > 0 && (
        // role="list": Safari/VoiceOver drops list semantics from a list-style: none list.
        <ul role="list" aria-label={LIST_LABEL} className={styles.list}>
          {enquiries.map((enquiry) => (
            <li key={enquiry.id}>
              <EnquiryCard enquiry={enquiry} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function EnquiryCard({ enquiry }: { readonly enquiry: Enquiry }) {
  const status = ENQUIRY_STATUS_DISPLAY[enquiry.status]
  const productPath = enquiry.product_name && enquiry.product_slug ? `/shop/${enquiry.product_slug}` : null

  return (
    <Card padding="md">
      <div className={styles.row}>
        <div className={styles.thumb}>
          {enquiry.product_thumbnail_url ? (
            <img src={enquiry.product_thumbnail_url} alt="" className={styles.image} />
          ) : (
            <span className={styles.placeholder} aria-hidden="true" />
          )}
        </div>
        <div className={styles.body}>
          <div className={styles.header}>
            <h3 className={styles.name}>
              {productPath ? (
                <Link to={productPath} className={styles.productLink}>
                  {enquiry.product_name}
                </Link>
              ) : (
                'General enquiry'
              )}
            </h3>
            <Badge variant="subtle" color={status.color}>
              {status.label}
            </Badge>
          </div>
          <dl className={styles.details}>
            <div>
              <dt className={styles.term}>Date</dt>
              <dd className={styles.value}>{formatEnquiryDate(enquiry.created_at)}</dd>
            </div>
            {enquiry.size && (
              <div>
                <dt className={styles.term}>Size</dt>
                <dd className={styles.value}>{enquiry.size}</dd>
              </div>
            )}
            {enquiry.color && (
              <div>
                <dt className={styles.term}>Colour</dt>
                <dd className={styles.value}>{enquiry.color}</dd>
              </div>
            )}
            <div>
              <dt className={styles.term}>Quantity</dt>
              <dd className={styles.value}>{enquiry.quantity}</dd>
            </div>
          </dl>
          {enquiry.message && <p className={styles.message}>{enquiry.message}</p>}
          {enquiry.status === 'rejected' && enquiry.rejection_reason && (
            <p className={styles.reason}>Reason: {enquiry.rejection_reason}</p>
          )}
        </div>
      </div>
    </Card>
  )
}

/** Loading placeholder with the card's footprint. */
function EnquiryCardSkeleton() {
  return (
    <Card padding="md" aria-hidden="true">
      <div className={styles.row}>
        <div className={styles.thumb}>
          <Skeleton variant="rect" animation="shimmer" className={styles.fill} />
        </div>
        <div className={styles.body}>
          <Skeleton variant="text" animation="shimmer" lines={3} />
        </div>
      </div>
    </Card>
  )
}
```

Replace the whole of `frontend/src/pages/account/OrdersPage.module.css` with:

```css
.list {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
  list-style: none;
}

/* Layout lives on this inner row: vcs-ui's ._card rule has the same specificity as a module class. */
.row {
  display: grid;
  grid-template-columns: 5rem minmax(0, 1fr);
  gap: var(--sp-4);
  align-items: start;
}

/* 3:4 like the product card; square corners. */
.thumb {
  aspect-ratio: 3 / 4;
  overflow: hidden;
  background: var(--bg);
}

.image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.placeholder {
  display: block;
  width: 100%;
  height: 100%;
  background: var(--bg);
}

.fill {
  width: 100%;
  height: 100%;
}

.body {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  min-width: 0;
}

.header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--sp-2) var(--sp-4);
}

/* Product names are data: no text-transform. */
.name {
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 500;
  line-height: 1.2;
  color: var(--text);
}

.productLink {
  text-decoration: underline;
  text-decoration-color: transparent;
  text-underline-offset: 0.2em;
  transition: text-decoration-color var(--dur) var(--ease);
}

.productLink:hover {
  text-decoration-color: var(--brand-champagne);
}

.productLink:focus-visible {
  outline: 1px solid var(--text);
  outline-offset: 2px;
}

.details {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2) var(--sp-6);
}

/* Stone on parchment, 5.68:1. */
.term {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.value {
  font-size: 0.875rem;
  color: var(--text);
}

/* The full message stays in the DOM; two lines show. */
.message {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--text-muted);
}

.reason {
  font-size: 0.8125rem;
  color: var(--text);
}

.error {
  font-size: 0.8125rem;
  color: var(--danger);
}

@media (min-width: 768px) {
  .row {
    grid-template-columns: 6rem minmax(0, 1fr);
    gap: var(--sp-6);
  }
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npx vitest run src/pages/account/enquiryDisplay.test.ts src/pages/account/OrdersPage.test.tsx`
Expected: PASS — 8 tests (2 + 6), no stderr output beyond the React Router notices.

- [ ] **Step 6: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  257 passed (257)`, `Test Files  54 passed (54)`; build succeeds.

- [ ] **Step 7: Update `CLAUDE.md`**

In Frontend patterns, insert this bullet directly after the account bullet (the one starting `- Account pages sit in`):

```
- Enquiries (`OrdersPage`, route `/account/orders`) shows one vcs-ui `Card` per enquiry:
  - the product thumbnail, and the name linking to `/shop/<slug>` (or "General enquiry");
  - the date, size, colour and quantity;
  - the message, clamped to two lines;
  - a subtle status `Badge`.
  The status labels and colours, and the `5 Mar 2026` date format, live in `pages/account/enquiryDisplay.ts`. Tests of en-GB dates avoid September, because Node's ICU writes `Sept`.
```

- [ ] **Step 8: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/pages/account/enquiryDisplay.ts frontend/src/pages/account/enquiryDisplay.test.ts \
  frontend/src/pages/account/OrdersPage.tsx frontend/src/pages/account/OrdersPage.module.css \
  frontend/src/pages/account/OrdersPage.test.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: enquiry cards with product, details and status badges on the account page

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 9: Wishlist page on `ProductGrid` (spec §4.2)

`ProductGrid` gains `renderAction?: (product: Product) => ReactNode`. It is rendered after the `ProductCard`, inside the same `<li>`, and not for skeletons.

The page states:
- **Loading:** `ProductGrid label="Your wishlist" products={[]} loading skeletonCount={4}`.
- **Error alert:** the existing copy, for both load and remove.
- **Empty:** `EmptyState` with title `Your wishlist is empty`, description `Tap the heart on any piece to save it here.`, and action `ButtonLink` `Explore the collection` → `/shop`.
- **Items:** `ProductGrid label="Your wishlist"` of the items' products, with `showWishlist={false}`. Its `renderAction` is a tertiary `Button` `Remove`, with `aria-label` `Remove {name} from wishlist`.

The confirm dialog and the `useWishlist().remove` flow do not change.

The existing four tests are kept; the `ProductCard` mock still applies through `ProductGrid`, and gains a `ProductCardSkeleton` for the loading state. `WishlistPage.module.css` keeps only `.error`.

**Files:**
- Modify: `frontend/src/components/brand/ProductGrid.tsx`, `ProductGrid.module.css`, `ProductGrid.test.tsx`
- Rewrite: `frontend/src/pages/account/WishlistPage.tsx`, `frontend/src/pages/account/WishlistPage.module.css`
- Modify: `frontend/src/pages/account/WishlistPage.test.tsx`
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes: `getWishlist(): Promise<WishlistItem[]>` (Task 3 contract); `useWishlist().remove(productId)`; `useConfirm()`; `Button` (`variant="tertiary"`); `ButtonLink`; vcs-ui `EmptyState`.
- Produces: `ProductGrid` props `{ label, products, seeMore?, loading?, skeletonCount?, showWishlist?, renderAction?: (product: Product) => ReactNode }`.

- [ ] **Step 1: Write the failing tests**

In `frontend/src/components/brand/ProductGrid.test.tsx`, add this test at the end of `describe('ProductGrid', …)`:

```tsx
  it('renders an action after each card, but not for skeletons', () => {
    const renderAction = (product: Product) => <button type="button">Remove {product.name}</button>
    const { unmount } = renderGrid(
      <ProductGrid label="Saved" products={makeProducts(2)} showWishlist={false} renderAction={renderAction} />,
    )
    const items = within(screen.getByRole('list', { name: 'Saved' })).getAllByRole('listitem')
    expect(within(items[0]).getByRole('button', { name: 'Remove Piece 1' })).toBeInTheDocument()
    expect(within(items[1]).getByRole('button', { name: 'Remove Piece 2' })).toBeInTheDocument()
    unmount()

    renderGrid(<ProductGrid label="Saved" products={[]} loading skeletonCount={2} renderAction={renderAction} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
```

and add `import type { Product } from '../../types'` to its imports.

Replace the whole of `frontend/src/pages/account/WishlistPage.test.tsx` with the following. The first four tests are unchanged. The `ProductCardSkeleton` mock and the last two tests are new.

```tsx
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { WishlistPage } from './WishlistPage'

const mockGetWishlist = vi.hoisted(() => vi.fn())
const mockRemoveFromWishlist = vi.hoisted(() => vi.fn())
const mockContextRemove = vi.hoisted(() => vi.fn())

vi.mock('../../api/wishlist', () => ({
  getWishlist: mockGetWishlist,
  removeFromWishlist: mockRemoveFromWishlist,
}))

vi.mock('../../contexts/WishlistContext', () => ({
  useWishlist: () => ({ isWishlisted: () => false, toggle: vi.fn(), remove: mockContextRemove }),
}))

vi.mock('../../contexts/ConfirmContext', () => ({
  useConfirm: () => vi.fn().mockResolvedValue(true),
}))

// Mock ProductCard (and the skeleton ProductGrid shows while loading) to simplify testing
vi.mock('../../components/brand/ProductCard', () => ({
  ProductCard: ({ product }: { product: { name: string } }) => <div>{product.name}</div>,
  ProductCardSkeleton: () => <div aria-hidden="true" />,
}))

const mockProduct = {
  id: 'prod-1',
  name: 'Test Product',
  slug: 'test-product',
  description: 'A test product',
  price: 29.99,
  category_id: 'cat-1',
  sizes: ['S', 'M'],
  colors: ['red'],
  is_active: true,
  images: [],
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
}

const mockWishlistItem = {
  id: 'wish-1',
  user_id: 'user-1',
  product_id: 'prod-1',
  product: mockProduct,
  created_at: '2024-01-01T00:00:00Z',
}

describe('WishlistPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('shows empty wishlist message', async () => {
    mockGetWishlist.mockResolvedValue([])
    render(<MemoryRouter><WishlistPage /></MemoryRouter>)
    await waitFor(() => expect(screen.getByText(/wishlist is empty/i)).toBeInTheDocument())
  })

  it('renders wishlist items', async () => {
    mockGetWishlist.mockResolvedValue([mockWishlistItem])
    render(<MemoryRouter><WishlistPage /></MemoryRouter>)
    await waitFor(() => expect(screen.getByText('Test Product')).toBeInTheDocument())
  })

  it('removes the item through the wishlist context so the hearts stay in sync', async () => {
    mockContextRemove.mockResolvedValue(undefined)
    mockGetWishlist.mockResolvedValue([mockWishlistItem])
    render(<MemoryRouter><WishlistPage /></MemoryRouter>)
    await waitFor(() => screen.getByRole('button', { name: /remove/i }))
    fireEvent.click(screen.getByRole('button', { name: /remove/i }))
    await waitFor(() => expect(screen.queryByText('Test Product')).not.toBeInTheDocument())
    expect(mockContextRemove).toHaveBeenCalledWith('prod-1')
    expect(mockRemoveFromWishlist).not.toHaveBeenCalled()
  })

  it('shows error when getWishlist fails', async () => {
    mockGetWishlist.mockRejectedValue(new Error('Network error'))
    render(<MemoryRouter><WishlistPage /></MemoryRouter>)
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())
  })

  it('shows skeleton cards while loading', () => {
    mockGetWishlist.mockReturnValue(new Promise(() => {}))
    render(<MemoryRouter><WishlistPage /></MemoryRouter>)
    const list = screen.getByRole('list', { name: 'Your wishlist' })
    expect(list).toHaveAttribute('aria-busy', 'true')
    expect(within(list).getAllByRole('listitem')).toHaveLength(4)
  })

  it('invites a customer with an empty wishlist to explore the collection', async () => {
    mockGetWishlist.mockResolvedValue([])
    render(<MemoryRouter><WishlistPage /></MemoryRouter>)
    expect(await screen.findByRole('link', { name: 'Explore the collection' })).toHaveAttribute('href', '/shop')
    expect(screen.getByText('Tap the heart on any piece to save it here.')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/components/brand/ProductGrid.test.tsx src/pages/account/WishlistPage.test.tsx`
Expected: FAIL.
- `renders an action after each card…` fails: no button `Remove Piece 1`.
- `shows skeleton cards while loading` fails: no list named `Your wishlist`.
- `invites a customer with an empty wishlist…` fails: no link `Explore the collection`.

- [ ] **Step 3: Add `renderAction` to `ProductGrid`**

Replace the whole of `frontend/src/components/brand/ProductGrid.tsx` with:

```tsx
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Grid } from '@shehandon/vcs-ui'
import type { Product } from '../../types'
import { ProductCard, ProductCardSkeleton } from './ProductCard'
import styles from './ProductGrid.module.css'

/** 2 columns below lg, 4 from lg (1024px). productsBesideSeeMore relies on these counts. */
const COLUMNS = { base: 2, lg: 4 } as const
const GAP = { base: '4', md: '6' } as const

export interface ProductGridSeeMore {
  readonly to: string
  readonly label?: string
}

interface Props {
  /** Accessible name of the list, e.g. "Featured pieces". */
  readonly label: string
  readonly products: readonly Product[]
  /** Trailing link tile. The grid then shows an odd number of products (see below). */
  readonly seeMore?: ProductGridSeeMore
  readonly loading?: boolean
  readonly skeletonCount?: number
  readonly showWishlist?: boolean
  /** Rendered after each product's card, in the same list item (not for skeletons): e.g. the wishlist's Remove. */
  readonly renderAction?: (product: Product) => ReactNode
}

/**
 * How many products to show beside a trailing "See more" tile so the tile never
 * sits alone on a row. With c columns the tile is alone when (n + 1) % c === 1,
 * i.e. when n is a multiple of c. The grid uses 2 and 4 columns; an odd n is a
 * multiple of neither, so an even count drops its last product. Zero products
 * means no tile either.
 */
export function productsBesideSeeMore(count: number): number {
  if (count <= 0) return 0
  return count % 2 === 0 ? count - 1 : count
}

/** Responsive product list (2 / 4 columns) with an optional "See more" tile. */
export function ProductGrid({
  label,
  products,
  seeMore,
  loading = false,
  skeletonCount = 8,
  showWishlist = true,
  renderAction,
}: Props) {
  if (loading) {
    return (
      <Grid as="ul" role="list" aria-label={label} aria-busy="true" columns={COLUMNS} gap={GAP} className={styles.grid}>
        {Array.from({ length: skeletonCount }, (_, i) => (
          <li key={i}>
            <ProductCardSkeleton />
          </li>
        ))}
      </Grid>
    )
  }

  const shown = seeMore ? products.slice(0, productsBesideSeeMore(products.length)) : products
  if (shown.length === 0) return null

  return (
    // role="list": Safari/VoiceOver drops list semantics from a list-style: none list.
    <Grid as="ul" role="list" aria-label={label} columns={COLUMNS} gap={GAP} className={styles.grid}>
      {shown.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} showWishlist={showWishlist} />
          {renderAction && <div className={styles.action}>{renderAction(product)}</div>}
        </li>
      ))}
      {seeMore && (
        <li>
          <Link to={seeMore.to} className={styles.seeMore}>
            <span className={styles.seeMoreLabel}>
              {seeMore.label ?? 'See more'}
              <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
            </span>
          </Link>
        </li>
      )}
    </Grid>
  )
}
```

In `frontend/src/components/brand/ProductGrid.module.css`, add after the `.grid` rule:

```css
.action {
  margin-top: var(--sp-2);
}
```

- [ ] **Step 4: Rewrite the Wishlist page**

Replace the whole of `frontend/src/pages/account/WishlistPage.tsx` with:

```tsx
import { useEffect, useState } from 'react'
import { EmptyState } from '@shehandon/vcs-ui'
import { getWishlist } from '../../api/wishlist'
import { ButtonLink } from '../../components/brand/ButtonLink'
import { ProductGrid } from '../../components/brand/ProductGrid'
import { Button } from '../../components/ui/Button'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useWishlist } from '../../contexts/WishlistContext'
import type { WishlistItem } from '../../types'
import styles from './WishlistPage.module.css'

const GRID_LABEL = 'Your wishlist'

/** The signed-in customer's saved pieces, each with a Remove action. Route: /account/wishlist. */
export function WishlistPage() {
  const confirm = useConfirm()
  // Removing through the context keeps the storefront's hearts in sync with this list.
  const { remove } = useWishlist()
  const [items, setItems] = useState<WishlistItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getWishlist()
      .then(setItems)
      .catch(() => setError('Failed to load wishlist. Please try again.'))
      .finally(() => setLoading(false))
  }, [])

  async function handleRemove(productId: string) {
    const ok = await confirm('Remove this item from your wishlist?', { title: 'Remove from Wishlist', confirmLabel: 'Remove', variant: 'danger' })
    if (!ok) return
    try {
      await remove(productId)
      setItems((prev) => prev.filter((item) => item.product_id !== productId))
    } catch {
      setError('Failed to remove item. Please try again.')
    }
  }

  const products = items.flatMap((item) => (item.product ? [item.product] : []))

  return (
    <>
      <h2 className="visually-hidden">Wishlist</h2>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {loading && <ProductGrid label={GRID_LABEL} products={[]} loading skeletonCount={4} />}
      {!loading && !error && items.length === 0 && (
        <EmptyState
          title="Your wishlist is empty"
          description="Tap the heart on any piece to save it here."
          action={<ButtonLink to="/shop">Explore the collection</ButtonLink>}
        />
      )}
      {!loading && products.length > 0 && (
        <ProductGrid
          label={GRID_LABEL}
          products={products}
          showWishlist={false}
          renderAction={(product) => (
            <Button
              variant="tertiary"
              onClick={() => void handleRemove(product.id)}
              aria-label={`Remove ${product.name} from wishlist`}
            >
              Remove
            </Button>
          )}
        />
      )}
    </>
  )
}
```

Replace the whole of `frontend/src/pages/account/WishlistPage.module.css` with:

```css
/* The grid, skeletons and empty state come from ProductGrid and vcs-ui EmptyState. */
.error {
  margin-bottom: var(--sp-4);
  font-size: 0.8125rem;
  color: var(--danger);
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npx vitest run src/components/brand/ProductGrid.test.tsx src/pages/account/WishlistPage.test.tsx`
Expected: PASS — 15 tests (9 + 6), no stderr output beyond the React Router notices.

- [ ] **Step 6: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  260 passed (260)`, `Test Files  54 passed (54)`; build succeeds.

- [ ] **Step 7: Update `CLAUDE.md`**

In the Wishlist hearts bullet, replace:

```
The account `WishlistPage` removes items through the context's `remove`, never `removeFromWishlist` directly, so the hearts stay in sync.
```

with:

```
The account `WishlistPage` shows the saved products in a `ProductGrid` (`showWishlist={false}`); its `renderAction` prop puts a tertiary Remove button under each card. The page removes items through the context's `remove`, never `removeFromWishlist` directly, so the hearts stay in sync.
```

- [ ] **Step 8: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/components/brand/ProductGrid.tsx frontend/src/components/brand/ProductGrid.module.css \
  frontend/src/components/brand/ProductGrid.test.tsx frontend/src/pages/account/WishlistPage.tsx \
  frontend/src/pages/account/WishlistPage.module.css frontend/src/pages/account/WishlistPage.test.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: wishlist page on ProductGrid with a Remove action and an empty state

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 10: Profile page, `updateUser` and the address contract (spec §4.2)

Three Parchment `Card`s — Personal details, Delivery address, Change password — each with its own Save. Success becomes a toast; errors stay inline `role="alert"` with today's copy. All validation is unchanged.

Two fixes ride along:
- **`AuthContext.updateUser(user)`** (new). After a profile save the page calls it with the API's response, so the Overview greeting and this form show the new name at once. `WishlistProvider`'s effect on `[user]` then re-fetches the saved ids once — one extra `GET /account/wishlist`, harmless.
- **The address contract.** `AddressSchema` requires `user_id`, but `GET /account/address` and `PUT /account/address` return only `id, street, city, country, postal_code, is_default`. So `getAddress()` throws a `ZodError` for anyone with a saved address (today's page swallows it and shows an empty form), and `upsertAddress()` throws after every *successful* save, showing "Failed to save address." Removing `user_id` from `AddressSchema` and from the `Address` type fixes both. This is a frontend-only change: the backend already returns what the page needs.

`getAddress` already maps a 404 to `null`, so a rejection is a real failure and is now shown.

**Files:**
- Modify: `frontend/src/api/schemas/account.ts`, `frontend/src/types/index.ts`, `frontend/src/api/account.ts`
- Modify: `frontend/src/contexts/AuthContext.tsx`
- Rewrite: `frontend/src/pages/account/ProfilePage.tsx`, `frontend/src/pages/account/ProfilePage.module.css`
- Test: `frontend/src/api/schemas/schemas.test.ts` (modify), `frontend/src/contexts/AuthContext.test.tsx` (modify), `frontend/src/pages/account/ProfilePage.test.tsx` (create)
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes: `updateProfile(data): Promise<User>`, `changePassword(data): Promise<void>`, `getAddress(): Promise<Address | null>`, `upsertAddress(data): Promise<Address>`; `useAuth()`; vcs-ui `Card` / `Grid` / `Stack` / `useToast`; `Button`, `Input`; the `.visually-hidden` utility.
- Produces:
  - `AuthContextValue` gains `updateUser: (user: User) => void`.
  - `Address` loses `user_id`: `{ id, street, city, country, postal_code, is_default }`.
  - `upsertAddress(data: Omit<Address, 'id'>)` (was `Omit<Address, 'id' | 'user_id'>`).

- [ ] **Step 1: Write the failing tests**

In `frontend/src/api/schemas/schemas.test.ts`, add `AddressSchema` to the imports:

```ts
import { AddressSchema } from './account'
```

and add this test inside the existing `describe('Schemas', …)` block, after the last test:

```ts
  it('AddressSchema parses the address the API actually returns (no user_id)', () => {
    const result = AddressSchema.safeParse({
      id: '00000000-0000-0000-0000-000000000002',
      street: '1 Via Roma',
      city: 'Milan',
      country: 'Italy',
      postal_code: '20121',
      is_default: true,
    })
    expect(result.success).toBe(true)
  })
```

Replace the whole of `frontend/src/contexts/AuthContext.test.tsx` with (the existing test is unchanged; the consumer and the second test are new):

```tsx
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { AuthProvider, useAuthContext } from './AuthContext'
import type { User } from '../types'

// Mock API modules
vi.mock('../api/auth', () => ({
  refreshToken: vi.fn().mockResolvedValue(null),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  getMe: vi.fn(),
  forgotPassword: vi.fn(),
}))

vi.mock('../api/client', () => ({
  initApiClient: vi.fn().mockReturnValue({}),
  getApiClient: vi.fn().mockReturnValue({ post: vi.fn(), get: vi.fn() }),
}))

const SAVED: User = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'ada@example.com',
  role: 'client',
  first_name: 'Ada',
  last_name: 'Lovelace',
  phone: '+39 111',
  is_active: true,
  created_at: '2024-01-01T00:00:00Z',
}

function TestConsumer() {
  const { user, isLoading, updateUser } = useAuthContext()
  if (isLoading) return <div>loading</div>
  return (
    <div>
      <span>{user ? `user:${user.email}` : 'no-user'}</span>
      <button type="button" onClick={() => updateUser(SAVED)}>save profile</button>
    </div>
  )
}

describe('AuthProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders children and shows no-user when refresh returns null', async () => {
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.queryByText('loading')).toBeNull())
    expect(screen.getByText('no-user')).toBeTruthy()
  })

  it('updateUser replaces the signed-in user, so a saved profile shows at once', async () => {
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.queryByText('loading')).toBeNull())
    fireEvent.click(screen.getByRole('button', { name: 'save profile' }))
    expect(screen.getByText('user:ada@example.com')).toBeTruthy()
  })
})
```

Create `frontend/src/pages/account/ProfilePage.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ToastProvider } from '@shehandon/vcs-ui'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { settle } from '../../test-utils'
import type { Address, User } from '../../types'
import { ProfilePage } from './ProfilePage'

const mockGetAddress = vi.hoisted(() => vi.fn())
const mockUpsertAddress = vi.hoisted(() => vi.fn())
const mockUpdateProfile = vi.hoisted(() => vi.fn())
const mockChangePassword = vi.hoisted(() => vi.fn())
const mockUpdateUser = vi.hoisted(() => vi.fn())

vi.mock('../../api/account', () => ({
  getAddress: mockGetAddress,
  upsertAddress: mockUpsertAddress,
  updateProfile: mockUpdateProfile,
  changePassword: mockChangePassword,
}))

const USER: User = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'ada@example.com',
  role: 'client',
  first_name: 'Ada',
  last_name: 'Lovelace',
  phone: '+39 111',
  is_active: true,
  created_at: '2024-01-01T00:00:00Z',
}

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ user: USER, updateUser: mockUpdateUser }),
}))

const ADDRESS: Address = {
  id: '00000000-0000-0000-0000-000000000002',
  street: '1 Via Roma',
  city: 'Milan',
  country: 'Italy',
  postal_code: '20121',
  is_default: true,
}

async function renderPage() {
  const user = userEvent.setup()
  render(
    <ToastProvider>
      <ProfilePage />
    </ToastProvider>,
  )
  await settle()
  return { user }
}

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mockGetAddress.mockResolvedValue(null)
  })

  it('loads the saved address into the form', async () => {
    mockGetAddress.mockResolvedValue(ADDRESS)
    await renderPage()
    expect(screen.getByLabelText(/^Street/)).toHaveValue('1 Via Roma')
    expect(screen.getByLabelText(/^City/)).toHaveValue('Milan')
    expect(screen.getByLabelText(/^Country/)).toHaveValue('Italy')
    expect(screen.getByLabelText(/^Postal Code/)).toHaveValue('20121')
  })

  it('shows an alert when the address cannot be loaded', async () => {
    mockGetAddress.mockRejectedValue(new Error('offline'))
    await renderPage()
    expect(screen.getByRole('alert')).toHaveTextContent('Failed to load your address. Please try again.')
  })

  it('saves the details, updates the signed-in user and confirms with a toast', async () => {
    const saved: User = { ...USER, first_name: 'Adele' }
    mockUpdateProfile.mockResolvedValue(saved)
    const { user } = await renderPage()
    await user.clear(screen.getByLabelText(/^First Name/))
    await user.type(screen.getByLabelText(/^First Name/), 'Adele')
    await user.click(screen.getByRole('button', { name: 'Save Details' }))
    expect(await screen.findByText('Profile updated.')).toBeInTheDocument()
    expect(mockUpdateProfile).toHaveBeenCalledWith({ first_name: 'Adele', last_name: 'Lovelace', phone: '+39 111' })
    expect(mockUpdateUser).toHaveBeenCalledWith(saved)
  })

  it('shows an alert when the details cannot be saved', async () => {
    mockUpdateProfile.mockRejectedValue(new Error('offline'))
    const { user } = await renderPage()
    await user.click(screen.getByRole('button', { name: 'Save Details' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to update profile. Please try again.')
    expect(mockUpdateUser).not.toHaveBeenCalled()
  })

  it('saves the address and confirms with a toast', async () => {
    mockUpsertAddress.mockResolvedValue(ADDRESS)
    const { user } = await renderPage()
    await user.type(screen.getByLabelText(/^Street/), '1 Via Roma')
    await user.type(screen.getByLabelText(/^City/), 'Milan')
    await user.type(screen.getByLabelText(/^Country/), 'Italy')
    await user.type(screen.getByLabelText(/^Postal Code/), '20121')
    await user.click(screen.getByRole('button', { name: 'Save Address' }))
    expect(await screen.findByText('Address saved.')).toBeInTheDocument()
    expect(mockUpsertAddress).toHaveBeenCalledWith({
      street: '1 Via Roma', city: 'Milan', country: 'Italy', postal_code: '20121', is_default: false,
    })
  })

  it('rejects a new password shorter than 8 characters', async () => {
    const { user } = await renderPage()
    await user.type(screen.getByLabelText(/^Current Password/), 'oldpass123')
    await user.type(screen.getByLabelText(/^New Password/), 'short')
    await user.type(screen.getByLabelText(/^Confirm New Password/), 'short')
    await user.click(screen.getByRole('button', { name: 'Change Password' }))
    expect(screen.getByRole('alert')).toHaveTextContent('New password must be at least 8 characters.')
    expect(mockChangePassword).not.toHaveBeenCalled()
  })

  it('rejects a new password that does not match its confirmation', async () => {
    const { user } = await renderPage()
    await user.type(screen.getByLabelText(/^Current Password/), 'oldpass123')
    await user.type(screen.getByLabelText(/^New Password/), 'newpass123')
    await user.type(screen.getByLabelText(/^Confirm New Password/), 'newpass124')
    await user.click(screen.getByRole('button', { name: 'Change Password' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match.')
    expect(mockChangePassword).not.toHaveBeenCalled()
  })

  it('changes the password, clears the fields and confirms with a toast', async () => {
    mockChangePassword.mockResolvedValue(undefined)
    const { user } = await renderPage()
    await user.type(screen.getByLabelText(/^Current Password/), 'oldpass123')
    await user.type(screen.getByLabelText(/^New Password/), 'newpass123')
    await user.type(screen.getByLabelText(/^Confirm New Password/), 'newpass123')
    await user.click(screen.getByRole('button', { name: 'Change Password' }))
    expect(await screen.findByText('Password changed.')).toBeInTheDocument()
    expect(mockChangePassword).toHaveBeenCalledWith({ current_password: 'oldpass123', new_password: 'newpass123' })
    expect(screen.getByLabelText(/^Current Password/)).toHaveValue('')
    expect(screen.getByLabelText(/^New Password/)).toHaveValue('')
    expect(screen.getByLabelText(/^Confirm New Password/)).toHaveValue('')
  })

  it('shows an alert when the password change fails', async () => {
    mockChangePassword.mockRejectedValue(new Error('wrong password'))
    const { user } = await renderPage()
    await user.type(screen.getByLabelText(/^Current Password/), 'wrongpass')
    await user.type(screen.getByLabelText(/^New Password/), 'newpass123')
    await user.type(screen.getByLabelText(/^Confirm New Password/), 'newpass123')
    await user.click(screen.getByRole('button', { name: 'Change Password' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to change password. Please check your current password.')
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run (from `frontend/`): `npx vitest run src/api/schemas/schemas.test.ts src/contexts/AuthContext.test.tsx src/pages/account/ProfilePage.test.tsx`
Expected: FAIL.
- `AddressSchema parses the address the API actually returns…` fails: `user_id` is Required.
- `updateUser replaces the signed-in user…` fails: `updateUser is not a function`.
- Every `ProfilePage` test fails: the page renders no `Save Details` button yet (today's page has `h1 Profile & Address` and inline success text), and `useAuth()` in the test provides no `updateUser`.

- [ ] **Step 3: Fix the address contract**

Replace the whole of `frontend/src/api/schemas/account.ts` with:

```ts
import { z } from 'zod'

/** GET/PUT /account/address return exactly these fields — no user_id (api/routers/account.py). */
export const AddressSchema = z.object({
  id: z.string().uuid(),
  street: z.string(),
  city: z.string(),
  country: z.string(),
  postal_code: z.string(),
  is_default: z.boolean(),
})
```

In `frontend/src/types/index.ts`, replace the `Address` interface with:

```ts
export interface Address {
  id: string
  street: string
  city: string
  country: string
  postal_code: string
  is_default: boolean
}
```

In `frontend/src/api/account.ts`, replace the `upsertAddress` signature line:

```ts
export async function upsertAddress(data: Omit<Address, 'id' | 'user_id'>): Promise<Address> {
```

with:

```ts
export async function upsertAddress(data: Omit<Address, 'id'>): Promise<Address> {
```

- [ ] **Step 4: Add `updateUser` to `AuthContext`**

In `frontend/src/contexts/AuthContext.tsx`, add to `AuthContextValue`, after `logout`:

```ts
  updateUser: (user: User) => void
```

Add this `useCallback` after the `logout` definition (before the `return`):

```ts
  // The signed-in customer changed their own details (account Profile): show them at once.
  const updateUser = useCallback((next: User) => {
    setUser(next)
  }, [])
```

and add `updateUser` to the provider value:

```tsx
    <AuthContext.Provider value={{ user, accessToken, isLoading, login, register, logout, updateUser, setAccessToken }}>
```

- [ ] **Step 5: Rewrite the Profile page**

Replace the whole of `frontend/src/pages/account/ProfilePage.tsx` with:

```tsx
import { type FormEvent, useEffect, useState } from 'react'
import { Card, Grid, Stack, useToast } from '@shehandon/vcs-ui'
import { getAddress, upsertAddress, changePassword, updateProfile } from '../../api/account'
import { useAuth } from '../../hooks/useAuth'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import type { Address } from '../../types'
import styles from './ProfilePage.module.css'

type AddressForm = Omit<Address, 'id'>

const EMPTY_ADDRESS: AddressForm = { street: '', city: '', country: '', postal_code: '', is_default: false }

const MIN_PASSWORD_LENGTH = 8

/** The signed-in customer's details, delivery address and password. Route: /account/profile. */
export function ProfilePage() {
  const { user, updateUser } = useAuth()
  const { toast } = useToast()

  const [firstName, setFirstName] = useState(user?.first_name ?? '')
  const [lastName, setLastName] = useState(user?.last_name ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)

  const [address, setAddress] = useState<AddressForm>(EMPTY_ADDRESS)
  const [addressSaving, setAddressSaving] = useState(false)
  const [addressError, setAddressError] = useState<string | null>(null)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwSaving, setPwSaving] = useState(false)
  const [pwError, setPwError] = useState<string | null>(null)

  useEffect(() => {
    if (user) {
      setFirstName(user.first_name)
      setLastName(user.last_name)
      setPhone(user.phone ?? '')
    }
  }, [user])

  useEffect(() => {
    getAddress()
      .then((data) => {
        if (data) {
          setAddress({
            street: data.street,
            city: data.city,
            country: data.country,
            postal_code: data.postal_code,
            is_default: data.is_default,
          })
        }
      })
      // getAddress turns "no address yet" (404) into null, so a rejection is a real failure.
      .catch(() => setAddressError('Failed to load your address. Please try again.'))
  }, [])

  async function handleProfileSubmit(e: FormEvent) {
    e.preventDefault()
    setProfileSaving(true)
    setProfileError(null)
    try {
      const saved = await updateProfile({ first_name: firstName, last_name: lastName, phone })
      // Replace the signed-in user so the account greeting shows the new name at once.
      updateUser(saved)
      toast({ title: 'Profile updated.', variant: 'success' })
    } catch {
      setProfileError('Failed to update profile. Please try again.')
    } finally {
      setProfileSaving(false)
    }
  }

  async function handleAddressSubmit(e: FormEvent) {
    e.preventDefault()
    setAddressSaving(true)
    setAddressError(null)
    try {
      await upsertAddress(address)
      toast({ title: 'Address saved.', variant: 'success' })
    } catch {
      setAddressError('Failed to save address. Please try again.')
    } finally {
      setAddressSaving(false)
    }
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault()
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setPwError(`New password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
      return
    }
    if (newPassword !== confirmPassword) {
      setPwError('Passwords do not match.')
      return
    }
    setPwSaving(true)
    setPwError(null)
    try {
      await changePassword({ current_password: currentPassword, new_password: newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      toast({ title: 'Password changed.', variant: 'success' })
    } catch {
      setPwError('Failed to change password. Please check your current password.')
    } finally {
      setPwSaving(false)
    }
  }

  return (
    <>
      <h2 className="visually-hidden">Profile</h2>
      <Stack direction="column" gap="6">
        <Card padding="lg">
          <Stack as="form" direction="column" gap="4" aria-label="Personal details" onSubmit={(e) => void handleProfileSubmit(e)}>
            <h3 className={styles.cardTitle}>Personal details</h3>
            {profileError && <p className={styles.error} role="alert">{profileError}</p>}
            <Grid columns={{ base: 1, sm: 2 }} gap="4">
              <Input label="First Name" autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
              <Input label="Last Name" autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
            </Grid>
            <Input label="Phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
            <p className={styles.emailNote}>{user?.email}</p>
            <Button type="submit" loading={profileSaving}>Save Details</Button>
          </Stack>
        </Card>

        <Card padding="lg">
          <Stack as="form" direction="column" gap="4" aria-label="Delivery address" onSubmit={(e) => void handleAddressSubmit(e)}>
            <h3 className={styles.cardTitle}>Delivery address</h3>
            {addressError && <p className={styles.error} role="alert">{addressError}</p>}
            <Input label="Street" autoComplete="street-address" value={address.street} onChange={(e) => setAddress((p) => ({ ...p, street: e.target.value }))} required />
            <Input label="City" autoComplete="address-level2" value={address.city} onChange={(e) => setAddress((p) => ({ ...p, city: e.target.value }))} required />
            <Grid columns={{ base: 1, sm: 2 }} gap="4">
              <Input label="Country" autoComplete="country-name" value={address.country} onChange={(e) => setAddress((p) => ({ ...p, country: e.target.value }))} required />
              <Input label="Postal Code" autoComplete="postal-code" value={address.postal_code} onChange={(e) => setAddress((p) => ({ ...p, postal_code: e.target.value }))} required />
            </Grid>
            <Button type="submit" loading={addressSaving}>Save Address</Button>
          </Stack>
        </Card>

        <Card padding="lg">
          <Stack as="form" direction="column" gap="4" aria-label="Change password" onSubmit={(e) => void handlePasswordSubmit(e)}>
            <h3 className={styles.cardTitle}>Change password</h3>
            {pwError && <p className={styles.error} role="alert">{pwError}</p>}
            <Input label="Current Password" type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
            <Input label="New Password" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
            <Input label="Confirm New Password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
            <Button type="submit" loading={pwSaving}>Change Password</Button>
          </Stack>
        </Card>
      </Stack>
    </>
  )
}
```

Replace the whole of `frontend/src/pages/account/ProfilePage.module.css` with:

```css
/* The page heading and tabs come from AccountLayout; the cards, forms and
   two-column rows are vcs-ui Card/Stack/Grid (ProfilePage.tsx). Only the
   card titles and status text need styling. */
.cardTitle {
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 500;
  letter-spacing: 0.01em;
  color: var(--text);
}

.emailNote {
  font-size: 0.8125rem;
  letter-spacing: 0.02em;
  color: var(--text-muted);
}

.error {
  font-size: 0.8125rem;
  letter-spacing: 0.02em;
  color: var(--danger);
}
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npx vitest run src/api/schemas/schemas.test.ts src/contexts/AuthContext.test.tsx src/pages/account/ProfilePage.test.tsx`
Expected: PASS — 17 tests (6 + 2 + 9), no `act()` warnings and no Zod errors in stderr.

- [ ] **Step 7: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  271 passed (271)`, `Test Files  55 passed (55)`; build succeeds.

- [ ] **Step 8: Update `CLAUDE.md`**

In "Backend patterns", at the end of the `account.py` bullet, after "…causes the frontend Zod `UserSchema` to reject the response.", add:

```
`GET/PUT /account/address` return the address without `user_id`, so `AddressSchema` must not require one.
```

In "Frontend patterns", add this bullet after the Wishlist hearts bullet:

```
- `AuthContext` exposes `updateUser(user)` alongside `login` / `register` / `logout`. A page that changes the signed-in customer's own details (the account `ProfilePage`) passes the API's response to it, so the account greeting and forms show the new values at once. Account pages report saves with a `useToast` toast and failures with an inline `role="alert"` message.
```

- [ ] **Step 9: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/api/schemas/account.ts frontend/src/api/schemas/schemas.test.ts frontend/src/types/index.ts \
  frontend/src/api/account.ts frontend/src/contexts/AuthContext.tsx frontend/src/contexts/AuthContext.test.tsx \
  frontend/src/pages/account/ProfilePage.tsx frontend/src/pages/account/ProfilePage.module.css \
  frontend/src/pages/account/ProfilePage.test.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: profile cards with save toasts, updateUser, and a fixed address contract

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 11: Phone on a signed-in enquiry (P2-29)

`EnquiryDrawer` sends a signed-in customer's profile phone. When that phone is empty the enquiry goes out with none, and the admin list cannot tell. Registration and the profile form both require a phone, so this only happens through the `/setup` owner path — production has 0 active users with an empty phone today. This is the safety net: when the sender has no phone on file, ask for one.

Guests are unchanged: they still enter Name, Email and Phone. A signed-in customer with a phone still sees none of the three.

**Files:**
- Modify: `frontend/src/components/brand/EnquiryDrawer.tsx`
- Test: `frontend/src/components/brand/EnquiryDrawer.test.tsx`
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes: `useAuth().user`; `submitEnquiry(payload)` — the payload shape is unchanged.
- Produces: nothing new; the drawer's props are unchanged.

- [ ] **Step 1: Write the failing tests**

In `frontend/src/components/brand/EnquiryDrawer.test.tsx`, add this constant after the `USER` constant:

```tsx
const USER_NO_PHONE: User = { ...USER, phone: '' }
```

In the existing test `sends a signed-in user's profile details with the selection`, after the line

```tsx
    expect(within(drawer).queryByRole('textbox', { name: /^Name/ })).not.toBeInTheDocument()
```

add:

```tsx
    expect(within(drawer).queryByRole('textbox', { name: /^Phone/ })).not.toBeInTheDocument()
```

Add this test after `asks guests for their name, email and phone`:

```tsx
  it('asks a signed-in customer with no phone on file for one', async () => {
    auth.user = USER_NO_PHONE
    mockSubmitEnquiry.mockResolvedValue({})
    const { user, drawer } = await openDrawer({ initialSize: 'M', initialColor: 'Blue' })
    expect(within(drawer).queryByRole('textbox', { name: /^Name/ })).not.toBeInTheDocument()
    expect(within(drawer).queryByRole('textbox', { name: /^Email/ })).not.toBeInTheDocument()
    await user.type(within(drawer).getByRole('textbox', { name: /^Phone/ }), '+39 333')
    await user.click(within(drawer).getByRole('button', { name: 'Send Enquiry' }))
    expect(await within(drawer).findByText(SENT)).toBeInTheDocument()
    expect(mockSubmitEnquiry).toHaveBeenCalledWith({
      name: 'Ada Lovelace', email: 'ada@example.com', phone: '+39 333',
      size: 'M', color: 'Blue', quantity: 1, message: '', product_id: 'p1',
    })
  })
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/components/brand/EnquiryDrawer.test.tsx`
Expected: FAIL — `asks a signed-in customer with no phone on file for one` cannot find a textbox named `Phone` (the drawer shows the phone field only to guests).

- [ ] **Step 3: Ask for a phone when the sender has none**

In `frontend/src/components/brand/EnquiryDrawer.tsx`, replace the guest fields block:

```tsx
          {!user && (
            <>
              <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
              <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <Input label="Phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
            </>
          )}
```

with:

```tsx
          {!user && (
            <>
              <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
              <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </>
          )}

          {/* Guests always type a phone; a signed-in customer only when their profile has none. */}
          {(!user || !user.phone) && (
            <Input label="Phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
          )}
```

and in `handleSubmit`, replace:

```tsx
        phone: user ? user.phone : phone,
```

with:

```tsx
        phone: user ? user.phone || phone : phone,
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/components/brand/EnquiryDrawer.test.tsx`
Expected: PASS — 11 tests.

- [ ] **Step 5: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  272 passed (272)`, `Test Files  55 passed (55)`; build succeeds.

- [ ] **Step 6: Update `CLAUDE.md`**

In "Frontend patterns", at the end of the Drawers bullet, add:

```
`EnquiryDrawer` asks for a phone whenever the sender has none on file — every guest, and a signed-in customer whose profile phone is empty — and sends `user.phone || phone`.
```

- [ ] **Step 7: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/components/brand/EnquiryDrawer.tsx frontend/src/components/brand/EnquiryDrawer.test.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: ask for a phone when a signed-in customer has none on file

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

## Controller checks

These are the controller's own steps, run after Task 11 in the shared browser session against the already-running dev servers (Vite `http://localhost:5173`, FastAPI `http://localhost:8000`). Never start, stop or restart them. Every check is read-only: **no form is ever submitted**, because the dev backend uses the production database. Each page is checked at 390, 768 and 1440 px with the console cleared first, and a check fails if any value differs from the expected one — report it, never edit the expectation.

- [ ] **C1: The auth pages as a guest**

Visit, at each width: `/auth/login`, `/auth/register`, `/auth/forgot-password`, `/auth/confirm-email?token=not-a-real-token` and `/auth/confirm-email?resend=1&email=someone%40example.com`.

Expected:
- From 768 px the brand panel shows the featured product's image under the night overlay, with the inverted logo, the Cormorant headline and the page's own subtitle; below 768 px it is a slim night bar with the logo only, and no image.
- The form column is at most 24 rem wide, the page never scrolls sideways, and the "Back to store" link goes to `/`.
- `/auth/confirm-email?token=not-a-real-token` shows `Invalid link`; `?resend=1&email=…` shows `Resend confirmation` with the email pre-filled, and the network panel shows **no** request to `/auth/confirm-email`.
- The console is clean (no errors, no warnings) on every page.

- [ ] **C2: The storefront changes from Tasks 2–3**

At 1440 px on `/shop`: hovering a product card swaps to its second image. On a product page: the breadcrumb reads `Shop / <category> / <product>`, and "You may also like" renders with products from the same category. At 390 px the product page still shows the gallery with no sideways scroll.

Expected: all present, console clean. (Tasks 2 and 3 already checked the API responses themselves.)

- [ ] **C3: Guest account routes, then the return after sign-in (M4)**

While signed out: `/account` and `/account/nope` both land on `/auth/login`. Then go to a product page and click its wishlist heart: it also lands on `/auth/login`.

Ask the owner to sign in on that page themselves — never type a password, and never use their credentials.

Expected after they sign in: the browser returns to the product page it came from, not `/account`. That is M4 end to end, and it leaves the session C4 needs.

- [ ] **C4: The account area, signed in (batched, read-only)**

With the session from C3, at each width, visit `/account`, `/account/orders`, `/account/wishlist`, `/account/profile` and `/account/nope`. **Do not submit any form**: no save, no password change, no wishlist removal.

Expected:
- Every page shows `My Account` once, with the four tabs; the current tab carries `aria-current="page"`; the tabs scroll rather than wrap at 390 px.
- Overview: `Welcome back, <first name>` and the three card links.
- Enquiries: the owner's 3 real enquiries, each with its product photo, a product link to `/shop/<slug>`, a date like `5 Mar 2026`, size, colour, quantity and an `Accepted` badge.
- Read the computed `color` and `background-color` of one badge and confirm the contrast is ≥ 4.5:1 (the plan's computed value is 4.79:1 for success).
- Wishlist: the empty state with `Explore the collection` → `/shop`, and the network panel shows `GET /account/wishlist` returning `200` with `[]`.
- Profile: the three Parchment cards, with the saved address filled in if the owner has one, and **no** Zod error in the console (that was the address contract bug).
- `/account/nope`: the not-found page, with `This page has moved on` as the only h1 and no account tabs.
- The console is clean on every page.

- [ ] **C5: The final gate**

Run, from `frontend/`: `npx vitest run` → `Tests  272 passed (272)`, `Test Files  55 passed (55)`, with no `act()` warnings and no output beyond the pre-existing React Router notices; then `npm run build` → succeeds.

Run, from the repo root: `pytest` → `1 failed, 29 passed, 93 skipped` (the failure is the known `test_thumbnail_is_300x300`), and `pytest -m no_db` → passes.

Run: `git log --oneline 5d00e07..HEAD` → 11 commits, one per task, each ending with the two trailer lines; `git status --short` → clean apart from the untracked `frontend/CLAUDE.md` and `frontend/src/pages/admin/CLAUDE.md`; `git branch --show-current` → `feat/atelier-redesign`.

---

## Plan 3 done when

- [ ] All 11 tasks are committed on `feat/atelier-redesign`, and nothing was committed to `main`.
- [ ] `npx vitest run` gives `Tests  272 passed (272)` and `Test Files  55 passed (55)`, with pristine output.
- [ ] `npm run build` passes.
- [ ] `pytest` gives `1 failed, 29 passed, 93 skipped`, the failure being the known `test_thumbnail_is_300x300`.
- [ ] The four backend changes are additive: no existing field was renamed, retyped or removed, and no migration was added.
- [ ] Auth: the four pages use the new shell; Login returns the customer to where they came from; Register's "Resend confirmation" link reaches a working resend form.
- [ ] Account: the four routes render inside `AccountLayout` with linked tabs; unknown `/account/*` paths send guests to sign in first.
- [ ] Enquiries show the product photo, name link, date, size, colour, quantity and status; the wishlist works end to end; the profile saves show toasts and the address loads and saves.
- [ ] A signed-in customer without a phone is asked for one before an enquiry goes out.
- [ ] `CLAUDE.md` describes the auth shell, the account layout, `updateUser`, the address contract, `ProductGrid.renderAction` and the four backend changes.
- [ ] Controller checks C1–C5 all passed, and no browser check ever sent a write to the production database.
- [ ] Plans 4 (admin) and 5 (cleanup + release) are still to come; this branch is not merged yet.
