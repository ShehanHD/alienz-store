# Atelier Redesign — Design Spec

**Date:** 2026-09-11
**Branch:** `feat/atelier-redesign`
**Status:** Approved in brainstorming, awaiting written-spec review

## Summary

A complete UI redesign of The Alienz — storefront, auth, customer account and admin — in one release, built on `@shehandon/vcs-ui` 0.31.1. The look is "Atelier Ivory": warm ivory, espresso type, Cormorant headlines, champagne-gold ornament, square corners. The work is frontend-only except for four small additive backend changes (§7).

## Decisions

| # | Decision | Choice |
|---|---|---|
| 1 | Scope and order | Everything in one pass (storefront, auth, account, admin), one release |
| 2 | Visual direction | A — Atelier Ivory |
| 3 | Home page layout | 2 — Editorial Split |
| 4 | Product page layout | 2 — Main image + thumbnails |
| 5 | Admin look | B — Branded workspace (brand colours, sans titles, compact density) |
| 6 | Implementation approach | 1 — Brand layer on vcs-ui (theme tokens + shared brand components) |
| 7 | Customer enquiry cards | With product photo and name (requires the additive backend change in §7) |

## Goals

- Modern, luxurious, consistent look across every page.
- One source of truth for the look (`theme.css` + brand components); pages become thin compositions.
- Every text colour meets WCAG AA (≥ 4.5:1).
- No behaviour regressions: existing validation, routes, URL parameters and API contracts stay the same.

## Non-goals

- No new features beyond those listed (no cart/checkout, no sorting on the shop).
- No changes to the vcs-ui library itself.
- No database schema changes.
- Content fixes (product names containing admin notes such as "( Price, Size, Materiel)"), `npm audit` findings, the outdated `test_thumbnail_is_300x300` backend test and a local test-database setup are out of scope.

---

## 1. Visual system

### 1.1 Palette

| Token | Hex | Use | Contrast on Ivory |
|---|---|---|---|
| Ivory | `#F4F1EA` | Page background | — |
| Parchment | `#FBF9F4` | Panels, drawers, cards | — |
| Sand | `#D9CFBD` | Borders, hairlines | decorative |
| Stone | `#6B6258` | Secondary text | 5.30:1 (5.68:1 on Parchment) |
| Espresso | `#1A1714` | Primary text, primary button, vcs-ui accent | 15.82:1 |
| Espresso Night | `#171411` | Footer, auth brand panel, admin sidebar | — |
| Cream | `#EDE6D8` | Text on Espresso Night | 14.77:1 on Night |
| Champagne | `#A8864F` | Decorative lines and headings ≥ 1.5rem only | 3.01:1 — never small text |
| Bronze | `#7A5F30` | Prices, small labels, text links | 5.31:1 (5.69:1 on Parchment) |
| Gold on Night | `#C9AD78` | Small labels on dark surfaces | 8.50:1 on Night |

Ratios were computed with the WCAG 2.x relative-luminance formula.

### 1.2 Typography

- Display: **Cormorant** (500; italic 400 for accent words). Text/UI: **Urbanist** (300–600). Both already loaded in `index.html`.
- Scale (rem only): display `3.25rem` desktop / `2.25rem` mobile; h1 `2.5rem`; h2 `2rem`; h3 `1.5rem`; body `1rem` (line-height 1.65); small `0.8125rem`; label `0.6875rem`, uppercase, `letter-spacing: 0.22em`.
- Admin page titles use Urbanist 600 (decision 5), not Cormorant.

### 1.3 Shape, density, motion

- Square corners everywhere (`--radius-base: 0px`, as today).
- Density: storefront, auth and account `comfy`; admin `compact` (vcs-ui `data-density` on the admin shell root).
- Motion: 200–400 ms opacity/transform transitions; product image hover zoom `scale(1.03)`; all disabled under `prefers-reduced-motion` (existing rule in `global.css`).

### 1.4 Buttons

- Primary: solid Espresso, Ivory text, uppercase label `0.6875rem`, `letter-spacing: 0.24em`.
- Secondary: 1px Espresso outline.
- Tertiary: text link with a 1px Champagne underline.

### 1.5 Logo

`frontend/public/logo.png` (black wordmark, transparent). On dark surfaces it is inverted with `filter: invert(1)` — unchanged from today.

---

## 2. Architecture

### 2.1 Theme layer

- `main.tsx`: `applySkin({ skin: 'gilded', mode: 'light', accent: '#1A1714' })`. The accent is Espresso so vcs-ui primary buttons and focus rings render espresso. The stale `SkinName` workaround (`setAttribute('data-skin', …)` and its comment) is removed — 0.31.1's `SkinName` type includes all shipped skins.
- New `frontend/src/styles/theme.css` (imported after `@shehandon/vcs-ui/style.css`, before `global.css`) overrides vcs-ui semantic tokens at a higher specificity than vcs-ui's semantic-token rules (`:root,[data-mode=light]` and `[data-mode=dark]`, both 0,1,0), using (`:root[data-skin='gilded']`, plus `[data-mode='dark']` scopes for dark surfaces):
  - Light: `--bg` Ivory, `--bg-subtle`/`--surface` Parchment, `--border` Sand, `--border-strong` `#BFB29B`, `--text` Espresso, `--text-muted` Stone, `--text-subtle` Stone.
  - Dark (`data-mode='dark'`): `--bg` Espresso Night, `--text` Cream, `--text-muted` Gold on Night, `--border` `#2A2622`.
  - Fonts: `--font-display` Cormorant, `--font-sans` Urbanist (moved from `global.css`).
  - Brand-only tokens: `--brand-champagne`, `--brand-bronze`, `--brand-night`, `--brand-cream`.
- `global.css` keeps the reset, base typography and reduced-motion rule; font tokens move to `theme.css`.

### 2.2 Brand components — `frontend/src/components/brand/`

Each component has one job, typed `readonly` props, named exports, theme tokens only (no hard-coded colours), and a test.

| Component | Purpose | Built from |
|---|---|---|
| `SiteHeader` | Category links (categories with `show_in_navbar`, by `sort_order`) + "Shop" left, centred logo, Account + Wishlist right; `MobileMenu` below `md` | `Navbar`, `MobileMenu` |
| `SiteFooter` | Espresso Night footer: inverted logo, navigation, contact details, message form | `Box`, `Grid`, `Stack`, `Input`, `Textarea`, `Button` |
| `EditorialHero` | Split hero: image, kicker, headline with italic accent, CTA | `Grid`, `AspectRatio`, `Button` |
| `CategoryTile` | Large image + serif label linking to `/shop?category=<slug>` | `AspectRatio`, `Link` |
| `SectionHeader` | Serif section title + optional "View all" link | `Stack`, `Link` |
| `ProductCard` (+ `ProductCardSkeleton`) | 3:4 image, hover swap to second image + zoom, serif name, Bronze price, wishlist heart | `Card`, `AspectRatio`, `Skeleton` |
| `ProductGrid` | Responsive grid (4 / 2 columns); places the "See more" tile so it always shares a row with at least one product | `Grid` |
| `ProductGallery` | Main image + thumbnail strip; swipe on mobile | `AspectRatio` |
| `EnquiryDrawer` | Right-side drawer: size, colour (pre-filled), quantity, message; submits via `submitEnquiry` | `Drawer`, `Chips`, `NumberInput`, `Textarea`, `Button` |
| `FilterDrawer` | Shop filters (category, price range, colours, sizes) with Apply / Clear; reads and writes URL search params | `Drawer`, `Chips`, `Slider`, `Button` |
| `PageHeader` | Breadcrumb + serif title for content pages | `Breadcrumb` |
| `AccountLayout` | "My Account" header + tabs (Overview, Enquiries, Wishlist, Profile) wrapping the account routes | `Tabs`, `PageHeader`, `Outlet` |
| `AdminListPage` | Admin page template: header, primary action, `DataGrid`, `EmptyState` | `DataGrid`, `EmptyState`, `Button` |
| `SortableList` | Admin ordered lists styled like the grid; drag handle, inline add/edit; uses existing `useDragSort` + `PATCH …/reorder` | `useDragSort`, `Input`, `Button` |

`SortableList` exists because vcs-ui `DataGrid` has no row reordering (`reorderable` is a column-definition option).

### 2.3 Removed

`components/layout/Navbar.tsx`, `components/layout/Footer.tsx`, `components/ui/ImageGallery.tsx`, `components/ui/Chip.tsx`, and every `.module.css` file left unreferenced after the page rewrites.

---

## 3. Storefront pages

### 3.1 Home (Editorial Split)

1. `EditorialHero`: image = primary image of the first featured product, falling back to the newest product; kicker "New Season"; headline "Quiet Luxury, *Made to Move*"; CTA "Shop the edit" → `/shop`. Copy is static.
2. `CategoryTile` for each category with `show_in_navbar = true`, ordered by `sort_order`; image = primary image of the newest product in that category (one `getProducts({ category, page_size: 1 })` call per category, run in parallel).
3. Featured: `SectionHeader` + `ProductGrid` of up to 7 featured products + "See more" tile.
4. Brand statement: one centred Cormorant italic line — "Designed for those who move differently."
5. `CollaboratorsSection`, restyled.

Loading shows skeletons; a section with no data is hidden.

### 3.2 Shop

- `PageHeader` (breadcrumb "Shop / <category>"), result count, "Filter" button with active-filter count.
- `FilterDrawer` replaces the custom popover. URL parameters are unchanged: `category`, `min_price`, `max_price`, `color`, `size`, `page`.
- `ProductGrid`, 12 per page, `Pagination`.
- No results: `EmptyState` "No pieces match" with a "Clear filters" action.

### 3.3 Product detail (main image + thumbnails)

- `Breadcrumb`, `ProductGallery`, title, Bronze price, colour swatches, size `Chips`.
- "Enquire about this piece" opens `EnquiryDrawer` pre-filled with the selected size and colour. Existing validation is kept: size required when the product has sizes; colour required when it has colours.
- Wishlist button; `Accordion` (Description, Details, Fit & Material); "You may also like" — 4 products from the same category.

### 3.4 Contact

`PageHeader`, two columns: contact details (phone, email, Instagram, TikTok) left; form on a Parchment card right. Same `submitEnquiry` call as today.

### 3.5 Maintenance

Full-screen Ivory, logo, Cormorant message.

### 3.6 Not found (new)

Catch-all route `*` inside `PublicLayout`: logo, "This page has moved on", button to `/shop`.

### 3.7 Responsive

Single column below `md`; drawers use `fullScreen` below `md`; `SiteHeader` collapses to `MobileMenu`.

---

## 4. Auth and account

### 4.1 Auth (`AuthLayout` restyled)

- Left panel: first featured product image under an Espresso Night overlay, inverted logo, Cormorant headline, per-page subtitle. Below `md` it collapses to a slim header with the logo.
- Right panel: Ivory, form max-width `24rem`, vcs-ui `Input` / `Button`.
- Login, Register (first/last name side by side), Forgot password, Confirm email (confirmed / expired / invalid as centred `EmptyState`-style messages). All validation and flows unchanged.

### 4.2 Account (`AccountLayout`)

- Tabs: Overview `/account`, Enquiries `/account/orders`, Wishlist `/account/wishlist`, Profile `/account/profile`. Routes unchanged; `AccountLayout` becomes a layout route inside `RequireAuth`.
- Overview: "Welcome back, {first name}" and three `Card` links.
- Enquiries: one `Card` per enquiry — product thumbnail and name (linking to `/shop/<slug>`), date, size, colour, message excerpt, status `Badge` (new, read, accepted, rejected). Empty: `EmptyState` "Explore the collection".
- Wishlist: `ProductGrid` of saved products with a remove action; `EmptyState` when empty.
- Profile: three Parchment cards — Personal details, Delivery address, Change password — each with its own Save and a success toast.

---

## 5. Admin (branded workspace)

- Shell: existing `AppShell` + Espresso Night `Sidebar`, inverted logo, `data-density="compact"`. Navigation grouped: **Catalogue** (Products, Categories, Attributes, Colours & Sizes), **Customers** (Enquiries with new-count badge, Clients), **Brand** (Collaborators), **Settings** (owner only).
- Dashboard: four `Stat` cards (active/max products, new enquiries, new clients 30 days with trend, storage quota), enquiries-by-status `PieChart`, 14-day `BarChart`, recent enquiries list. Uses the existing `/admin/dashboard` response.
- `AdminListPage` + `DataGrid`:
  - Products — thumbnail, name, category, price, Active/Featured badges; search, sort, pagination; row click → edit; primary action "New product".
  - Enquiries — product thumbnail + name, customer, size/colour, status badge, date; row click opens a `Drawer` with the full message and status actions via `updateEnquiryStatus`.
  - Clients — same pattern.
- `SortableList`: Categories; Attributes (one tab per type: model, fit, material, accessory style); Colours & Sizes (two lists side by side); Collaborators.
- Forms: `ProductFormPage` and `SettingsPage` as sectioned Parchment cards (product: Details, Pricing & variants, Images, Visibility) with a sticky save bar; `ImageUploader` restyled.

---

## 6. Data flow and error handling

- All API calls stay in `frontend/src/api/*` and keep parsing responses with Zod schemas.
- Loading: `Skeleton` / `ProductCardSkeleton`; no layout shift.
- Empty: `EmptyState` with a next action.
- Errors: inline message in forms and drawers; toast for background actions; raw API errors are never shown.
- `EnquiryDrawer` and `FilterDrawer` close on Esc and backdrop click; focus returns to the trigger.

## 7. Backend changes (additive only)

Four small changes. Existing fields keep their names and types; new fields are nullable, or omitted when there is no value; no migrations. (Amended in Plan 3: this section originally listed only 7.1. The Plan 2 reviews found 7.2 and 7.3; Plan 3 preparation found the 7.4 bug.)

### 7.1 Customer enquiries — `GET /account/enquiries` (`api/routers/account.py`)

Adds the product's name, slug and thumbnail, plus the enquiry's quantity and rejection reason:

```sql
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
```

- The product fields are null for a general enquiry and for a deleted product. The thumbnail is the product's primary image, at thumbnail size, so the customer sees the same image as on the product card.
- Frontend: `EnquirySchema` already has these fields (`.nullable().default(null)`), plus `quantity` and `rejection_reason`, so the schema doesn't change.

### 7.2 Second image in product lists — `GET /products` (`api/routers/products.py`)

Each list item now also carries the product's first non-primary image (lowest `sort_order`), after the primary one. This lets product cards swap to a second image on hover (§2.2). `_normalise_product_row` builds it. The admin list doesn't change.

### 7.3 Category on the product detail — `GET /products/{slug}`

Adds `category` `{ id, name, slug, sort_order, show_in_navbar }`, taken from the product's primary category. The key is omitted when the product has no category, because the frontend schema treats it as optional. This brings back the category breadcrumb and "You may also like" (§3.3).

### 7.4 Wishlist contract — `GET /account/wishlist` and the add call (pre-existing bug)

The wishlist has never worked with real data, for two reasons:
- The frontend posts additions to `/account/wishlist`, but the backend route is `POST /account/wishlist/{product_id}`.
- The list returns flat rows, which the frontend schema rejects.

The fix:
- The list keeps its flat fields and adds `user_id`, `created_at` and a nested `product` (the same shape as `GET /products` list items).
- The frontend posts to `/account/wishlist/{product_id}`.

## 8. Testing

- Phase 0: fix the 4 failing tests (stale Spinner test id in `guards.test.tsx`, missing `ToastProvider` in `ProductsPage.test.tsx`, missing `getProductFilters` mock in `ShopPage.test.tsx`) so the suite is green before redesign work.
- Brand components are built test-first (Vitest + Testing Library + user-event). Required behaviours: `ProductGrid` never leaves "See more" alone on a row; `EnquiryDrawer` blocks submit without required size/colour; `FilterDrawer` writes URL params on Apply and clears them on Clear; `SortableList` calls the reorder endpoint with the new order; `AccountLayout` tabs link to the four routes.
- Page tests are updated as each page is rebuilt.
- Backend: pytests for each §7 change. DB-backed tests run only where the local `clothing_test` database is reachable and are skipped otherwise. The pure row-shaping helpers have `no_db` unit tests, which always run. Each query is also checked read-only against production.
- Each page is checked in Chrome at 390, 768 and 1440 px with a clean console; `npm run build` (tsc + vite) must pass.

## 9. Rollout and rollback

- Commits per phase on `feat/atelier-redesign`: 0 green baseline (+ vcs-ui 0.31.1) → 1 theme + brand components → 2 storefront → 3 auth + account → 4 admin → 5 cleanup + docs.
- Release once: merge to `main` (Vercel deploys the additive backend changes), build the frontend, zip `dist/`, owner uploads to Hostinger `public_html`, live verification.
- Rollback: re-upload `~/Downloads/alienz-frontend-913a351.zip`; the backend changes are additive and need no rollback.

## 10. Cleanup and documentation

- Delete the components and CSS modules listed in §2.3.
- Update `CLAUDE.md`: remove references to `styles/variables.css`, the custom Spinner and `ToastContext`; document `theme.css`, the brand tokens and `components/brand/`.

## Risks

- **No vcs-ui changelog** for 0.11 → 0.31: mitigated by `tsc`, the test suite and per-page visual checks.
- **Token specificity:** `theme.css` must out-rank vcs-ui's semantic-token selectors (`:root,[data-mode=light]`, `[data-mode=dark]`, specificity 0,1,0) or vcs-ui values win; verified in Plan 1 by inspecting computed styles.
- **Accent contrast:** vcs-ui derives the accent foreground; with accent Espresso the button text must resolve to a light colour — verified in phase 1 via computed styles.
- **Accent on dark surfaces (decided in Plan 2, D1):** vcs-ui's generic `[data-mode=dark]` rule resets the accent to taupe `hsl(25 10% 72%)`. `theme.css` overrides it in `:root[data-skin='gilded'] [data-mode='dark']` with Champagne (`--accent-h: 37; --accent-s: 36%; --accent-l: 48%`, hover `hsl(37 36% 56%)`, active `hsl(37 36% 40%)`) and Espresso text (`--accent-fg: #1A1714`, ≈ 5.26:1), so primary buttons on the footer, auth brand panel and admin sidebar are champagne with espresso labels. Plan 2 also resets the gilded skin's gold `--accent-gradient`, `--glow` and `--bg-image` so buttons stay flat.
