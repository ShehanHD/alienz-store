# Atelier Redesign — Plan 2: Storefront

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild every public storefront page (Home, Shop, Product detail, Contact, Maintenance, the new Not-found page) and the site header/footer on the Atelier Ivory brand layer, with the spec's brand components, without changing any route, URL parameter or API contract.

**Architecture:** New brand components in `frontend/src/components/brand/` compose vcs-ui 0.31.1 primitives; pages become thin compositions of them. Components are built test-first, then each page is swapped over in its own task so the app builds and the suite stays green after every task. The only theme change is the dark-surface accent (decision D1) in `styles/theme.css`.

**Tech Stack:** React 18 + TypeScript (strict), Vite, `@shehandon/vcs-ui` 0.31.1, react-router-dom 6.30, zod 3.25, lucide-react, CSS Modules, Vitest 4 + Testing Library + user-event + jsdom.

**Spec:** `docs/superpowers/specs/2026-09-11-atelier-redesign-design.md` (§1.4 buttons, §2.2 storefront components, §3.1–§3.7 storefront pages, §6 data flow, §8 testing).

**This is Plan 2 of 5.** Plan 1 (foundation) is merged into this branch. Plans 3 (auth + account + backend enquiry change), 4 (admin) and 5 (cleanup + release) are written when their phase starts.

**Starting point:** branch `feat/atelier-redesign` at `1715bf1`. `npx vitest run` → `Tests  65 passed (65)`, `Test Files  19 passed (19)`; `npm run build` succeeds.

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
- Tests first for every behaviour; run with `npx vitest run <path>` from `frontend/`.
- Every commit message ends with:
  ```
  Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
  ```
- `CLAUDE.md` must stay in sync with every change (project rule).
- **D1 Dark-surface accent:** on dark surfaces (`data-mode="dark"`) the accent is Champagne with Espresso text: `--accent-h: 37; --accent-s: 36%; --accent-l: 48%; --accent-hover: hsl(37 36% 56%); --accent-active: hsl(37 36% 40%); --accent-fg: #1A1714;` (Espresso on Champagne ≈ 5.26:1). Implemented in Task 3.
- **D2 Frontend only.** No backend, API, schema or database changes. Only existing functions in `frontend/src/api/*` are called.
- **D3 Preserve behaviour.** Every behaviour in the "Behaviour inventory" below keeps working; the task that moves a behaviour tests it.
- **D4 No dead code.** The task that replaces a component deletes the old component, its CSS module and its tests in the same task and updates every import.
- **D5 Tests.** Vitest + Testing Library + user-event + jsdom. Mock API modules with `vi.mock`; wrap components that use vcs-ui `useToast` in vcs-ui `ToastProvider`, routing components in `MemoryRouter`. Page tests are updated, not deleted, unless their subject is deleted. Test output must be pristine: no `act()` warnings, no jsdom "Not implemented" errors. (The React Router v7 future-flag notices printed once per file are pre-existing, are neither, and are left to Plan 5.) The suite stays green after every task; each task states the exact expected count.
- **D6 Verify, don't assume.** Every vcs-ui behaviour relied on below was verified in throwaway spikes (deleted); see "Verified vcs-ui behaviour".
- **D7 Browser checks are controller steps.** Steps marked "(controller)" run in the shared browser session against the already-running dev servers (Vite `http://localhost:5173`, FastAPI `http://localhost:8000`). Never start, stop or restart them. If a value differs from the expected one, stop and report — do not edit the expected value.
- **D8 "See more" never alone.** `ProductGrid` shows only an odd number of products beside the "See more" tile, so the tile always shares a row at 2 and 4 columns (Task 6).
- **D9 Copy (verbatim).** Hero kicker `New Season`; headline `Quiet Luxury, ` + italic `Made to Move`; hero CTA `Shop the edit` → `/shop`; brand statement `Designed for those who move differently.`; Not-found heading `This page has moved on` with a button to `/shop`; product-page CTA `Enquire about this piece`.
- **D10** Product, category, colour and collaborator names are data: render them exactly as received — no `text-transform`, no string changes.
- **Async test hygiene:** a test that renders a component which fetches must let every mocked request settle inside `act()` before it ends — either `await screen.findBy…` on the final state, or `await settle()` from `frontend/src/test-utils.ts` (Task 2). Verified: `settle()` flushes chained effects (fetch → state → dependent effect → fetch) with no warnings.

## Verified vcs-ui behaviour

Each fact below was checked in a throwaway Vitest spike under `frontend/src/__spike__/` (deleted before this plan was saved). Tasks that depend on a fact repeat it in their intro.

| Component | Verified fact |
|---|---|
| `Drawer` | Renders into `document.body` only while open: `role="dialog"`, `aria-modal="true"`, `aria-label` = `title`, the title as `<h2>`, a close button named `Close`, the `footer` below the body. Esc, the Close button and a backdrop click (`data-testid="drawer-backdrop"`) all call `onClose`; the panel unmounts after its slide animation — `await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())` waits for it with no `act()` warning. `fullScreen` adds the class `_panel--full_…` (inset 0, 100% × 100%). The forwarded `ref` points at the `role="dialog"` panel (`tabIndex=-1`). **It never moves focus into the panel and never returns focus to the trigger** (after a backdrop click focus falls to `<body>`). |
| `useDrawerFocus` (Task 9) | Focusing the panel inside `requestAnimationFrame` after `open` becomes true, and focusing the previously active element in the effect cleanup, moves focus into the dialog on open and back to the trigger after Esc, Close and backdrop click. A synchronous `panelRef.current.focus()` in the effect does not work (the ref is still null). |
| `Chips` | `mode="single"`: `role="radiogroup"` with `aria-label`, each option a `<button role="radio" aria-checked>`; clicking the selected radio does **not** call `onChange` (no deselect). `mode="multiple"`: `role="group"` with `aria-label`, each option a `<button aria-pressed>`; clicking toggles and calls `onChange` with the full new array. Options may be strings or `{ value, label }`; there is no icon/swatch slot. |
| `Slider` | Single value only — no range API. `<input type="range">` (`role="slider"`) labelled by `label`; `onChange(value: number)`; `fireEvent.change(slider, { target: { value: '200' } })` calls `onChange(200)`. |
| `NumberInput` | `layout="flanking"` renders buttons `Decrement` / `Increment` around a `spinbutton` that takes `aria-label`; `Increment` calls `onChange(value + step)`. |
| `Pagination` | Buttons named `Page N` (current one `aria-current="page"`), plus `First page`, `Previous page`, `Next page`, `Last page`; clicking `Page 2` calls `onChange(2)`. |
| `Accordion` | Works uncontrolled (`type="multiple"`, no `value`). Each trigger is a `<button aria-expanded>` in an `<h3>`; collapsed panels stay in the DOM with `hidden` (text queries still find their content; role queries need `{ hidden: true }`). |
| `EmptyState` | `title` renders as a `<p>` (not a heading), `description` as a `<div>`, `action` inside an actions `<div>`. |
| `Card` | Root `<div class="_card _card--outline …">`; `padding="none"` supported. `href` renders a plain `<a>` (would reload the SPA — not used). |
| `AspectRatio` | `<div style="--aspect-ratio: 3 / 4">` wrapping its children. |
| `Skeleton` | `<div aria-hidden="true">`. |
| `Grid` | Responsive columns become CSS variables (`--grid-cols-base: repeat(2, minmax(0, 1fr)); --grid-cols-md: …`); breakpoints are `sm` 640, `md` 768, `lg` 1024, `xl` 1280 px. |
| `Navbar` | Renders `<header>` containing, in order, the `Nav` (`<nav>`, accepts HTML attributes), the `Brand` `<div>`, and the `Actions` `<div>`. `Nav` items with `active: true` get `aria-current="page"`; `Navbar.Link asChild active` puts `aria-current="page"` on the child `<Link>`; `Navbar.Link` without `asChild` renders a `<button>`. `Navbar.Toggle` is a button named `Open menu` whose display is `var(--vcs-navbar-toggle-display, inline-flex)`. Root is `display: flex`. |
| `MobileMenu` | A left `Drawer` labelled by `title` (`role="dialog"`, name `Menu`); children render in its body; accepts `fullScreen`. |
| `Button` | Merges `className` onto its own classes (`_btn _btn--<variant>_… _btn--md_…`); with `href` it renders `<a href>` and still calls `onClick` (so `preventDefault()` works, no jsdom navigation error); `loading` sets `disabled` + `aria-busy="true"`. |
| `useToast` | Inside `ToastProvider`, `toast({ title, variant: 'danger' })` renders the title text (findable with `findByText`). |
| jsdom | `window.matchMedia` is **undefined**; React touch events work (`fireEvent.touchStart(el, { touches: [{ clientX: 300 }] })`, `fireEvent.touchEnd(el, { changedTouches: [{ clientX: 200 }] })`). |
| Vitest CSS Modules | Class names are hashed (`styles.header === '_header_eee25f'`) and any key returns a value — never assert on our own module class names. vcs-ui's prebuilt class names are stable strings (`_btn--outline_kj2kk_106`), so tests may match their `_btn--<variant>_` / `_panel--full_` prefixes. |
| Theme CSS | The footer carries only `data-mode="dark"`, so vcs-ui's compound `[data-skin=gilded][data-mode=dark]` rule never matches it; vcs-ui's generic `[data-mode=dark]{--accent-h:25;--accent-s:10%;--accent-l:72%;--accent-hover:…;--accent-active:…;--accent-fg:…}` (0,1,0) does. `theme.css`'s `:root[data-skin='gilded'] [data-mode='dark']` (0,3,0) out-ranks it, and vcs-ui's dark `--accent` is `hsl(var(--accent-h) var(--accent-s) var(--accent-l))`, so overriding the three components re-derives the accent. |

## Behaviour inventory (D3)

| Behaviour today | Where it lives now | Moved/kept by | Covered by |
|---|---|---|---|
| Routes `/`, `/shop`, `/shop/:slug`, `/contact` inside `PublicLayout`; `/account/*` inside `RequireAuth`; `/maintenance`, `/auth/*` standalone; `/admin/*` inside `RequireAdmin`/`RequireOwner` | `App.tsx` | unchanged; Task 15 adds `*` → Not found inside `PublicLayout` | `App.test.tsx` (Tasks 8, 15) |
| Header: one link per category with `show_in_navbar`, to `/shop?category=<slug>`, active when on that category; logo → `/` | `layout/Navbar.tsx` | `SiteHeader` (Task 2) | `SiteHeader.test.tsx` |
| Header auth links: guests see Login; signed-in users see Account (active on `/account`) and Logout (asks "Log out of your account?" first); admin/owner also see Admin (active on `/admin*`) | `layout/Navbar.tsx` | `SiteHeader` (Task 2) | `SiteHeader.test.tsx` |
| Mobile menu with the same links; closes on navigation | `layout/Navbar.tsx` | `SiteHeader` (Task 2) | `SiteHeader.test.tsx` |
| Footer: Shop and Contact links; `tel:` and `mailto:` links; Instagram and TikTok links in a new tab; message form → `submitEnquiry({ name, email, phone: '', message })`, success text "Message sent — we'll be in touch." and cleared fields, error text "Failed to send. Please try again." | `layout/Footer.tsx` | `SiteFooter` (Task 3) | `SiteFooter.test.tsx` |
| Maintenance page at `/maintenance` ("We'll be back soon", "The store is temporarily down for maintenance."). There is no frontend redirect to it today; none is added. | `MaintenancePage.tsx` | restyled (Task 15) | `MaintenancePage.test.tsx` |
| Collaborators: featured cards, person strip, logo strip, all Instagram links in a new tab; hidden when there are none | `ui/CollaboratorsSection.tsx` | restyled (Task 8) | `CollaboratorsSection.test.tsx` |
| Wishlist: `/account/wishlist` loads the list, removes an item after a confirm dialog, shows empty/error states. No storefront page adds to the wishlist today. | `account/WishlistPage.tsx` | unchanged except the `ProductCard` import (Task 5, which passes `showWishlist={false}` so the page looks and behaves as today) | existing `WishlistPage.test.tsx` |
| Home: featured products (`featured: true`) plus a "See more" tile → `/shop` that never sits alone on a row | `HomePage.tsx` | `HomePage` + `ProductGrid` (Tasks 6, 8) | `ProductGrid.test.tsx`, `HomePage.test.tsx` |
| Shop URL parameters `category`, `min_price`, `max_price`, `color` (comma list), `size` (comma list), `page`; Apply writes the filters and drops `page`; Clear removes every parameter; pagination keeps the filters; 12 per page; "Failed to load products. Please try again." | `ShopPage.tsx` | `shopFilters.ts`, `FilterDrawer`, `ShopPage` (Tasks 10, 11) | `shopFilters.test.ts`, `FilterDrawer.test.tsx`, `ShopPage.test.tsx` |
| Product detail: `getProduct(slug)`; "Product not found." on failure; Back returns to the previous page (or `/shop` on a fresh load); attribute groups Category / Materials / Fits / Models / Style shown only when non-empty; related products from the same category | `ProductDetailPage.tsx` | `ProductDetailPage` (Task 14) | `ProductDetailPage.test.tsx` |
| Enquiry: "Please select a size." when the product has sizes and none is chosen; "Please select a colour." when it has colours and none is chosen; guests enter Name, Email, Phone; signed-in users send their profile name/email/phone; quantity min 1; optional message; payload `{ name, email, phone, size, color, quantity, message, product_id }`; success "Enquiry sent! We'll be in touch."; error "Failed to send enquiry. Please try again." | `ProductDetailPage.tsx` | `EnquiryDrawer` (Task 13) | `EnquiryDrawer.test.tsx` |
| Contact: `submitEnquiry({ name, email, phone: '', message })`; "Thanks! We'll be in touch."; "Failed to send. Please try again." | `ContactPage.tsx` | `ContactPage` (Task 15) | `ContactPage.test.tsx` |

**Pre-existing issues this plan fixes on the way:** the mobile menu toggle is hidden at every width (`Navbar.module.css` sets `--vcs-navbar-toggle-display: none` unconditionally) — Task 2; the gilded skin's gold `--accent-gradient`, `--glow` and `--bg-image` still paint over the brand (a gold gradient `background-image` on every primary button — Plan 1's check only read `backgroundColor`) — Task 3; `App.test.tsx` prints `act()` warnings from `HomePage` and `AuthProvider` — Task 8; `ShopPage` calls `getCategories()` without handling a rejection — Task 11; `ProductDetailPage.test.tsx` mocks `getProducts` with a wrong shape (`results` instead of `items`) — Task 14. Out of scope: `RegisterPage.test.tsx` `act()` warnings (Plan 3), `ui/Chip.tsx` (still used by admin `ProductFormPage` — Plan 4 deletes it).

## File Structure

| File | Status | Responsibility |
|---|---|---|
| `frontend/src/components/ui/Button.tsx` (+ `Button.module.css`, `Button.test.tsx`) | Modify / Create css | Brand variants (primary, secondary, tertiary, danger) and §1.4 label typography |
| `frontend/src/utils/isPlainLeftClick.ts` | Create | Shared "unmodified left click" check for in-app links |
| `frontend/src/components/brand/PageHeader.tsx` | Modify (import only) | Uses the shared `isPlainLeftClick` |
| `frontend/src/components/brand/ButtonLink.tsx` (+ test) | Create | In-app link styled as a brand button |
| `frontend/src/test-utils.ts` | Create | `settle()` — flush mocked requests inside `act()` |
| `frontend/src/hooks/useNavbarCategories.ts` (+ test) | Create | Categories shown in navigation, by `sort_order` |
| `frontend/src/components/brand/SiteHeader.tsx` (+ css, test) | Create | Site header + mobile menu |
| `frontend/src/components/layout/Navbar.tsx`, `Navbar.module.css` | Delete | Replaced by `SiteHeader` |
| `frontend/src/components/brand/contact.ts`, `SocialIcons.tsx` | Create | Phone/email/social constants and icons shared by footer and contact page |
| `frontend/src/components/brand/SiteFooter.tsx` (+ css, test) | Create | Espresso Night footer |
| `frontend/src/components/layout/Footer.tsx`, `Footer.module.css` | Delete | Replaced by `SiteFooter` |
| `frontend/src/components/layout/PublicLayout.tsx` | Modify | Uses `SiteHeader` / `SiteFooter` |
| `frontend/src/styles/theme.css` | Modify | D1 dark-surface accent |
| `frontend/src/contexts/WishlistContext.tsx` (+ test) | Create | Saved product ids for the signed-in user; toggle |
| `frontend/src/components/brand/WishlistButton.tsx` (+ css, test) | Create | Heart toggle (icon or labelled) |
| `frontend/src/App.tsx` | Modify | Mounts `WishlistProvider`; adds the `*` route |
| `frontend/src/components/brand/productImages.ts` (+ test) | Create | Primary / secondary / ordered product images |
| `frontend/src/components/brand/formatPrice.ts` (+ test) | Create | `€0.00` price format |
| `frontend/src/components/brand/ProductCard.tsx` (+ css, test; exports `ProductCardSkeleton`) | Create | Product card + skeleton |
| `frontend/src/components/ui/ProductCard.tsx`, `ProductCard.module.css`, `ProductCardSkeleton.tsx`, `ProductCardSkeleton.module.css` | Delete | Replaced by brand `ProductCard` |
| `frontend/src/components/brand/ProductGrid.tsx` (+ css, test) | Create | 2/4-column product list with the "See more" rule |
| `frontend/src/components/brand/EditorialHero.tsx` (+ css, test) | Create | Split hero |
| `frontend/src/components/brand/CategoryTile.tsx` (+ css, test) | Create | Category image tile |
| `frontend/src/pages/public/HomePage.tsx` (+ css, new test) | Rewrite | Editorial Split home |
| `frontend/src/components/ui/CollaboratorsSection.tsx` (+ css, new test) | Modify | Restyled heading and names |
| `frontend/src/hooks/useDrawerFocus.ts` (+ test) | Create | Focus into drawer on open, back to trigger on close |
| `frontend/src/hooks/useMediaQuery.ts` (+ test) | Create | `useMediaQuery`, `useIsBelowMd` |
| `frontend/src/components/brand/ColorSwatches.tsx` (+ css, test) | Create | Colour swatch toggle group |
| `frontend/src/components/brand/shopFilters.ts` (+ test) | Create | Zod-validated URL ⇄ filter mapping |
| `frontend/src/components/brand/FilterDrawer.tsx` (+ css, test) | Create | Shop filters drawer |
| `frontend/src/pages/public/ShopPage.tsx` (+ css, test) | Rewrite | Shop page |
| `frontend/src/components/brand/ProductGallery.tsx` (+ css, test) | Create | Main image + thumbnails + swipe |
| `frontend/src/components/ui/ImageGallery.tsx`, `ImageGallery.module.css` | Delete | Replaced by `ProductGallery` |
| `frontend/src/components/brand/EnquiryDrawer.tsx` (+ css, test) | Create | Enquiry form drawer |
| `frontend/src/pages/public/ProductDetailPage.tsx` (+ css, test) | Rewrite | Product page |
| `frontend/src/pages/public/ContactPage.tsx` (+ css, new test) | Rewrite | Contact page |
| `frontend/src/pages/public/MaintenancePage.tsx` (+ new css, new test) | Rewrite | Maintenance page |
| `frontend/src/pages/public/NotFoundPage.tsx` (+ css, test) | Create | Not-found page |
| `CLAUDE.md` | Modify | Kept in sync per task |
| `docs/superpowers/specs/2026-09-11-atelier-redesign-design.md` | Modify | Records decision D1 in the Risks section |

---

### Task 1: Brand button system

Spec §1.4, deferred from Plan 1. vcs-ui's button classes are hashed, so the app's own wrapper `components/ui/Button.tsx` maps brand variants onto vcs-ui variants and adds the label typography through its own CSS module. Verified: vcs-ui `Button` merges `className` onto its own classes; `._btn` sets `font-size: var(--fs-base)` and `._btn--sm/--lg` set their own font sizes, all at specificity 0,1,0 — our module class has the same specificity and loads after `@shehandon/vcs-ui/style.css` (imported first in `main.tsx`), so it wins; the ghost hover rule is `._btn--ghost:hover:not(:disabled)` (0,3,0), so the tertiary hover override uses the same shape. Mapping: primary → vcs `primary` (solid accent: espresso on light surfaces, champagne on dark after Task 3), secondary → vcs `outline` (1px accent border, accent text), tertiary → vcs `ghost` plus a champagne underline, danger → vcs `danger`. Every existing `variant="secondary"` caller (admin, account, auth pages) becomes an outline button — intended; those pages are restyled in Plans 3–4.

vcs-ui `Button` with `href` renders a plain `<a>` (verified) — a full page reload in the SPA — but still calls `onClick`. `ButtonLink` keeps the real `href` (open-in-new-tab works) and takes over plain left clicks with `navigate()`, the same technique `PageHeader` uses for breadcrumbs. The click check moves to a shared util so both use one implementation.

**Files:**
- Modify: `frontend/src/components/ui/Button.tsx` (whole file)
- Create: `frontend/src/components/ui/Button.module.css`
- Modify: `frontend/src/components/ui/Button.test.tsx`
- Create: `frontend/src/utils/isPlainLeftClick.ts`
- Modify: `frontend/src/components/brand/PageHeader.tsx:1-21`
- Create: `frontend/src/components/brand/ButtonLink.tsx`
- Test: `frontend/src/components/brand/ButtonLink.test.tsx`
- Modify: `CLAUDE.md` (Frontend patterns)

**Interfaces:**
- Consumes: `Button`, `type ButtonProps` from `@shehandon/vcs-ui`; `useNavigate` from `react-router-dom`.
- Produces:
  - `export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'danger'` (from `components/ui/Button`)
  - `export interface ButtonProps extends Omit<VcsButtonProps, 'variant'> { readonly variant?: ButtonVariant }`
  - `export const Button: ForwardRefExoticComponent<ButtonProps & RefAttributes<HTMLButtonElement | HTMLAnchorElement>>`
  - `export function isPlainLeftClick(e: MouseEvent<HTMLElement>): boolean` (from `utils/isPlainLeftClick`)
  - `export function ButtonLink(props: { readonly to: string; readonly children: ReactNode; readonly variant?: ButtonVariant; readonly size?: 'sm' | 'md' | 'lg'; readonly fullWidth?: boolean; readonly rightIcon?: ReactNode }): JSX.Element` (from `components/brand/ButtonLink`)

- [ ] **Step 1: Write the failing Button tests**

Append to `frontend/src/components/ui/Button.test.tsx` (keep the two existing tests):

```tsx
it('defaults to the solid primary style', () => {
  render(<Button>Save</Button>)
  expect(screen.getByRole('button', { name: 'Save' }).className).toMatch(/_btn--primary_/)
})

it('renders secondary as an outline button', () => {
  render(<Button variant="secondary">Clear</Button>)
  expect(screen.getByRole('button', { name: 'Clear' }).className).toMatch(/_btn--outline_/)
})

it('renders tertiary as a text-link button', () => {
  render(<Button variant="tertiary">Back</Button>)
  expect(screen.getByRole('button', { name: 'Back' }).className).toMatch(/_btn--ghost_/)
})
```

- [ ] **Step 2: Run them to verify they fail**

Run: `npx vitest run src/components/ui/Button.test.tsx`
Expected: FAIL — `renders secondary as an outline button` (class is `_btn--secondary_…`) and `renders tertiary as a text-link button` (no `_btn--ghost_` class; Vitest strips types, so the invalid variant only fails at runtime); the other three pass.

- [ ] **Step 3: Implement the wrapper**

Replace the whole of `frontend/src/components/ui/Button.tsx` with:

```tsx
import { forwardRef } from 'react'
import { Button as VcsButton } from '@shehandon/vcs-ui'
import type { ButtonProps as VcsButtonProps } from '@shehandon/vcs-ui'
import styles from './Button.module.css'

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'danger'

/** Brand variant (spec §1.4) → vcs-ui variant. */
const VCS_VARIANT: Readonly<Record<ButtonVariant, NonNullable<VcsButtonProps['variant']>>> = {
  primary: 'primary', // solid accent: espresso on light surfaces, champagne on dark
  secondary: 'outline', // 1px accent outline
  tertiary: 'ghost', // text link; the champagne underline comes from Button.module.css
  danger: 'danger',
}

export interface ButtonProps extends Omit<VcsButtonProps, 'variant'> {
  readonly variant?: ButtonVariant
}

export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(
  function Button({ variant = 'primary', className, ...rest }, ref) {
    const classes = [styles.button, variant === 'tertiary' ? styles.tertiary : undefined, className]
      .filter(Boolean)
      .join(' ')
    return <VcsButton ref={ref} variant={VCS_VARIANT[variant]} className={classes} {...rest} />
  },
)
```

Create `frontend/src/components/ui/Button.module.css`:

```css
/* Spec §1.4 label typography for every variant. vcs-ui's button classes are
   hashed, so the wrapper adds these. They share vcs-ui's specificity (0,1,0)
   and load after @shehandon/vcs-ui/style.css, so they win. */
.button {
  font-family: var(--font-sans);
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.24em;
  text-transform: uppercase;
}

/* Tertiary: a text link with a 1px champagne underline (decorative line). */
.tertiary {
  height: auto;
  padding: 0 0 0.125rem;
  background: none;
  border: 0;
  border-bottom: 1px solid var(--brand-champagne);
}

/* Same shape as vcs-ui's ._btn--ghost:hover:not(:disabled) (0,3,0). */
.tertiary:hover:not(:disabled) {
  background: none;
  border-bottom-color: var(--text);
}
```

- [ ] **Step 4: Run the Button tests to verify they pass**

Run: `npx vitest run src/components/ui/Button.test.tsx`
Expected: PASS (5 tests).

- [ ] **Step 5: Extract the click check**

Create `frontend/src/utils/isPlainLeftClick.ts`:

```ts
import type { MouseEvent } from 'react'

/** True for an unmodified primary-button click — the only click an in-app link takes over. */
export function isPlainLeftClick(e: MouseEvent<HTMLElement>): boolean {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey
}
```

In `frontend/src/components/brand/PageHeader.tsx`, replace lines 1–21:

```tsx
import type { MouseEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Breadcrumb } from '@shehandon/vcs-ui'
import type { BreadcrumbItem } from '@shehandon/vcs-ui'
import styles from './PageHeader.module.css'

export interface PageHeaderCrumb {
  readonly label: string
  /** In-app path for earlier crumbs. Ignored on the last crumb, which is the current page. */
  readonly to?: string
}

interface Props {
  readonly title: string
  readonly crumbs?: readonly PageHeaderCrumb[]
  readonly description?: string
}

function isPlainLeftClick(e: MouseEvent<HTMLElement>): boolean {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey
}
```

with:

```tsx
import type { MouseEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Breadcrumb } from '@shehandon/vcs-ui'
import type { BreadcrumbItem } from '@shehandon/vcs-ui'
import { isPlainLeftClick } from '../../utils/isPlainLeftClick'
import styles from './PageHeader.module.css'

export interface PageHeaderCrumb {
  readonly label: string
  /** In-app path for earlier crumbs. Ignored on the last crumb, which is the current page. */
  readonly to?: string
}

interface Props {
  readonly title: string
  readonly crumbs?: readonly PageHeaderCrumb[]
  readonly description?: string
}
```

Run: `npx vitest run src/components/brand/PageHeader.test.tsx`
Expected: PASS (5 tests).

- [ ] **Step 6: Write the failing ButtonLink test**

Create `frontend/src/components/brand/ButtonLink.test.tsx`:

```tsx
import type { ReactElement } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, it, expect } from 'vitest'
import { ButtonLink } from './ButtonLink'

function renderAtHome(ui: ReactElement) {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={ui} />
        <Route path="/shop" element={<p>shop page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ButtonLink', () => {
  it('renders a real link to the target', () => {
    renderAtHome(<ButtonLink to="/shop">Shop the edit</ButtonLink>)
    expect(screen.getByRole('link', { name: 'Shop the edit' })).toHaveAttribute('href', '/shop')
  })

  it('navigates in-app on a plain click', async () => {
    renderAtHome(<ButtonLink to="/shop">Shop the edit</ButtonLink>)
    await userEvent.click(screen.getByRole('link', { name: 'Shop the edit' }))
    expect(screen.getByText('shop page')).toBeInTheDocument()
  })

  it('uses the brand variant', () => {
    renderAtHome(<ButtonLink to="/shop" variant="secondary">Browse</ButtonLink>)
    expect(screen.getByRole('link', { name: 'Browse' }).className).toMatch(/_btn--outline_/)
  })
})
```

- [ ] **Step 7: Run it to verify it fails**

Run: `npx vitest run src/components/brand/ButtonLink.test.tsx`
Expected: FAIL — `Failed to resolve import "./ButtonLink"`.

- [ ] **Step 8: Implement `ButtonLink`**

Create `frontend/src/components/brand/ButtonLink.tsx`:

```tsx
import type { MouseEvent, ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../ui/Button'
import type { ButtonVariant } from '../ui/Button'
import { isPlainLeftClick } from '../../utils/isPlainLeftClick'

interface Props {
  readonly to: string
  readonly children: ReactNode
  readonly variant?: ButtonVariant
  readonly size?: 'sm' | 'md' | 'lg'
  readonly fullWidth?: boolean
  readonly rightIcon?: ReactNode
}

/**
 * An in-app link styled as a brand button. It keeps a real href (new tab,
 * copy link) and takes over plain left clicks so navigation stays in the SPA.
 */
export function ButtonLink({ to, children, variant = 'primary', size, fullWidth, rightIcon }: Props) {
  const navigate = useNavigate()

  const handleClick = (e: MouseEvent<HTMLElement>) => {
    if (e.defaultPrevented || !isPlainLeftClick(e)) return
    e.preventDefault()
    navigate(to)
  }

  return (
    <Button href={to} variant={variant} size={size} fullWidth={fullWidth} rightIcon={rightIcon} onClick={handleClick}>
      {children}
    </Button>
  )
}
```

- [ ] **Step 9: Run the tests, the full suite and the build**

Run: `npx vitest run src/components/brand/ButtonLink.test.tsx`
Expected: PASS (3 tests).

Run: `npx vitest run && npm run build`
Expected: `Tests  71 passed (71)`, `Test Files  20 passed (20)`; build succeeds with no TypeScript errors.

- [ ] **Step 10: Update `CLAUDE.md`**

In the "Frontend patterns" list, insert after the line starting `- Toast notifications via vcs-ui`:

```
- Buttons: use the wrapper `components/ui/Button` (never vcs-ui `Button` directly). Variants: `primary` (solid accent — espresso on light surfaces), `secondary` (1px outline), `tertiary` (text link with a champagne underline), `danger`; all use the uppercase `0.6875rem` / `0.24em` label from `Button.module.css`. For an in-app link that looks like a button use `components/brand/ButtonLink` (real `href`, SPA navigation on plain clicks).
```

- [ ] **Step 11: Verify the button in the browser (controller)**

Open `http://localhost:5173/contact` and run in the page:

```js
const cs = getComputedStyle(document.querySelector('main button[type=submit]'))
JSON.stringify({ fontSize: cs.fontSize, letterSpacing: cs.letterSpacing, textTransform: cs.textTransform, bg: cs.backgroundColor, color: cs.color, radius: cs.borderTopLeftRadius })
```

Expected:

```json
{"fontSize":"11px","letterSpacing":"2.64px","textTransform":"uppercase","bg":"rgb(26, 23, 20)","color":"rgb(244, 241, 234)","radius":"0px"}
```

- [ ] **Step 12: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/components/ui/Button.tsx frontend/src/components/ui/Button.module.css \
  frontend/src/components/ui/Button.test.tsx frontend/src/utils/isPlainLeftClick.ts \
  frontend/src/components/brand/PageHeader.tsx frontend/src/components/brand/ButtonLink.tsx \
  frontend/src/components/brand/ButtonLink.test.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: brand button variants and ButtonLink

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 2: `SiteHeader` (replaces `layout/Navbar`)

Spec §2.2 `SiteHeader`, §3.7. Verified vcs-ui facts this task relies on: `Navbar` renders a `<header>` (root `display: flex`) whose children are, in order, the `Nav` `<nav>`, the `Brand` `<div>` and the `Actions` `<div>`; `Nav` items with `active` and `Navbar.Link asChild active` get `aria-current="page"`; `Navbar.Link` without `asChild` is a `<button>`; `Navbar.Toggle` is a button named `Open menu` whose `display` is `var(--vcs-navbar-toggle-display, inline-flex)`; `MobileMenu` is a left `Drawer` (`role="dialog"`, name = `title`) rendered only while open. The header centres the logo with a three-column grid and pins each child to its column, so hiding the category nav below `md` never shifts the logo. Today's `Navbar.module.css` sets `--vcs-navbar-toggle-display: none` at every width, which hides the mobile menu button on phones; `SiteHeader` sets it mobile-first (`inline-flex`, then `none` from 768px).

Link set (spec: category links + "Shop" left, logo centre, Account + Wishlist right, plus today's Login / Admin / Logout): Shop, one link per navigation category (`show_in_navbar`, by `sort_order`); guests get Login, signed-in users Account and Logout (with the existing confirm dialog), admin/owner also Admin; everyone gets Wishlist (`/account/wishlist`, which `RequireAuth` already sends guests to log in for). Category names are rendered as received (D10). This task also adds `settle()`, the shared helper that flushes mocked requests inside `act()` (verified in a spike to cover chained effects).

**Files:**
- Create: `frontend/src/test-utils.ts`
- Create: `frontend/src/hooks/useNavbarCategories.ts`
- Test: `frontend/src/hooks/useNavbarCategories.test.tsx`
- Create: `frontend/src/components/brand/SiteHeader.tsx`
- Create: `frontend/src/components/brand/SiteHeader.module.css`
- Test: `frontend/src/components/brand/SiteHeader.test.tsx`
- Modify: `frontend/src/components/layout/PublicLayout.tsx` (whole file)
- Delete: `frontend/src/components/layout/Navbar.tsx`, `frontend/src/components/layout/Navbar.module.css`
- Modify: `CLAUDE.md` (Frontend patterns)

**Interfaces:**
- Consumes: `getCategories(): Promise<Category[]>` (`api/categories`); `useAuth()` → `{ user: User | null; logout: () => Promise<void> }` (`hooks/useAuth`); `useConfirm()` → `(message: string, options?: ConfirmOptions) => Promise<boolean>` (`contexts/ConfirmContext`); vcs-ui `Navbar`, `MobileMenu`, `type NavItem`, `type RenderLink`.
- Produces:
  - `export function settle(): Promise<void>` (from `src/test-utils`)
  - `export function navbarCategories(all: readonly Category[]): Category[]`
  - `export function useNavbarCategories(): readonly Category[]` (from `hooks/useNavbarCategories`; later consumed by `HomePage`)
  - `export function SiteHeader(): JSX.Element` (from `components/brand/SiteHeader`)

- [ ] **Step 1: Add the test helper**

Create `frontend/src/test-utils.ts`:

```ts
import { act } from '@testing-library/react'

/**
 * Lets every pending mocked request — and the state updates and effects it
 * triggers — settle inside act(), so no update lands after a test ends.
 */
export function settle(): Promise<void> {
  return act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)))
}
```

- [ ] **Step 2: Write the failing hook test**

Create `frontend/src/hooks/useNavbarCategories.test.tsx`:

```tsx
import { renderHook, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { Category } from '../types'
import { settle } from '../test-utils'
import { navbarCategories, useNavbarCategories } from './useNavbarCategories'

const mockGetCategories = vi.hoisted(() => vi.fn())
vi.mock('../api/categories', () => ({ getCategories: mockGetCategories }))

const CATEGORIES: Category[] = [
  { id: 'c2', name: 'Men', slug: 'men', sort_order: 2, show_in_navbar: true },
  { id: 'c3', name: 'Archive', slug: 'archive', sort_order: 0, show_in_navbar: false },
  { id: 'c1', name: 'Women', slug: 'women', sort_order: 1, show_in_navbar: true },
]

beforeEach(() => {
  mockGetCategories.mockReset()
})

describe('navbarCategories', () => {
  it('keeps navigation categories only, ordered by sort_order', () => {
    expect(navbarCategories(CATEGORIES).map((c) => c.slug)).toEqual(['women', 'men'])
  })
})

describe('useNavbarCategories', () => {
  it('loads the navigation categories', async () => {
    mockGetCategories.mockResolvedValue(CATEGORIES)
    const { result } = renderHook(() => useNavbarCategories())
    await waitFor(() => expect(result.current.map((c) => c.slug)).toEqual(['women', 'men']))
  })

  it('falls back to no categories when loading fails', async () => {
    mockGetCategories.mockRejectedValue(new Error('offline'))
    const { result } = renderHook(() => useNavbarCategories())
    await settle()
    expect(result.current).toEqual([])
  })
})
```

- [ ] **Step 3: Run it to verify it fails**

Run: `npx vitest run src/hooks/useNavbarCategories.test.tsx`
Expected: FAIL — `Failed to resolve import "./useNavbarCategories"`.

- [ ] **Step 4: Implement the hook**

Create `frontend/src/hooks/useNavbarCategories.ts`:

```ts
import { useEffect, useState } from 'react'
import { getCategories } from '../api/categories'
import type { Category } from '../types'

/** Categories flagged for navigation, in their admin-defined order. */
export function navbarCategories(all: readonly Category[]): Category[] {
  return all.filter((c) => c.show_in_navbar).sort((a, b) => a.sort_order - b.sort_order)
}

/** Loads the navigation categories once. If loading fails, navigation shows "Shop" only. */
export function useNavbarCategories(): readonly Category[] {
  const [categories, setCategories] = useState<readonly Category[]>([])

  useEffect(() => {
    let active = true
    getCategories()
      .then((all) => {
        if (active) setCategories(navbarCategories(all))
      })
      .catch(() => {
        if (active) setCategories([])
      })
    return () => {
      active = false
    }
  }, [])

  return categories
}
```

- [ ] **Step 5: Run the hook test to verify it passes**

Run: `npx vitest run src/hooks/useNavbarCategories.test.tsx`
Expected: PASS (3 tests).

- [ ] **Step 6: Write the failing `SiteHeader` test**

Create `frontend/src/components/brand/SiteHeader.test.tsx`:

```tsx
import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Category, User } from '../../types'
import { settle } from '../../test-utils'
import { SiteHeader } from './SiteHeader'

const CATEGORIES = vi.hoisted((): Category[] => [
  { id: 'c2', name: 'Men', slug: 'men', sort_order: 2, show_in_navbar: true },
  { id: 'c3', name: 'Archive', slug: 'archive', sort_order: 0, show_in_navbar: false },
  { id: 'c1', name: 'Women', slug: 'women', sort_order: 1, show_in_navbar: true },
])
const mockLogout = vi.hoisted(() => vi.fn())
const mockConfirm = vi.hoisted(() => vi.fn())
const auth = vi.hoisted(() => {
  const state: { user: User | null; logout: () => Promise<void> } = { user: null, logout: mockLogout }
  return state
})

vi.mock('../../hooks/useAuth', () => ({ useAuth: () => auth }))
vi.mock('../../contexts/ConfirmContext', () => ({ useConfirm: () => mockConfirm }))
vi.mock('../../api/categories', () => ({ getCategories: vi.fn().mockResolvedValue(CATEGORIES) }))

function makeUser(role: User['role']): User {
  return {
    id: 'u1', email: 'ada@example.com', role, first_name: 'Ada', last_name: 'Lovelace',
    phone: '', is_active: true, created_at: '',
  }
}

async function renderHeader(path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <SiteHeader />
    </MemoryRouter>,
  )
  await settle()
}

beforeEach(() => {
  auth.user = null
  mockLogout.mockReset()
  mockConfirm.mockReset()
})

describe('SiteHeader', () => {
  it('links Shop and the navigation categories in order', async () => {
    await renderHeader()
    const links = within(screen.getByRole('navigation', { name: 'Categories' })).getAllByRole('link')
    expect(links.map((l) => l.textContent)).toEqual(['Shop', 'Women', 'Men'])
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['/shop', '/shop?category=women', '/shop?category=men'])
  })

  it('links the logo to the home page', async () => {
    await renderHeader()
    expect(screen.getByRole('link', { name: 'The Alienz' })).toHaveAttribute('href', '/')
  })

  it('shows Login and Wishlist to guests', async () => {
    await renderHeader()
    expect(screen.getByRole('link', { name: 'Login' })).toHaveAttribute('href', '/auth/login')
    expect(screen.getByRole('link', { name: 'Wishlist' })).toHaveAttribute('href', '/account/wishlist')
    expect(screen.queryByRole('link', { name: 'Account' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Logout' })).not.toBeInTheDocument()
  })

  it('shows Account and Logout to signed-in clients, without Admin', async () => {
    auth.user = makeUser('client')
    await renderHeader()
    expect(screen.getByRole('link', { name: 'Account' })).toHaveAttribute('href', '/account')
    expect(screen.getByRole('button', { name: 'Logout' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Login' })).not.toBeInTheDocument()
  })

  it.each(['admin', 'owner'] as const)('shows the Admin link to %s users', async (role) => {
    auth.user = makeUser(role)
    await renderHeader()
    expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin')
  })

  it('asks for confirmation before logging out', async () => {
    auth.user = makeUser('client')
    mockConfirm.mockResolvedValue(true)
    await renderHeader()
    await userEvent.click(screen.getByRole('button', { name: 'Logout' }))
    await waitFor(() => expect(mockLogout).toHaveBeenCalledOnce())
    expect(mockConfirm).toHaveBeenCalledWith('Log out of your account?', { title: 'Log Out', confirmLabel: 'Log Out' })
  })

  it('marks the current category as active', async () => {
    await renderHeader('/shop?category=women')
    expect(screen.getByRole('link', { name: 'Women' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Shop' })).not.toHaveAttribute('aria-current')
  })

  it('opens the mobile menu with every link and closes it on navigation', async () => {
    auth.user = makeUser('client')
    await renderHeader()
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    const menu = screen.getByRole('dialog', { name: 'Menu' })
    expect(within(menu).getAllByRole('link').map((l) => l.textContent)).toEqual(['Shop', 'Women', 'Men', 'Account', 'Wishlist'])
    expect(within(menu).getByRole('button', { name: 'Logout' })).toBeInTheDocument()
    await userEvent.click(within(menu).getByRole('link', { name: 'Women' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
```

- [ ] **Step 7: Run it to verify it fails**

Run: `npx vitest run src/components/brand/SiteHeader.test.tsx`
Expected: FAIL — `Failed to resolve import "./SiteHeader"`.

- [ ] **Step 8: Implement `SiteHeader`**

Create `frontend/src/components/brand/SiteHeader.tsx`:

```tsx
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Heart, LogIn, LogOut, ShieldCheck, User } from 'lucide-react'
import { MobileMenu, Navbar } from '@shehandon/vcs-ui'
import type { NavItem, RenderLink } from '@shehandon/vcs-ui'
import { useAuth } from '../../hooks/useAuth'
import { useNavbarCategories } from '../../hooks/useNavbarCategories'
import { useConfirm } from '../../contexts/ConfirmContext'
import styles from './SiteHeader.module.css'

interface ActionLink {
  readonly key: string
  readonly to: string
  readonly label: string
  readonly icon: ReactNode
  readonly active: boolean
}

const ICON = { size: 14, strokeWidth: 1.5, 'aria-hidden': true } as const

const renderLink: RenderLink = (item, inner) => <Link to={item.href ?? '/'}>{inner}</Link>

/** Site header: Shop + category links, centred logo, account links, mobile menu below md. */
export function SiteHeader() {
  const { user, logout } = useAuth()
  const confirm = useConfirm()
  const categories = useNavbarCategories()
  const { pathname, search } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname, search])

  const activeCategory = pathname === '/shop' ? new URLSearchParams(search).get('category') : null

  const navItems: NavItem[] = [
    { key: 'shop', label: 'Shop', href: '/shop', active: pathname === '/shop' && activeCategory === null },
    ...categories.map((c) => ({
      key: c.id,
      label: c.name,
      href: `/shop?category=${c.slug}`,
      active: activeCategory === c.slug,
    })),
  ]

  const isStaff = user?.role === 'admin' || user?.role === 'owner'
  const actions: ActionLink[] = [
    user
      ? { key: 'account', to: '/account', label: 'Account', icon: <User {...ICON} />, active: pathname === '/account' }
      : { key: 'login', to: '/auth/login', label: 'Login', icon: <LogIn {...ICON} />, active: pathname === '/auth/login' },
    ...(isStaff
      ? [{ key: 'admin', to: '/admin', label: 'Admin', icon: <ShieldCheck {...ICON} />, active: pathname.startsWith('/admin') }]
      : []),
    { key: 'wishlist', to: '/account/wishlist', label: 'Wishlist', icon: <Heart {...ICON} />, active: pathname === '/account/wishlist' },
  ]

  const handleLogout = () => {
    void confirm('Log out of your account?', { title: 'Log Out', confirmLabel: 'Log Out' }).then((ok) => {
      if (ok) void logout()
    })
  }

  const actionLinks = actions.map((a) => (
    <Navbar.Link key={a.key} asChild active={a.active}>
      <Link to={a.to}>
        <span className={styles.actionLabel}>
          {a.icon}
          {a.label}
        </span>
      </Link>
    </Navbar.Link>
  ))

  const logoutButton = user ? (
    <Navbar.Link onClick={handleLogout}>
      <span className={styles.actionLabel}>
        <LogOut {...ICON} />
        Logout
      </span>
    </Navbar.Link>
  ) : null

  return (
    <Navbar sticky bordered className={styles.bar}>
      <Navbar.Nav aria-label="Categories" items={navItems} renderLink={renderLink} className={styles.categories} />

      <Navbar.Brand className={styles.brand}>
        <Link to="/" className={styles.brandLink}>
          <img src="/logo.png" alt="The Alienz" className={styles.logo} />
        </Link>
      </Navbar.Brand>

      <Navbar.Actions className={styles.actions}>
        <span className={styles.desktopActions}>
          {actionLinks}
          {logoutButton}
        </span>
        <Navbar.Toggle onMenuClick={() => setMenuOpen((open) => !open)} />
      </Navbar.Actions>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} title="Menu" fullScreen>
        <nav aria-label="Mobile" className={styles.mobileNav}>
          {navItems.map((item) => (
            <Navbar.Link key={item.key} asChild active={item.active}>
              <Link to={item.href ?? '/'}>{item.label}</Link>
            </Navbar.Link>
          ))}
          {actionLinks}
          {logoutButton}
        </nav>
      </MobileMenu>
    </Navbar>
  )
}
```

Create `frontend/src/components/brand/SiteHeader.module.css`:

```css
/* Centred logo: three columns with each child pinned to its own column, so
   the hidden category nav below md never shifts the logo. vcs-ui's navbar
   root is display:flex at the same specificity; this module loads later. */
.bar {
  /* Mobile first: vcs-ui's Navbar.Toggle reads this property. */
  --vcs-navbar-toggle-display: inline-flex;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
}

.categories {
  grid-column: 1;
  justify-self: start;
  display: none;
}

/* Category names are data (rendered as received), so no text-transform. */
.categories a {
  font-size: 0.8125rem;
  letter-spacing: 0.08em;
}

.brand {
  grid-column: 2;
  justify-self: center;
}

.brandLink {
  display: inline-flex;
  align-items: center;
}

.logo {
  display: block;
  height: 1.5rem;
  width: auto;
}

.actions {
  grid-column: 3;
  justify-self: end;
}

.desktopActions {
  display: none;
}

.actionLabel {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-1);
  font-size: 0.8125rem;
  letter-spacing: 0.08em;
}

.mobileNav {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}

@media (min-width: 768px) {
  .bar {
    --vcs-navbar-toggle-display: none;
  }

  .categories {
    display: flex;
  }

  .desktopActions {
    display: flex;
    align-items: center;
    gap: var(--sp-2);
  }
}
```

- [ ] **Step 9: Run the header test to verify it passes**

Run: `npx vitest run src/components/brand/SiteHeader.test.tsx`
Expected: PASS (9 tests).

- [ ] **Step 10: Swap the layout over and delete the old navbar**

Replace the whole of `frontend/src/components/layout/PublicLayout.tsx` with:

```tsx
import { Outlet } from 'react-router-dom'
import { Stack, Box } from '@shehandon/vcs-ui'
import { SiteHeader } from '../brand/SiteHeader'
import { Footer } from './Footer'

export function PublicLayout() {
  return (
    <Stack direction="column" gap="0" style={{ minHeight: '100dvh' }}>
      <SiteHeader />
      <Box as="main" style={{ flex: 1 }}>
        <Outlet />
      </Box>
      <Footer />
    </Stack>
  )
}
```

Delete the old navbar:

```bash
cd /Users/don/Desktop/Software/alienz
git rm frontend/src/components/layout/Navbar.tsx frontend/src/components/layout/Navbar.module.css
```

- [ ] **Step 11: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  83 passed (83)`, `Test Files  22 passed (22)`; build succeeds; `grep -rn "layout/Navbar" frontend/src` (from the repo root) prints nothing.

- [ ] **Step 12: Update `CLAUDE.md`**

Replace:

```
- Brand name is **The Alienz**. The logo is `frontend/public/logo.png` (black wordmark, transparent background) shown in `Navbar` and `Footer`; on dark (`data-mode="dark"`) surfaces it is inverted with `filter: invert(1)`.
```

with:

```
- Brand name is **The Alienz**. The logo is `frontend/public/logo.png` (black wordmark, transparent background) shown in `SiteHeader` and `Footer`; on dark (`data-mode="dark"`) surfaces it is inverted with `filter: invert(1)`.
```

replace:

```
│       ├── hooks/       # useAuth, useDragSort
```

with:

```
│       ├── hooks/       # useAuth, useDragSort, useNavbarCategories
```

and insert after the line starting `- Buttons: use the wrapper`:

```
- Component tests that render something which fetches must let mocked requests settle inside `act()`: `await screen.findBy…` on the final state, or `await settle()` from `src/test-utils.ts`.
```

- [ ] **Step 13: Verify the header responsively (controller)**

Open `http://localhost:5173/` and, at viewport widths 390, 768 and 1440 px, run:

```js
const t = document.querySelector('header button[aria-label="Open menu"]')
const nav = document.querySelector('header nav[aria-label="Categories"]')
const logo = document.querySelector('header img[alt="The Alienz"]').getBoundingClientRect()
JSON.stringify({ toggle: getComputedStyle(t).display, categories: getComputedStyle(nav).display, centred: Math.abs(logo.left + logo.width / 2 - document.documentElement.clientWidth / 2) <= 1 })
```

Expected at 390: `{"toggle":"inline-flex","categories":"none","centred":true}`. Expected at 768 and 1440: `{"toggle":"none","categories":"flex","centred":true}`. At 390, click the menu button: a full-screen "Menu" panel lists Shop, the categories, Login (or Account/Admin/Logout when signed in) and Wishlist; tapping a category closes it. Console shows no errors.

- [ ] **Step 14: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/test-utils.ts frontend/src/hooks/useNavbarCategories.ts \
  frontend/src/hooks/useNavbarCategories.test.tsx frontend/src/components/brand/SiteHeader.tsx \
  frontend/src/components/brand/SiteHeader.module.css frontend/src/components/brand/SiteHeader.test.tsx \
  frontend/src/components/layout/PublicLayout.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: add SiteHeader, replacing the layout Navbar

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 3: Theme completion (D1 + gilded effects) and `SiteFooter` (replaces `layout/Footer`)

Spec §2.2 `SiteFooter`, Risks ("Accent on dark surfaces"), decision D1. Verified: the footer carries only `data-mode="dark"`, so vcs-ui's compound `[data-skin=gilded][data-mode=dark]` rule never matches it and vcs-ui's generic `[data-mode=dark]` rule (0,1,0) resets the accent to taupe `hsl(25 10% 72%)` with `--accent-fg: hsl(25 6% 8%)`; `theme.css`'s `:root[data-skin='gilded'] [data-mode='dark']` (0,3,0) out-ranks it, and vcs-ui derives the dark `--accent` from `--accent-h/s/l`, so setting those re-derives it. Champagne `#A8864F` ≈ `hsl(37 36% 48%)`; Espresso on it is 5.26:1.

Also verified while planning: vcs-ui's `[data-skin=gilded]` rule sets three gold effects that Plan 1 left in place — `--accent-gradient: linear-gradient(180deg, hsl(44 70% 52%), hsl(38 62% 34%))` (painted as `background-image` on primary buttons and solid badges, over the espresso fill), `--glow` (a gold 1px shadow on primary buttons and focused input wrappers) and `--bg-image` (a striped gold pattern on `body`, currently masked only because `global.css` uses the `background` shorthand). `theme.css` resets all three to vcs-ui's own `:root` defaults.

The footer keeps today's content and behaviour (Behaviour inventory), gains the inverted logo at the top, and its submit button becomes a primary (champagne) button. Contact constants and social icons move to `components/brand/` because the contact page (Task 15) shows them too.

**Files:**
- Modify: `frontend/src/styles/theme.css` (both blocks)
- Modify: `docs/superpowers/specs/2026-09-11-atelier-redesign-design.md` (Risks, last bullet)
- Create: `frontend/src/components/brand/contact.ts`
- Create: `frontend/src/components/brand/SocialIcons.tsx`
- Create: `frontend/src/components/brand/SiteFooter.tsx`
- Create: `frontend/src/components/brand/SiteFooter.module.css`
- Test: `frontend/src/components/brand/SiteFooter.test.tsx`
- Modify: `frontend/src/components/layout/PublicLayout.tsx` (whole file)
- Delete: `frontend/src/components/layout/Footer.tsx`, `frontend/src/components/layout/Footer.module.css`
- Modify: `CLAUDE.md` (Frontend patterns)

**Interfaces:**
- Consumes: `submitEnquiry(data: EnquiryPayload): Promise<Enquiry>` (`api/enquiries`); `Button` (Task 1); vcs-ui `Box`, `Grid`, `Stack`, `Input`, `Textarea`.
- Produces:
  - `export const CONTACT: { readonly phone: '+39 389 143 8813'; readonly email: 'info@alienz.store'; readonly instagramUrl: string; readonly tiktokUrl: string }` and `export const PHONE_HREF: string` (`'tel:+393891438813'`) from `components/brand/contact`
  - `export function InstagramIcon(): JSX.Element`, `export function TikTokIcon(): JSX.Element` from `components/brand/SocialIcons`
  - `export function SiteFooter(): JSX.Element` from `components/brand/SiteFooter`
  - CSS: on every `[data-mode='dark']` surface `--accent` resolves to champagne and `--accent-fg` to espresso; `--accent-gradient: none`, `--glow: 0 0 #0000`, `--bg-image: none` app-wide.

- [ ] **Step 1: Update `theme.css`**

In `frontend/src/styles/theme.css`, replace:

```css
  --radius-base: 0px;

  --bg: var(--brand-ivory);
```

with:

```css
  --radius-base: 0px;

  /* The gilded skin paints gold effects on top of these tokens: a gradient
     on primary buttons and solid badges, a glow on primary buttons and
     focused inputs, and a striped page background. The brand is flat, so
     reset them to vcs-ui's own :root defaults. */
  --accent-gradient: none;
  --glow: 0 0 #0000;
  --bg-image: none;

  --bg: var(--brand-ivory);
```

and replace the dark block:

```css
:root[data-skin='gilded'] [data-mode='dark'] {
  --bg: var(--brand-night);
  --border: #2a2622;
  --text: var(--brand-cream);
  --text-muted: var(--brand-gold-on-night);
}
```

with:

```css
:root[data-skin='gilded'] [data-mode='dark'] {
  --bg: var(--brand-night);
  --border: #2a2622;
  --text: var(--brand-cream);
  --text-muted: var(--brand-gold-on-night);

  /* D1: champagne accent with espresso text on dark surfaces (5.26:1).
     Replaces vcs-ui's generic [data-mode=dark] taupe accent; vcs-ui derives
     --accent from these three components. */
  --accent-h: 37;
  --accent-s: 36%;
  --accent-l: 48%;
  --accent-hover: hsl(37 36% 56%);
  --accent-active: hsl(37 36% 40%);
  --accent-fg: #1a1714;
}
```

- [ ] **Step 2: Record decision D1 in the spec**

In `docs/superpowers/specs/2026-09-11-atelier-redesign-design.md`, replace the last Risks bullet:

```
- **Accent on dark surfaces (open for Plan 2):** vcs-ui's `[data-mode=dark]` rule resets the accent to taupe `hsl(25 10% 72%)`, so primary buttons inside dark surfaces (footer form, auth brand panel, admin sidebar) are neither espresso nor gold. Plan 2 decides the dark-surface accent before building `SiteFooter`.
```

with:

```
- **Accent on dark surfaces (decided in Plan 2, D1):** vcs-ui's generic `[data-mode=dark]` rule resets the accent to taupe `hsl(25 10% 72%)`. `theme.css` overrides it in `:root[data-skin='gilded'] [data-mode='dark']` with Champagne (`--accent-h: 37; --accent-s: 36%; --accent-l: 48%`, hover `hsl(37 36% 56%)`, active `hsl(37 36% 40%)`) and Espresso text (`--accent-fg: #1A1714`, ≈ 5.26:1), so primary buttons on the footer, auth brand panel and admin sidebar are champagne with espresso labels. Plan 2 also resets the gilded skin's gold `--accent-gradient`, `--glow` and `--bg-image` so buttons stay flat.
```

- [ ] **Step 3: Write the failing footer test**

Create `frontend/src/components/brand/SiteFooter.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CONTACT } from './contact'
import { SiteFooter } from './SiteFooter'

const mockSubmitEnquiry = vi.hoisted(() => vi.fn())
vi.mock('../../api/enquiries', () => ({ submitEnquiry: mockSubmitEnquiry }))

function renderFooter() {
  return render(
    <MemoryRouter>
      <SiteFooter />
    </MemoryRouter>,
  )
}

async function fillAndSend() {
  const user = userEvent.setup()
  await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Ada')
  await user.type(screen.getByRole('textbox', { name: 'Email' }), 'ada@example.com')
  await user.type(screen.getByRole('textbox', { name: 'Message' }), 'Hello')
  await user.click(screen.getByRole('button', { name: 'Send Message' }))
}

beforeEach(() => {
  mockSubmitEnquiry.mockReset()
})

describe('SiteFooter', () => {
  it('is a dark surface', () => {
    renderFooter()
    expect(screen.getByRole('contentinfo')).toHaveAttribute('data-mode', 'dark')
  })

  it('links to the shop and the contact page', () => {
    renderFooter()
    expect(screen.getByRole('link', { name: 'Shop' })).toHaveAttribute('href', '/shop')
    expect(screen.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/contact')
  })

  it('shows the phone, email and social links', () => {
    renderFooter()
    expect(screen.getByRole('link', { name: '+39 389 143 8813' })).toHaveAttribute('href', 'tel:+393891438813')
    expect(screen.getByRole('link', { name: 'info@alienz.store' })).toHaveAttribute('href', 'mailto:info@alienz.store')
    const instagram = screen.getByRole('link', { name: 'Instagram' })
    expect(instagram).toHaveAttribute('href', CONTACT.instagramUrl)
    expect(instagram).toHaveAttribute('target', '_blank')
    expect(instagram).toHaveAttribute('rel', 'noopener noreferrer')
    expect(screen.getByRole('link', { name: 'TikTok' })).toHaveAttribute('href', CONTACT.tiktokUrl)
  })

  it('sends the message and clears the form', async () => {
    mockSubmitEnquiry.mockResolvedValue({})
    renderFooter()
    await fillAndSend()
    expect(await screen.findByText("Message sent — we'll be in touch.")).toBeInTheDocument()
    expect(mockSubmitEnquiry).toHaveBeenCalledWith({ name: 'Ada', email: 'ada@example.com', phone: '', message: 'Hello' })
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('')
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('')
  })

  it('shows an error when sending fails', async () => {
    mockSubmitEnquiry.mockRejectedValue(new Error('offline'))
    renderFooter()
    await fillAndSend()
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to send. Please try again.')
  })
})
```

- [ ] **Step 4: Run it to verify it fails**

Run: `npx vitest run src/components/brand/SiteFooter.test.tsx`
Expected: FAIL — `Failed to resolve import "./contact"`.

- [ ] **Step 5: Implement the contact constants, icons and footer**

Create `frontend/src/components/brand/contact.ts`:

```ts
/** The Alienz contact details, shown in the footer and on the contact page. */
export const CONTACT = {
  phone: '+39 389 143 8813',
  email: 'info@alienz.store',
  instagramUrl: 'https://www.instagram.com/the_alienz1?igsh=dHdtNHdldGQ2d2V1',
  tiktokUrl: 'https://www.tiktok.com/@the.alienz00?_r=1&_t=ZN-95ZHbGGzWuk',
} as const

/** tel: link for the phone number, spaces removed. */
export const PHONE_HREF = `tel:${CONTACT.phone.replace(/\s/g, '')}`
```

Create `frontend/src/components/brand/SocialIcons.tsx` (lucide-react has no Instagram icon, so both stay inline SVG, moved unchanged from the old footer):

```tsx
export function InstagramIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <circle cx="17.5" cy="6.5" r="1.5" />
    </svg>
  )
}

export function TikTokIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.75a4.85 4.85 0 0 1-1.01-.06z" />
    </svg>
  )
}
```

Create `frontend/src/components/brand/SiteFooter.tsx`:

```tsx
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Box, Grid, Input, Stack, Textarea } from '@shehandon/vcs-ui'
import { submitEnquiry } from '../../api/enquiries'
import { Button } from '../ui/Button'
import { CONTACT, PHONE_HREF } from './contact'
import { InstagramIcon, TikTokIcon } from './SocialIcons'
import styles from './SiteFooter.module.css'

/** Espresso Night footer: logo, navigation, contact details and a message form. */
export function SiteFooter() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent<HTMLElement>) => {
    e.preventDefault()
    setSent(false)
    setSending(true)
    setError('')
    try {
      await submitEnquiry({ name, email, phone: '', message })
      setSent(true)
      setName('')
      setEmail('')
      setMessage('')
    } catch {
      setError('Failed to send. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <Box as="footer" data-mode="dark" px={{ base: '6', md: '12' }} py="12" className={styles.footer}>
      <Grid columns={{ base: 1, md: 2 }} gap="12">
        <Stack direction="column" gap="8">
          <img src="/logo.png" alt="The Alienz" className={styles.logo} />
          <Grid columns={{ base: 1, sm: 3 }} gap="8">
            <Stack direction="column" gap="2">
              <p className={styles.label}>Navigate</p>
              <Link to="/shop" className={styles.link}>Shop</Link>
              <Link to="/contact" className={styles.link}>Contact</Link>
            </Stack>
            <Stack direction="column" gap="2">
              <p className={styles.label}>Get in Touch</p>
              <a href={PHONE_HREF} className={styles.link}>{CONTACT.phone}</a>
              <a href={`mailto:${CONTACT.email}`} className={styles.link}>{CONTACT.email}</a>
            </Stack>
            <Stack direction="column" gap="2">
              <p className={styles.label}>Follow</p>
              <Stack direction="row" gap="3">
                <a href={CONTACT.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className={styles.social}>
                  <InstagramIcon />
                </a>
                <a href={CONTACT.tiktokUrl} target="_blank" rel="noopener noreferrer" aria-label="TikTok" className={styles.social}>
                  <TikTokIcon />
                </a>
              </Stack>
            </Stack>
          </Grid>
        </Stack>

        <Stack as="form" direction="column" gap="4" aria-label="Send a Message" onSubmit={(e) => void handleSubmit(e)}>
          <p className={styles.label}>Send a Message</p>
          <Input type="text" placeholder="Name" aria-label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input type="email" placeholder="Email" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Textarea placeholder="Message" aria-label="Message" value={message} onChange={(e) => setMessage(e.target.value)} required rows={3} />
          {sent && <p className={styles.success} role="status">Message sent — we&apos;ll be in touch.</p>}
          {error && <p className={styles.error} role="alert">{error}</p>}
          <Button type="submit" loading={sending} className={styles.submit}>
            Send Message
          </Button>
        </Stack>
      </Grid>

      <p className={styles.copyright}>© {new Date().getFullYear()} The Alienz</p>
    </Box>
  )
}
```

Create `frontend/src/components/brand/SiteFooter.module.css`:

```css
/* Espresso Night surface: data-mode="dark" switches the theme tokens
   (theme.css), so these rules only use tokens. */
.footer {
  background: var(--bg);
  color: var(--text);
  border-top: 1px solid var(--border);
}

/* The source logo is black; invert it to read on the dark footer. */
.logo {
  display: block;
  height: 1.25rem;
  width: auto;
  filter: invert(1);
}

.label {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.link {
  font-size: 0.8125rem;
  letter-spacing: 0.04em;
  color: var(--text);
  text-decoration: none;
  transition: color var(--dur) var(--ease);
}

.link:hover {
  color: var(--text-muted);
}

.social {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border: 1px solid var(--border);
  color: var(--text);
  transition: border-color var(--dur) var(--ease);
}

.social:hover {
  border-color: var(--brand-champagne);
}

.submit {
  align-self: flex-start;
}

.success {
  font-size: 0.8125rem;
  color: var(--success);
}

.error {
  font-size: 0.8125rem;
  color: var(--danger);
}

.copyright {
  margin-top: var(--sp-12);
  padding-top: var(--sp-6);
  border-top: 1px solid var(--border);
  font-size: 0.6875rem;
  letter-spacing: 0.08em;
  color: var(--text-muted);
}
```

- [ ] **Step 6: Run the footer test to verify it passes**

Run: `npx vitest run src/components/brand/SiteFooter.test.tsx`
Expected: PASS (5 tests).

- [ ] **Step 7: Swap the layout over and delete the old footer**

Replace the whole of `frontend/src/components/layout/PublicLayout.tsx` with:

```tsx
import { Outlet } from 'react-router-dom'
import { Stack, Box } from '@shehandon/vcs-ui'
import { SiteHeader } from '../brand/SiteHeader'
import { SiteFooter } from '../brand/SiteFooter'

export function PublicLayout() {
  return (
    <Stack direction="column" gap="0" style={{ minHeight: '100dvh' }}>
      <SiteHeader />
      <Box as="main" style={{ flex: 1 }}>
        <Outlet />
      </Box>
      <SiteFooter />
    </Stack>
  )
}
```

```bash
cd /Users/don/Desktop/Software/alienz
git rm frontend/src/components/layout/Footer.tsx frontend/src/components/layout/Footer.module.css
```

- [ ] **Step 8: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  88 passed (88)`, `Test Files  23 passed (23)`; build succeeds; `grep -rn "layout/Footer" frontend/src` (from the repo root) prints nothing.

- [ ] **Step 9: Update `CLAUDE.md`**

Replace ``shown in `SiteHeader` and `Footer`;`` with ``shown in `SiteHeader` and `SiteFooter`;`` (the "Brand name is **The Alienz**" line).

In the line starting `- CSS is CSS Modules (`.module.css`) per component.`, replace the sentence:

```
`applyBrandTheme()` (called in `main.tsx`) applies the vcs-ui `gilded` skin, comfy density and the espresso accent.
```

with:

```
`applyBrandTheme()` (called in `main.tsx`) applies the vcs-ui `gilded` skin, comfy density and the espresso accent. `theme.css` resets the gilded skin's gold `--accent-gradient` / `--glow` / `--bg-image`, and on dark surfaces (`data-mode="dark"`) sets a champagne accent with espresso text, so primary buttons there are champagne.
```

- [ ] **Step 10: Verify the theme and footer in the browser (controller)**

Open `http://localhost:5173/contact` and run:

```js
const main = getComputedStyle(document.querySelector('main button[type=submit]'))
const f = document.querySelector('footer')
const btn = getComputedStyle(f.querySelector('button[type=submit]'))
JSON.stringify({
  lightBg: main.backgroundColor, lightImage: main.backgroundImage, lightShadow: main.boxShadow,
  bodyImage: getComputedStyle(document.body).backgroundImage,
  footerBg: getComputedStyle(f).backgroundColor, footerAccentH: getComputedStyle(f).getPropertyValue('--accent-h').trim(),
  darkBg: btn.backgroundColor, darkImage: btn.backgroundImage, darkText: btn.color,
  logoFilter: getComputedStyle(f.querySelector('img')).filter,
  footerCols: getComputedStyle(f.firstElementChild).gridTemplateColumns.split(' ').length,
})
```

Expected at 1440 px:

```json
{"lightBg":"rgb(26, 23, 20)","lightImage":"none","lightShadow":"rgba(0, 0, 0, 0) 0px 0px 0px 0px","bodyImage":"none","footerBg":"rgb(23, 20, 17)","footerAccentH":"37","darkBg":"rgb(166, 133, 78)","darkImage":"none","darkText":"rgb(26, 23, 20)","logoFilter":"invert(1)","footerCols":2}
```

At 768 px `footerCols` is `2`; at 390 px it is `1`. Console shows no errors.

- [ ] **Step 11: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/styles/theme.css docs/superpowers/specs/2026-09-11-atelier-redesign-design.md \
  frontend/src/components/brand/contact.ts frontend/src/components/brand/SocialIcons.tsx \
  frontend/src/components/brand/SiteFooter.tsx frontend/src/components/brand/SiteFooter.module.css \
  frontend/src/components/brand/SiteFooter.test.tsx frontend/src/components/layout/PublicLayout.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: champagne dark-surface accent, flat gilded effects, SiteFooter

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 4: Wishlist state and `WishlistButton`

Spec §2.2 (`ProductCard` "wishlist heart") and §3.3 ("Wishlist button"). No storefront page adds to the wishlist today; the hearts are new UI built only on the existing `getWishlist`, `addToWishlist` and `removeFromWishlist` (D2). One provider loads the signed-in user's saved product ids once (instead of one request per card) and toggles them optimistically, reverting and rejecting on failure so the button can show a toast (spec §6: toast for background actions). Guests who press a heart go to `/auth/login`. The provider sits inside `AuthProvider` (it needs `useAuth`) and outside `BrowserRouter`. Verified: inside `ToastProvider`, `toast({ title, variant: 'danger' })` renders the title text.

**Files:**
- Create: `frontend/src/contexts/WishlistContext.tsx`
- Test: `frontend/src/contexts/WishlistContext.test.tsx`
- Create: `frontend/src/components/brand/WishlistButton.tsx`
- Create: `frontend/src/components/brand/WishlistButton.module.css`
- Test: `frontend/src/components/brand/WishlistButton.test.tsx`
- Modify: `frontend/src/App.tsx` (whole file)
- Modify: `CLAUDE.md` (structure + Frontend patterns)

**Interfaces:**
- Consumes: `getWishlist(): Promise<WishlistItem[]>`, `addToWishlist(product_id: string): Promise<void>`, `removeFromWishlist(product_id: string): Promise<void>` (`api/wishlist`); `useAuth()` (`hooks/useAuth`); vcs-ui `useToast`.
- Produces:
  - `export interface WishlistContextValue { readonly isWishlisted: (productId: string) => boolean; readonly toggle: (productId: string) => Promise<void> }`
  - `export function WishlistProvider(props: { readonly children: ReactNode }): JSX.Element`
  - `export function useWishlist(): WishlistContextValue` (throws outside the provider)
  - `export function WishlistButton(props: { readonly productId: string; readonly productName: string; readonly appearance?: 'icon' | 'labelled' }): JSX.Element` — `icon` is named `Save <productName> to wishlist`; `labelled` is named by its visible text `Save to wishlist`; both expose the state with `aria-pressed`.
  - Test convention for later tasks: a component that renders a `WishlistButton` is tested with `vi.mock('<path>/contexts/WishlistContext', () => ({ useWishlist: () => ({ isWishlisted: () => false, toggle: vi.fn() }) }))`, a mocked `hooks/useAuth`, and a `ToastProvider` + `MemoryRouter` wrapper.

- [ ] **Step 1: Write the failing context test**

Create `frontend/src/contexts/WishlistContext.test.tsx`:

```tsx
import type { ReactNode } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from '../types'
import { settle } from '../test-utils'
import { WishlistProvider, useWishlist } from './WishlistContext'

const mockGetWishlist = vi.hoisted(() => vi.fn())
const mockAdd = vi.hoisted(() => vi.fn())
const mockRemove = vi.hoisted(() => vi.fn())
const auth = vi.hoisted(() => {
  const state: { user: User | null } = { user: null }
  return state
})

vi.mock('../api/wishlist', () => ({
  getWishlist: mockGetWishlist,
  addToWishlist: mockAdd,
  removeFromWishlist: mockRemove,
}))
vi.mock('../hooks/useAuth', () => ({ useAuth: () => auth }))

const USER: User = {
  id: 'u1', email: 'ada@example.com', role: 'client', first_name: 'Ada', last_name: 'Lovelace',
  phone: '', is_active: true, created_at: '',
}

const savedItem = (productId: string) => ({ id: `w-${productId}`, user_id: 'u1', product_id: productId, created_at: '' })

function wrapper({ children }: { children: ReactNode }) {
  return <WishlistProvider>{children}</WishlistProvider>
}

beforeEach(() => {
  auth.user = null
  mockGetWishlist.mockReset()
  mockAdd.mockReset()
  mockRemove.mockReset()
})

describe('WishlistProvider', () => {
  it('loads the saved products of a signed-in user', async () => {
    auth.user = USER
    mockGetWishlist.mockResolvedValue([savedItem('p1')])
    const { result } = renderHook(() => useWishlist(), { wrapper })
    await waitFor(() => expect(result.current.isWishlisted('p1')).toBe(true))
    expect(result.current.isWishlisted('p2')).toBe(false)
  })

  it('does not load anything for guests', async () => {
    const { result } = renderHook(() => useWishlist(), { wrapper })
    await settle()
    expect(mockGetWishlist).not.toHaveBeenCalled()
    expect(result.current.isWishlisted('p1')).toBe(false)
  })

  it('adds an unsaved product and removes a saved one', async () => {
    auth.user = USER
    mockGetWishlist.mockResolvedValue([savedItem('p1')])
    mockAdd.mockResolvedValue(undefined)
    mockRemove.mockResolvedValue(undefined)
    const { result } = renderHook(() => useWishlist(), { wrapper })
    await waitFor(() => expect(result.current.isWishlisted('p1')).toBe(true))

    await act(() => result.current.toggle('p2'))
    expect(mockAdd).toHaveBeenCalledWith('p2')
    expect(result.current.isWishlisted('p2')).toBe(true)

    await act(() => result.current.toggle('p1'))
    expect(mockRemove).toHaveBeenCalledWith('p1')
    expect(result.current.isWishlisted('p1')).toBe(false)
  })

  it('reverts and rejects when the update fails', async () => {
    auth.user = USER
    mockGetWishlist.mockResolvedValue([])
    mockAdd.mockRejectedValue(new Error('offline'))
    const { result } = renderHook(() => useWishlist(), { wrapper })
    await settle()
    await act(async () => {
      await expect(result.current.toggle('p2')).rejects.toThrow('offline')
    })
    expect(result.current.isWishlisted('p2')).toBe(false)
  })

  it('throws outside the provider', () => {
    // React reports the render error on console.error; silence it for this test only.
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(() => renderHook(() => useWishlist())).toThrow('useWishlist must be used within WishlistProvider')
    consoleError.mockRestore()
  })
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run src/contexts/WishlistContext.test.tsx`
Expected: FAIL — `Failed to resolve import "./WishlistContext"`.

- [ ] **Step 3: Implement the context**

Create `frontend/src/contexts/WishlistContext.tsx`:

```tsx
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { addToWishlist, getWishlist, removeFromWishlist } from '../api/wishlist'
import { useAuth } from '../hooks/useAuth'

export interface WishlistContextValue {
  /** True when the signed-in user has saved the product. Always false for guests. */
  readonly isWishlisted: (productId: string) => boolean
  /** Saves or un-saves a product optimistically; reverts and rejects if the API call fails. */
  readonly toggle: (productId: string) => Promise<void>
}

const WishlistContext = createContext<WishlistContextValue | null>(null)

const EMPTY: ReadonlySet<string> = new Set()

function withToggled(ids: ReadonlySet<string>, productId: string): ReadonlySet<string> {
  const next = new Set(ids)
  if (next.has(productId)) next.delete(productId)
  else next.add(productId)
  return next
}

/** Holds the signed-in user's saved product ids for every wishlist heart. */
export function WishlistProvider({ children }: { readonly children: ReactNode }) {
  const { user } = useAuth()
  const [ids, setIds] = useState<ReadonlySet<string>>(EMPTY)

  useEffect(() => {
    setIds(EMPTY)
    if (!user) return
    let active = true
    getWishlist()
      .then((items) => {
        if (active) setIds(new Set(items.map((item) => item.product_id)))
      })
      .catch(() => {
        // Hearts fall back to "not saved"; the account wishlist page reports load errors.
        if (active) setIds(EMPTY)
      })
    return () => {
      active = false
    }
  }, [user])

  const isWishlisted = useCallback((productId: string) => ids.has(productId), [ids])

  const toggle = useCallback(
    async (productId: string) => {
      const wasSaved = ids.has(productId)
      setIds((prev) => withToggled(prev, productId))
      try {
        if (wasSaved) await removeFromWishlist(productId)
        else await addToWishlist(productId)
      } catch (err) {
        setIds((prev) => withToggled(prev, productId))
        throw err
      }
    },
    [ids],
  )

  const value = useMemo(() => ({ isWishlisted, toggle }), [isWishlisted, toggle])

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext)
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider')
  return ctx
}
```

`setIds(EMPTY)` with the shared `EMPTY` constant is a no-op re-render when the set is already empty (same reference), so guests never trigger an extra render.

- [ ] **Step 4: Run the context test to verify it passes**

Run: `npx vitest run src/contexts/WishlistContext.test.tsx`
Expected: PASS (5 tests), no stderr output.

- [ ] **Step 5: Write the failing button test**

Create `frontend/src/components/brand/WishlistButton.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ToastProvider } from '@shehandon/vcs-ui'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from '../../types'
import { WishlistButton } from './WishlistButton'

const mockToggle = vi.hoisted(() => vi.fn())
const saved = vi.hoisted(() => new Set<string>())
const auth = vi.hoisted(() => {
  const state: { user: User | null } = { user: null }
  return state
})

vi.mock('../../hooks/useAuth', () => ({ useAuth: () => auth }))
vi.mock('../../contexts/WishlistContext', () => ({
  useWishlist: () => ({ isWishlisted: (id: string) => saved.has(id), toggle: mockToggle }),
}))

const USER: User = {
  id: 'u1', email: 'ada@example.com', role: 'client', first_name: 'Ada', last_name: 'Lovelace',
  phone: '', is_active: true, created_at: '',
}

function renderButton(appearance?: 'icon' | 'labelled') {
  render(
    <ToastProvider>
      <MemoryRouter initialEntries={['/shop']}>
        <Routes>
          <Route path="/shop" element={<WishlistButton productId="p1" productName="Blue Dress" appearance={appearance} />} />
          <Route path="/auth/login" element={<p>login page</p>} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  )
}

beforeEach(() => {
  auth.user = null
  saved.clear()
  mockToggle.mockReset()
})

describe('WishlistButton', () => {
  it('shows a saved product as pressed', () => {
    auth.user = USER
    saved.add('p1')
    renderButton()
    expect(screen.getByRole('button', { name: 'Save Blue Dress to wishlist' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('toggles the product for a signed-in user', async () => {
    auth.user = USER
    mockToggle.mockResolvedValue(undefined)
    renderButton()
    const button = screen.getByRole('button', { name: 'Save Blue Dress to wishlist' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(button)
    expect(mockToggle).toHaveBeenCalledWith('p1')
  })

  it('sends guests to the login page', async () => {
    renderButton()
    await userEvent.click(screen.getByRole('button', { name: 'Save Blue Dress to wishlist' }))
    expect(screen.getByText('login page')).toBeInTheDocument()
    expect(mockToggle).not.toHaveBeenCalled()
  })

  it('shows a toast when the update fails', async () => {
    auth.user = USER
    mockToggle.mockRejectedValue(new Error('offline'))
    renderButton()
    await userEvent.click(screen.getByRole('button', { name: 'Save Blue Dress to wishlist' }))
    expect(await screen.findByText('Could not update your wishlist')).toBeInTheDocument()
  })

  it('is named by its visible text in the labelled appearance', () => {
    auth.user = USER
    renderButton('labelled')
    expect(screen.getByRole('button', { name: 'Save to wishlist' })).toHaveAttribute('aria-pressed', 'false')
  })
})
```

- [ ] **Step 6: Run it to verify it fails**

Run: `npx vitest run src/components/brand/WishlistButton.test.tsx`
Expected: FAIL — `Failed to resolve import "./WishlistButton"`.

- [ ] **Step 7: Implement the button**

Create `frontend/src/components/brand/WishlistButton.tsx`:

```tsx
import { Heart } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useToast } from '@shehandon/vcs-ui'
import { useAuth } from '../../hooks/useAuth'
import { useWishlist } from '../../contexts/WishlistContext'
import styles from './WishlistButton.module.css'

interface Props {
  readonly productId: string
  /** Used in the icon button's accessible name, exactly as received. */
  readonly productName: string
  /** `icon`: heart only (product cards). `labelled`: heart + text (product page). */
  readonly appearance?: 'icon' | 'labelled'
}

/** Wishlist heart. Guests are sent to log in; failures show a toast. */
export function WishlistButton({ productId, productName, appearance = 'icon' }: Props) {
  const { user } = useAuth()
  const { isWishlisted, toggle } = useWishlist()
  const { toast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const saved = user !== null && isWishlisted(productId)

  const handleClick = () => {
    if (!user) {
      navigate('/auth/login', { state: { from: location } })
      return
    }
    toggle(productId).catch(() => {
      toast({ title: 'Could not update your wishlist', description: 'Please try again.', variant: 'danger' })
    })
  }

  const heart = <Heart size={16} strokeWidth={1.5} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />

  if (appearance === 'labelled') {
    return (
      <button type="button" aria-pressed={saved} onClick={handleClick} className={styles.labelled}>
        {heart}
        <span>Save to wishlist</span>
      </button>
    )
  }

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`Save ${productName} to wishlist`}
      onClick={handleClick}
      className={styles.icon}
    >
      {heart}
    </button>
  )
}
```

Create `frontend/src/components/brand/WishlistButton.module.css`:

```css
.icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border: 0;
  background: var(--surface);
  color: var(--text);
  cursor: pointer;
  transition: color var(--dur) var(--ease);
}

.labelled {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-2);
  padding: 0;
  border: 0;
  background: none;
  color: var(--text);
  cursor: pointer;
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  transition: color var(--dur) var(--ease);
}

/* Saved and hover states use bronze (5.69:1 on parchment). */
.icon:hover,
.labelled:hover,
.icon[aria-pressed='true'],
.labelled[aria-pressed='true'] {
  color: var(--brand-bronze);
}

.icon:focus-visible,
.labelled:focus-visible {
  outline: none;
  box-shadow: var(--ring);
}
```

- [ ] **Step 8: Run the button test to verify it passes**

Run: `npx vitest run src/components/brand/WishlistButton.test.tsx`
Expected: PASS (5 tests).

- [ ] **Step 9: Mount the provider**

Replace the whole of `frontend/src/App.tsx` with:

```tsx
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ToastProvider } from '@shehandon/vcs-ui'
import { AuthProvider } from './contexts/AuthContext'
import { ConfirmProvider } from './contexts/ConfirmContext'
import { WishlistProvider } from './contexts/WishlistContext'
import { ConfirmDialog } from './components/ui/ConfirmDialog'
import { RequireAuth } from './components/guards/RequireAuth'
import { RequireAdmin } from './components/guards/RequireAdmin'
import { RequireOwner } from './components/guards/RequireOwner'
import { PublicLayout } from './components/layout/PublicLayout'
import { AdminLayout } from './components/layout/AdminLayout'
import { MaintenancePage } from './pages/public/MaintenancePage'
import { HomePage } from './pages/public/HomePage'
import { ShopPage } from './pages/public/ShopPage'
import { ProductDetailPage } from './pages/public/ProductDetailPage'
import { ContactPage } from './pages/public/ContactPage'
import { LoginPage } from './pages/auth/LoginPage'
import { RegisterPage } from './pages/auth/RegisterPage'
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage'
import { ConfirmEmailPage } from './pages/auth/ConfirmEmailPage'
import { AccountDashboardPage } from './pages/account/AccountDashboardPage'
import { OrdersPage } from './pages/account/OrdersPage'
import { WishlistPage } from './pages/account/WishlistPage'
import { ProfilePage } from './pages/account/ProfilePage'
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage'
import { ProductsPage } from './pages/admin/ProductsPage'
import { ProductFormPage } from './pages/admin/ProductFormPage'
import { CategoriesPage } from './pages/admin/CategoriesPage'
import { CollaboratorsAdminPage } from './pages/admin/CollaboratorsAdminPage'
import { EnquiriesPage } from './pages/admin/EnquiriesPage'
import { ClientsPage } from './pages/admin/ClientsPage'
import { SettingsPage } from './pages/admin/SettingsPage'
import { ColorsAndSizesPage } from './pages/admin/ColorsAndSizesPage'
import { AttributesPage } from './pages/admin/AttributesPage'

export default function App() {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <AuthProvider>
          <WishlistProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/maintenance" element={<MaintenancePage />} />
                {/* Auth pages render standalone (no navbar/footer) — the
                    split-screen AuthLayout is a full-viewport experience. */}
                <Route path="/auth/login" element={<LoginPage />} />
                <Route path="/auth/register" element={<RegisterPage />} />
                <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/auth/confirm-email" element={<ConfirmEmailPage />} />
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/shop" element={<ShopPage />} />
                  <Route path="/shop/:slug" element={<ProductDetailPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route element={<RequireAuth />}>
                    <Route path="/account" element={<AccountDashboardPage />} />
                    <Route path="/account/orders" element={<OrdersPage />} />
                    <Route path="/account/wishlist" element={<WishlistPage />} />
                    <Route path="/account/profile" element={<ProfilePage />} />
                  </Route>
                </Route>
                <Route element={<RequireAdmin />}>
                  <Route element={<AdminLayout />}>
                    <Route path="/admin" element={<AdminDashboardPage />} />
                    <Route path="/admin/products" element={<ProductsPage />} />
                    <Route path="/admin/products/new" element={<ProductFormPage />} />
                    <Route path="/admin/products/:id" element={<ProductFormPage />} />
                    <Route path="/admin/categories" element={<CategoriesPage />} />
                    <Route path="/admin/collaborators" element={<CollaboratorsAdminPage />} />
                    <Route path="/admin/enquiries" element={<EnquiriesPage />} />
                    <Route path="/admin/clients" element={<ClientsPage />} />
                    <Route path="/admin/colors-sizes" element={<ColorsAndSizesPage />} />
                    <Route path="/admin/attributes" element={<AttributesPage />} />
                    <Route element={<RequireOwner />}>
                      <Route path="/admin/settings" element={<SettingsPage />} />
                    </Route>
                  </Route>
                </Route>
              </Routes>
            </BrowserRouter>
          </WishlistProvider>
          <ConfirmDialog />
        </AuthProvider>
      </ConfirmProvider>
    </ToastProvider>
  )
}
```

- [ ] **Step 10: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  98 passed (98)`, `Test Files  25 passed (25)`; build succeeds.

- [ ] **Step 11: Update `CLAUDE.md`**

Replace:

```
│       ├── contexts/    # AuthContext (access token state, refresh logic), ConfirmContext
```

with:

```
│       ├── contexts/    # AuthContext (access token state, refresh logic), ConfirmContext, WishlistContext (saved product ids)
```

and insert after the line starting `- Component tests that render something which fetches`:

```
- Wishlist hearts: `WishlistProvider` (mounted in `App.tsx`, inside `AuthProvider`) loads the signed-in user's saved product ids once; `components/brand/WishlistButton` toggles them and sends guests to `/auth/login`. Tests of anything that renders a `WishlistButton` mock `contexts/WishlistContext` and `hooks/useAuth` and wrap in `ToastProvider` + `MemoryRouter`.
```

- [ ] **Step 12: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/contexts/WishlistContext.tsx frontend/src/contexts/WishlistContext.test.tsx \
  frontend/src/components/brand/WishlistButton.tsx frontend/src/components/brand/WishlistButton.module.css \
  frontend/src/components/brand/WishlistButton.test.tsx frontend/src/App.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: add wishlist state and WishlistButton

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 5: Brand `ProductCard` + `ProductCardSkeleton` (replaces the `ui/` versions)

Spec §2.2 `ProductCard`: 3:4 image, hover swap to the second image + zoom (`scale(1.03)`, §1.3), serif name, Bronze price, wishlist heart; square corners (the old card used `border-radius: 12px`). Verified: vcs-ui `Card` renders a `<div class="_card _card--outline …">` (flat styling is applied through our class, as the old card did), `AspectRatio` wraps its children in `<div style="--aspect-ratio: 3 / 4">`, `Skeleton` is `aria-hidden="true"`. The heart is a sibling of the card link (a button inside `<a>` is invalid HTML), positioned over the image. Card images use `alt=""` because the link is already named by the product name and price. Product names render exactly as received (D10).

D4: this task deletes `ui/ProductCard*` and `ui/ProductCardSkeleton*` and repoints every import. `HomePage`, `ShopPage` and `ProductDetailPage` only change their import line here (they are rebuilt in Tasks 8, 11, 14). `WishlistPage` (account, Plan 3) passes `showWishlist={false}` so it looks and behaves exactly as today (its own Remove button stays the only wishlist action there). `ui/FadeImage` stays — the new card uses it.

This task also adds `src/test-fixtures.ts` so later tests build typed `Product` / `ProductImage` values without repeating every field.

**Files:**
- Create: `frontend/src/test-fixtures.ts`
- Create: `frontend/src/components/brand/productImages.ts`
- Test: `frontend/src/components/brand/productImages.test.ts`
- Create: `frontend/src/components/brand/formatPrice.ts`
- Test: `frontend/src/components/brand/formatPrice.test.ts`
- Create: `frontend/src/components/brand/ProductCard.tsx`
- Create: `frontend/src/components/brand/ProductCard.module.css`
- Test: `frontend/src/components/brand/ProductCard.test.tsx`
- Delete: `frontend/src/components/ui/ProductCard.tsx`, `ProductCard.module.css`, `ProductCardSkeleton.tsx`, `ProductCardSkeleton.module.css`
- Modify: `frontend/src/pages/public/HomePage.tsx:6-7`, `frontend/src/pages/public/ShopPage.tsx:8-9`, `frontend/src/pages/public/ProductDetailPage.tsx:12`
- Modify: `frontend/src/pages/account/WishlistPage.tsx:4`, `:51`
- Modify: `frontend/src/pages/account/WishlistPage.test.tsx:18-21`
- Modify: `CLAUDE.md` (product image line)

**Interfaces:**
- Consumes: `WishlistButton` (Task 4); `FadeImage` (`components/ui/FadeImage`, props `{ src: string; alt: string; className?: string }`); vcs-ui `Card`, `CardMedia`, `CardBody`, `AspectRatio`, `Skeleton`.
- Produces:
  - `export function makeImage(overrides?: Partial<ProductImage>): ProductImage`, `export function makeProduct(overrides?: Partial<Product>): Product`, `export function makeProducts(count: number): Product[]` (ids `p1…pN`, slugs `piece-1…`, names `Piece 1…`) from `src/test-fixtures`
  - `export function primaryImage(images: readonly ProductImage[]): ProductImage | undefined`
  - `export function secondaryImage(images: readonly ProductImage[]): ProductImage | undefined`
  - `export function orderedImages(images: readonly ProductImage[]): ProductImage[]` (primary first, then by `sort_order`) from `components/brand/productImages`
  - `export function formatPrice(price: number): string` (`€49.00`) from `components/brand/formatPrice`
  - `export function ProductCard(props: { readonly product: Product; readonly showWishlist?: boolean }): JSX.Element`
  - `export function ProductCardSkeleton(): JSX.Element` from `components/brand/ProductCard`

- [ ] **Step 1: Add the test fixtures**

Create `frontend/src/test-fixtures.ts`:

```ts
import type { Product, ProductImage } from './types'

export function makeImage(overrides: Partial<ProductImage> = {}): ProductImage {
  return {
    id: 'img-1',
    product_id: 'p1',
    url: 'https://cdn.test/p1-1.webp',
    thumbnail_url: 'https://cdn.test/p1-1-thumb.webp',
    is_primary: false,
    sort_order: 0,
    ...overrides,
  }
}

export function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p1',
    name: 'Blue Dress',
    slug: 'blue-dress',
    description: '',
    price: 49,
    category_id: null,
    category_ids: [],
    sizes: [],
    colors: [],
    models: [],
    fits: [],
    materials: [],
    accessory_styles: [],
    is_active: true,
    is_featured: false,
    images: [],
    created_at: '',
    updated_at: '',
    ...overrides,
  }
}

/** `count` products with ids p1…pN, slugs piece-1…piece-N and names "Piece 1"…"Piece N". */
export function makeProducts(count: number): Product[] {
  return Array.from({ length: count }, (_, i) =>
    makeProduct({ id: `p${i + 1}`, slug: `piece-${i + 1}`, name: `Piece ${i + 1}` }),
  )
}
```

- [ ] **Step 2: Write the failing helper tests**

Create `frontend/src/components/brand/productImages.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { makeImage } from '../../test-fixtures'
import { orderedImages, primaryImage, secondaryImage } from './productImages'

const a = makeImage({ id: 'a', sort_order: 2 })
const b = makeImage({ id: 'b', sort_order: 0 })
const c = makeImage({ id: 'c', sort_order: 1, is_primary: true })

describe('productImages', () => {
  it('primaryImage prefers the image flagged as primary', () => {
    expect(primaryImage([a, b, c])?.id).toBe('c')
  })

  it('primaryImage falls back to the lowest sort_order', () => {
    expect(primaryImage([a, b])?.id).toBe('b')
  })

  it('primaryImage is undefined without images', () => {
    expect(primaryImage([])).toBeUndefined()
  })

  it('secondaryImage is the next image by sort_order that is not the primary', () => {
    expect(secondaryImage([a, b, c])?.id).toBe('b')
    expect(secondaryImage([c])).toBeUndefined()
  })

  it('orderedImages puts the primary first, then sort_order', () => {
    expect(orderedImages([a, b, c]).map((i) => i.id)).toEqual(['c', 'b', 'a'])
  })
})
```

Create `frontend/src/components/brand/formatPrice.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { formatPrice } from './formatPrice'

describe('formatPrice', () => {
  it('formats euros with two decimals', () => {
    expect(formatPrice(49)).toBe('€49.00')
    expect(formatPrice(1234.5)).toBe('€1234.50')
  })
})
```

- [ ] **Step 3: Run them to verify they fail**

Run: `npx vitest run src/components/brand/productImages.test.ts src/components/brand/formatPrice.test.ts`
Expected: FAIL — `Failed to resolve import "./productImages"` and `"./formatPrice"`.

- [ ] **Step 4: Implement the helpers**

Create `frontend/src/components/brand/productImages.ts`:

```ts
import type { ProductImage } from '../../types'

function bySortOrder(images: readonly ProductImage[]): ProductImage[] {
  return [...images].sort((a, b) => a.sort_order - b.sort_order)
}

/** The image flagged primary, else the first by sort_order. */
export function primaryImage(images: readonly ProductImage[]): ProductImage | undefined {
  return images.find((i) => i.is_primary) ?? bySortOrder(images)[0]
}

/** The first image by sort_order that is not the primary one (the card's hover image). */
export function secondaryImage(images: readonly ProductImage[]): ProductImage | undefined {
  const primary = primaryImage(images)
  return bySortOrder(images).find((i) => i.id !== primary?.id)
}

/** Gallery order: the primary image first, then the rest by sort_order. */
export function orderedImages(images: readonly ProductImage[]): ProductImage[] {
  const primary = primaryImage(images)
  if (!primary) return []
  return [primary, ...bySortOrder(images).filter((i) => i.id !== primary.id)]
}
```

Create `frontend/src/components/brand/formatPrice.ts`:

```ts
/** Prices are euros with two decimals, e.g. €49.00 (the format the storefront has always used). */
export function formatPrice(price: number): string {
  return `€${price.toFixed(2)}`
}
```

- [ ] **Step 5: Run the helper tests to verify they pass**

Run: `npx vitest run src/components/brand/productImages.test.ts src/components/brand/formatPrice.test.ts`
Expected: PASS (6 tests).

- [ ] **Step 6: Write the failing card test**

Create `frontend/src/components/brand/ProductCard.test.tsx`:

```tsx
import type { ReactElement } from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ToastProvider } from '@shehandon/vcs-ui'
import { describe, expect, it, vi } from 'vitest'
import { makeImage, makeProduct } from '../../test-fixtures'
import { ProductCard, ProductCardSkeleton } from './ProductCard'

vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: null }) }))
vi.mock('../../contexts/WishlistContext', () => ({
  useWishlist: () => ({ isWishlisted: () => false, toggle: vi.fn() }),
}))

function renderCard(ui: ReactElement) {
  return render(
    <ToastProvider>
      <MemoryRouter>{ui}</MemoryRouter>
    </ToastProvider>,
  )
}

describe('ProductCard', () => {
  it('links to the product page with its name and price', () => {
    renderCard(<ProductCard product={makeProduct({ price: 49.99 })} />)
    expect(screen.getByRole('link', { name: /Blue Dress/ })).toHaveAttribute('href', '/shop/blue-dress')
    expect(screen.getByRole('heading', { level: 3, name: 'Blue Dress' })).toBeInTheDocument()
    expect(screen.getByText('€49.99')).toBeInTheDocument()
  })

  it('renders the name exactly as received', () => {
    renderCard(<ProductCard product={makeProduct({ name: 'robe noire ( Price, Size, Materiel)' })} />)
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(/^robe noire \( Price, Size, Materiel\)$/)
  })

  it('shows the primary thumbnail first and the second image for the hover swap', () => {
    const images = [
      makeImage({ id: 'a', thumbnail_url: 'a-thumb.webp', sort_order: 1 }),
      makeImage({ id: 'b', thumbnail_url: 'b-thumb.webp', sort_order: 0, is_primary: true }),
    ]
    const { container } = renderCard(<ProductCard product={makeProduct({ images })} />)
    expect([...container.querySelectorAll('img')].map((img) => img.getAttribute('src'))).toEqual(['b-thumb.webp', 'a-thumb.webp'])
  })

  it('shows a placeholder when the product has no images', () => {
    const { container } = renderCard(<ProductCard product={makeProduct()} />)
    expect(container.querySelector('img')).toBeNull()
  })

  it('shows the wishlist heart unless it is turned off', () => {
    const { unmount } = renderCard(<ProductCard product={makeProduct()} />)
    expect(screen.getByRole('button', { name: 'Save Blue Dress to wishlist' })).toBeInTheDocument()
    unmount()
    renderCard(<ProductCard product={makeProduct()} showWishlist={false} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})

describe('ProductCardSkeleton', () => {
  it('is hidden from assistive technology', () => {
    const { container } = render(<ProductCardSkeleton />)
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
  })
})
```

- [ ] **Step 7: Run it to verify it fails**

Run: `npx vitest run src/components/brand/ProductCard.test.tsx`
Expected: FAIL — `Failed to resolve import "./ProductCard"`.

- [ ] **Step 8: Implement the card**

Create `frontend/src/components/brand/ProductCard.tsx`:

```tsx
import { Link } from 'react-router-dom'
import { AspectRatio, Card, CardBody, CardMedia, Skeleton } from '@shehandon/vcs-ui'
import type { Product } from '../../types'
import { FadeImage } from '../ui/FadeImage'
import { formatPrice } from './formatPrice'
import { primaryImage, secondaryImage } from './productImages'
import { WishlistButton } from './WishlistButton'
import styles from './ProductCard.module.css'

interface Props {
  readonly product: Product
  /** Shows the wishlist heart (default). The account wishlist page turns it off. */
  readonly showWishlist?: boolean
}

/** 3:4 product card: hover swaps to the second image and zooms; serif name, bronze price. */
export function ProductCard({ product, showWishlist = true }: Props) {
  const primary = primaryImage(product.images)
  const secondary = secondaryImage(product.images)

  return (
    <Card padding="none" className={styles.card}>
      <Link to={`/shop/${product.slug}`} className={styles.link}>
        <CardMedia className={styles.media}>
          <AspectRatio ratio="3 / 4" className={styles.frame}>
            {primary ? (
              <>
                <FadeImage src={primary.thumbnail_url} alt="" className={styles.image} />
                {secondary && (
                  <img src={secondary.thumbnail_url} alt="" loading="lazy" className={`${styles.image} ${styles.hoverImage}`} />
                )}
              </>
            ) : (
              <span className={styles.placeholder} aria-hidden="true" />
            )}
          </AspectRatio>
        </CardMedia>
        <CardBody className={styles.body}>
          <h3 className={styles.name}>{product.name}</h3>
          <p className={styles.price}>{formatPrice(product.price)}</p>
        </CardBody>
      </Link>
      {showWishlist && (
        <div className={styles.wishlist}>
          <WishlistButton productId={product.id} productName={product.name} />
        </div>
      )}
    </Card>
  )
}

/** Loading placeholder with the card's exact footprint (no layout shift). */
export function ProductCardSkeleton() {
  return (
    <div className={styles.card} aria-hidden="true">
      <AspectRatio ratio="3 / 4" className={styles.frame}>
        <Skeleton variant="rect" animation="shimmer" className={styles.skeletonImage} />
      </AspectRatio>
      <div className={styles.body}>
        <Skeleton variant="text" animation="shimmer" className={styles.skeletonName} />
        <Skeleton variant="text" animation="shimmer" className={styles.skeletonPrice} />
      </div>
    </div>
  )
}
```

Create `frontend/src/components/brand/ProductCard.module.css`:

```css
/* vcs-ui Card defaults to an outlined glass panel; product cards are flat. */
.card {
  position: relative;
  border: none;
  background: none;
}

.link {
  display: block;
  color: inherit;
  text-decoration: none;
}

.media {
  padding: 0;
}

.frame {
  position: relative;
  overflow: hidden;
  background: var(--bg-subtle);
}

.image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 400ms ease, opacity 300ms ease;
}

.hoverImage {
  opacity: 0;
}

.link:hover .image {
  transform: scale(1.03);
}

.link:hover .hoverImage {
  opacity: 1;
}

.placeholder {
  position: absolute;
  inset: 0;
  background: var(--bg-subtle);
}

.body {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  padding: var(--sp-3) 0 0;
}

/* The name is data: no text-transform. */
.name {
  font-family: var(--font-display);
  font-size: 1.125rem;
  font-weight: 500;
  line-height: 1.2;
  color: var(--text);
}

/* Bronze, 5.31:1 on ivory. */
.price {
  font-size: 0.8125rem;
  letter-spacing: 0.06em;
  color: var(--brand-bronze);
}

.wishlist {
  position: absolute;
  top: var(--sp-2);
  right: var(--sp-2);
}

.skeletonImage {
  width: 100%;
  height: 100%;
}

.skeletonName {
  width: 65%;
  height: 1.125rem;
}

.skeletonPrice {
  width: 3.25rem;
  height: 0.8125rem;
}
```

- [ ] **Step 9: Run the card test to verify it passes**

Run: `npx vitest run src/components/brand/ProductCard.test.tsx`
Expected: PASS (6 tests).

- [ ] **Step 10: Repoint every import and delete the old card**

In `frontend/src/pages/public/HomePage.tsx` and `frontend/src/pages/public/ShopPage.tsx`, replace the two lines:

```tsx
import { ProductCard } from '../../components/ui/ProductCard'
import { ProductCardSkeleton } from '../../components/ui/ProductCardSkeleton'
```

with:

```tsx
import { ProductCard, ProductCardSkeleton } from '../../components/brand/ProductCard'
```

In `frontend/src/pages/public/ProductDetailPage.tsx` and `frontend/src/pages/account/WishlistPage.tsx`, replace:

```tsx
import { ProductCard } from '../../components/ui/ProductCard'
```

with:

```tsx
import { ProductCard } from '../../components/brand/ProductCard'
```

In `frontend/src/pages/account/WishlistPage.tsx`, replace:

```tsx
              {item.product && <ProductCard product={item.product} />}
```

with:

```tsx
              {item.product && <ProductCard product={item.product} showWishlist={false} />}
```

In `frontend/src/pages/account/WishlistPage.test.tsx`, replace:

```tsx
// Mock ProductCard to simplify testing
vi.mock('../../components/ui/ProductCard', () => ({
```

with:

```tsx
// Mock ProductCard to simplify testing
vi.mock('../../components/brand/ProductCard', () => ({
```

Delete the old files:

```bash
cd /Users/don/Desktop/Software/alienz
git rm frontend/src/components/ui/ProductCard.tsx frontend/src/components/ui/ProductCard.module.css \
  frontend/src/components/ui/ProductCardSkeleton.tsx frontend/src/components/ui/ProductCardSkeleton.module.css
```

- [ ] **Step 11: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  110 passed (110)`, `Test Files  28 passed (28)`; build succeeds; `grep -rn "ui/ProductCard" frontend/src` (from the repo root) prints nothing.

- [ ] **Step 12: Update `CLAUDE.md`**

Replace:

```
- Product images use `border-radius: 12px` on the image wrapper (not the card). `ImageGallery` main image uses `border-radius: 12px`, thumbnails use `border-radius: 8px`.
```

with:

```
- Product imagery is square-cornered like everything else. `components/brand/ProductCard` shows a 3:4 thumbnail that swaps to the second image and zooms (`scale(1.03)`) on hover, a Cormorant name rendered exactly as received, a bronze price (`formatPrice`) and a wishlist heart. `ImageGallery` main image uses `border-radius: 12px`, thumbnails use `border-radius: 8px`.
```

and replace:

```
- Component tests that render something which fetches must let mocked requests settle inside `act()`: `await screen.findBy…` on the final state, or `await settle()` from `src/test-utils.ts`.
```

with:

```
- Component tests that render something which fetches must let mocked requests settle inside `act()`: `await screen.findBy…` on the final state, or `await settle()` from `src/test-utils.ts`. Build typed test values with `makeProduct`, `makeImage` and `makeProducts` from `src/test-fixtures.ts`.
```

- [ ] **Step 13: Verify the card in the browser (controller)**

Open `http://localhost:5173/shop` at 1440 px and run:

```js
const cards = [...document.querySelectorAll('main a[href^="/shop/"]')]
const frame = cards[0].querySelector('img').parentElement
JSON.stringify({
  hasCards: cards.length > 0,
  heartPerCard: document.querySelectorAll('main button[aria-label$=" to wishlist"]').length === cards.length,
  radius: getComputedStyle(frame).borderTopLeftRadius,
  price: getComputedStyle(cards[0].querySelector('p')).color,
  nameFont: getComputedStyle(cards[0].querySelector('h3')).fontFamily,
})
```

Expected:

```json
{"hasCards":true,"heartPerCard":true,"radius":"0px","price":"rgb(122, 95, 48)","nameFont":"Cormorant, Georgia, serif"}
```

Hover a card that has two or more images: the second image fades in and the image zooms slightly. Console shows no errors.

- [ ] **Step 14: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/test-fixtures.ts frontend/src/components/brand/productImages.ts \
  frontend/src/components/brand/productImages.test.ts frontend/src/components/brand/formatPrice.ts \
  frontend/src/components/brand/formatPrice.test.ts frontend/src/components/brand/ProductCard.tsx \
  frontend/src/components/brand/ProductCard.module.css frontend/src/components/brand/ProductCard.test.tsx \
  frontend/src/pages/public/HomePage.tsx frontend/src/pages/public/ShopPage.tsx \
  frontend/src/pages/public/ProductDetailPage.tsx frontend/src/pages/account/WishlistPage.tsx \
  frontend/src/pages/account/WishlistPage.test.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: brand ProductCard with hover swap and wishlist heart

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 6: `ProductGrid` with the "See more" rule

Spec §2.2 `ProductGrid` and D8. The grid has 2 columns below `lg` and 4 from `lg` (1024px) — "4 columns desktop, 2 columns mobile" (D8); tablets get 2 because four 3:4 cards in a 720px container are too small to read. With `c` columns, a trailing tile sits alone on its row exactly when `(n + 1) % c === 1`, i.e. when the product count `n` is a multiple of `c`. An odd `n` is a multiple of neither 2 nor 4, so the algorithm is: **show `n` products when `n` is odd, `n − 1` when `n` is even, and nothing at all (no tile) when `n` is 0.** This is the same rule the current home page applies for 4 columns, extended to cover 2. Verified: vcs-ui `Grid` accepts `as` and writes responsive columns as CSS variables (`--grid-cols-base`, `--grid-cols-lg`). The grid is a list (`<ul>` / `<li>`) so screen readers announce the item count. The "See more" tile uses plain CSS `aspect-ratio: 3 / 4` so it lines up with the card images.

**Files:**
- Create: `frontend/src/components/brand/ProductGrid.tsx`
- Create: `frontend/src/components/brand/ProductGrid.module.css`
- Test: `frontend/src/components/brand/ProductGrid.test.tsx`

**Interfaces:**
- Consumes: `ProductCard`, `ProductCardSkeleton` (Task 5); `makeProducts` (Task 5 fixtures); vcs-ui `Grid`.
- Produces:
  - `export function productsBesideSeeMore(count: number): number`
  - `export interface ProductGridSeeMore { readonly to: string; readonly label?: string }` (label defaults to `See more`)
  - `export function ProductGrid(props: { readonly label: string; readonly products: readonly Product[]; readonly seeMore?: ProductGridSeeMore; readonly loading?: boolean; readonly skeletonCount?: number; readonly showWishlist?: boolean }): JSX.Element | null` — `label` is the list's accessible name; `skeletonCount` defaults to 8; `showWishlist` defaults to `true`; returns `null` when there is nothing to show.

- [ ] **Step 1: Write the failing test**

Create `frontend/src/components/brand/ProductGrid.test.tsx`:

```tsx
import type { ReactElement } from 'react'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { makeProducts } from '../../test-fixtures'
import { ProductGrid, productsBesideSeeMore } from './ProductGrid'

const SEE_MORE = { to: '/shop' }

function renderGrid(ui: ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>)
}

describe('productsBesideSeeMore', () => {
  it('keeps odd counts, drops one from even counts and shows nothing for zero', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 12].map((n) => productsBesideSeeMore(n))).toEqual([0, 1, 1, 3, 3, 5, 5, 7, 7, 11])
  })

  it('never leaves the tile alone on a 2- or 4-column row', () => {
    for (let n = 1; n <= 24; n += 1) {
      const shown = productsBesideSeeMore(n)
      const tiles = shown + 1
      expect(shown).toBeGreaterThan(0)
      expect(tiles % 2).not.toBe(1)
      expect(tiles % 4).not.toBe(1)
    }
  })
})

describe('ProductGrid', () => {
  it('shows seven products and the See more tile', () => {
    renderGrid(<ProductGrid label="Featured pieces" products={makeProducts(7)} seeMore={SEE_MORE} showWishlist={false} />)
    const list = screen.getByRole('list', { name: 'Featured pieces' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(8)
    expect(within(list).getByRole('link', { name: 'See more' })).toHaveAttribute('href', '/shop')
  })

  it('drops the last product when an even count would orphan See more', () => {
    renderGrid(<ProductGrid label="Featured pieces" products={makeProducts(8)} seeMore={SEE_MORE} showWishlist={false} />)
    const names = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(names).toEqual(['Piece 1', 'Piece 2', 'Piece 3', 'Piece 4', 'Piece 5', 'Piece 6', 'Piece 7'])
    expect(screen.getAllByRole('listitem')).toHaveLength(8)
  })

  it('shows every product when there is no See more tile', () => {
    renderGrid(<ProductGrid label="Products" products={makeProducts(4)} showWishlist={false} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(4)
    expect(screen.queryByRole('link', { name: 'See more' })).not.toBeInTheDocument()
  })

  it('renders nothing without products', () => {
    const { container } = renderGrid(<ProductGrid label="Featured pieces" products={[]} seeMore={SEE_MORE} />)
    expect(container.firstChild).toBeNull()
  })

  it('shows skeletons while loading', () => {
    renderGrid(<ProductGrid label="Products" products={[]} loading skeletonCount={4} />)
    const list = screen.getByRole('list', { name: 'Products' })
    expect(list).toHaveAttribute('aria-busy', 'true')
    expect(within(list).getAllByRole('listitem')).toHaveLength(4)
  })
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run src/components/brand/ProductGrid.test.tsx`
Expected: FAIL — `Failed to resolve import "./ProductGrid"`.

- [ ] **Step 3: Implement the grid**

Create `frontend/src/components/brand/ProductGrid.tsx`:

```tsx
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
export function ProductGrid({ label, products, seeMore, loading = false, skeletonCount = 8, showWishlist = true }: Props) {
  if (loading) {
    return (
      <Grid as="ul" aria-label={label} aria-busy="true" columns={COLUMNS} gap={GAP} className={styles.grid}>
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
    <Grid as="ul" aria-label={label} columns={COLUMNS} gap={GAP} className={styles.grid}>
      {shown.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} showWishlist={showWishlist} />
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

Create `frontend/src/components/brand/ProductGrid.module.css`:

```css
.grid {
  list-style: none;
}

/* Same 3:4 footprint as a card image, so the tile lines up with the row. */
.seeMore {
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 3 / 4;
  border: 1px solid var(--border);
  background: var(--bg-subtle);
  color: var(--text);
  text-decoration: none;
  transition: border-color var(--dur) var(--ease);
}

.seeMore:hover {
  border-color: var(--brand-champagne);
}

.seeMoreLabel {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-2);
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.22em;
  text-transform: uppercase;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/components/brand/ProductGrid.test.tsx`
Expected: PASS (7 tests).

- [ ] **Step 5: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  117 passed (117)`, `Test Files  29 passed (29)`; build succeeds.

- [ ] **Step 6: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/components/brand/ProductGrid.tsx frontend/src/components/brand/ProductGrid.module.css \
  frontend/src/components/brand/ProductGrid.test.tsx
git commit -F- <<'EOF'
feat: add ProductGrid that never orphans the See more tile

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 7: `EditorialHero` and `CategoryTile`

Spec §2.2 `EditorialHero` (split hero: image, kicker, headline with italic accent, CTA) and `CategoryTile` (large image + serif label linking to `/shop?category=<slug>`). Both are presentational; the home page (Task 8) supplies data and the D9 copy. The hero stacks image over copy below `md` and splits 50/50 from `md` (§3.7). Images are decorative (`alt=""`) — the headline and the tile label carry the meaning. Verified: `AspectRatio` wraps children in `<div style="--aspect-ratio: …">`; `Skeleton` is `aria-hidden`. Images are absolutely positioned inside a `position: relative` frame (as in `ProductCard`), so they fill the ratio box regardless of how `AspectRatio` sizes its children. The category label renders the name exactly as received (D10).

**Files:**
- Create: `frontend/src/components/brand/EditorialHero.tsx`
- Create: `frontend/src/components/brand/EditorialHero.module.css`
- Test: `frontend/src/components/brand/EditorialHero.test.tsx`
- Create: `frontend/src/components/brand/CategoryTile.tsx`
- Create: `frontend/src/components/brand/CategoryTile.module.css`
- Test: `frontend/src/components/brand/CategoryTile.test.tsx`

**Interfaces:**
- Consumes: `ButtonLink` (Task 1); vcs-ui `Grid`, `AspectRatio`, `Skeleton`.
- Produces:
  - `export interface EditorialHeroCta { readonly label: string; readonly to: string }`
  - `export function EditorialHero(props: { readonly kicker: string; readonly headline: string; readonly accent: string; readonly cta: EditorialHeroCta; readonly imageUrl?: string; readonly loading?: boolean }): JSX.Element` — renders `<h1>{headline} <em>{accent}</em></h1>`
  - `export function CategoryTile(props: { readonly category: Category; readonly imageUrl?: string }): JSX.Element`

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/components/brand/EditorialHero.test.tsx`:

```tsx
import type { ReactElement } from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { EditorialHero } from './EditorialHero'

const COPY = {
  kicker: 'New Season',
  headline: 'Quiet Luxury,',
  accent: 'Made to Move',
  cta: { label: 'Shop the edit', to: '/shop' },
}

function renderHero(ui: ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>)
}

describe('EditorialHero', () => {
  it('renders the kicker and the headline with its italic accent', () => {
    renderHero(<EditorialHero {...COPY} />)
    expect(screen.getByText('New Season')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Quiet Luxury, Made to Move' })).toBeInTheDocument()
    expect(screen.getByText('Made to Move').tagName).toBe('EM')
  })

  it('links the call to action', () => {
    renderHero(<EditorialHero {...COPY} />)
    expect(screen.getByRole('link', { name: 'Shop the edit' })).toHaveAttribute('href', '/shop')
  })

  it('shows the image when given', () => {
    const { container } = renderHero(<EditorialHero {...COPY} imageUrl="https://cdn.test/hero.webp" />)
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://cdn.test/hero.webp')
  })

  it('shows no image while loading or without one', () => {
    const { container, unmount } = renderHero(<EditorialHero {...COPY} imageUrl="https://cdn.test/hero.webp" loading />)
    expect(container.querySelector('img')).toBeNull()
    unmount()
    const second = renderHero(<EditorialHero {...COPY} />)
    expect(second.container.querySelector('img')).toBeNull()
  })
})
```

Create `frontend/src/components/brand/CategoryTile.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import type { Category } from '../../types'
import { CategoryTile } from './CategoryTile'

const WOMEN: Category = { id: 'c1', name: 'Women', slug: 'women', sort_order: 1, show_in_navbar: true }

describe('CategoryTile', () => {
  it('links to the shop filtered by the category', () => {
    render(<MemoryRouter><CategoryTile category={WOMEN} /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'Women' })).toHaveAttribute('href', '/shop?category=women')
  })

  it('shows the image when given and a placeholder otherwise', () => {
    const { container, rerender } = render(
      <MemoryRouter><CategoryTile category={WOMEN} imageUrl="https://cdn.test/women.webp" /></MemoryRouter>,
    )
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://cdn.test/women.webp')
    rerender(<MemoryRouter><CategoryTile category={WOMEN} /></MemoryRouter>)
    expect(container.querySelector('img')).toBeNull()
  })
})
```

- [ ] **Step 2: Run them to verify they fail**

Run: `npx vitest run src/components/brand/EditorialHero.test.tsx src/components/brand/CategoryTile.test.tsx`
Expected: FAIL — `Failed to resolve import "./EditorialHero"` and `"./CategoryTile"`.

- [ ] **Step 3: Implement `EditorialHero`**

Create `frontend/src/components/brand/EditorialHero.tsx`:

```tsx
import { AspectRatio, Grid, Skeleton } from '@shehandon/vcs-ui'
import { ButtonLink } from './ButtonLink'
import styles from './EditorialHero.module.css'

export interface EditorialHeroCta {
  readonly label: string
  readonly to: string
}

interface Props {
  readonly kicker: string
  /** Upright part of the headline, e.g. "Quiet Luxury,". */
  readonly headline: string
  /** Italic words that follow it, e.g. "Made to Move". */
  readonly accent: string
  readonly cta: EditorialHeroCta
  readonly imageUrl?: string
  readonly loading?: boolean
}

/** Editorial split hero: image on one side, kicker + serif headline + CTA on the other. */
export function EditorialHero({ kicker, headline, accent, cta, imageUrl, loading = false }: Props) {
  let media = <span className={styles.placeholder} aria-hidden="true" />
  if (loading) media = <Skeleton variant="rect" animation="shimmer" className={styles.fill} />
  else if (imageUrl) media = <img src={imageUrl} alt="" className={`${styles.fill} ${styles.image}`} />

  return (
    <Grid as="section" columns={{ base: 1, md: 2 }} gap="0" className={styles.hero}>
      <AspectRatio ratio="4 / 5" className={styles.media}>
        {media}
      </AspectRatio>
      <div className={styles.copy}>
        <span className={styles.rule} aria-hidden="true" />
        <p className={styles.kicker}>{kicker}</p>
        <h1 className={styles.headline}>
          {headline} <em className={styles.accent}>{accent}</em>
        </h1>
        <ButtonLink to={cta.to}>{cta.label}</ButtonLink>
      </div>
    </Grid>
  )
}
```

Create `frontend/src/components/brand/EditorialHero.module.css`:

```css
.hero {
  background: var(--bg-subtle);
}

.media {
  position: relative;
  overflow: hidden;
  background: var(--bg-subtle);
}

.fill,
.placeholder {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.image {
  object-fit: cover;
}

.copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: var(--sp-6);
  padding: var(--sp-10) var(--sp-6);
}

/* Decorative champagne line. */
.rule {
  display: block;
  width: 3rem;
  height: 1px;
  background: var(--brand-champagne);
}

/* Small gold text is bronze (5.69:1 on parchment). */
.kicker {
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--brand-bronze);
}

.headline {
  font-family: var(--font-display);
  font-weight: 500;
  font-size: 2.25rem;
  line-height: 1.05;
  color: var(--text);
}

.accent {
  font-style: italic;
  font-weight: 400;
}

@media (min-width: 768px) {
  .copy {
    padding: var(--sp-16) var(--sp-12);
  }

  .headline {
    font-size: 3.25rem;
  }
}
```

- [ ] **Step 4: Implement `CategoryTile`**

Create `frontend/src/components/brand/CategoryTile.tsx`:

```tsx
import { Link } from 'react-router-dom'
import { AspectRatio } from '@shehandon/vcs-ui'
import type { Category } from '../../types'
import styles from './CategoryTile.module.css'

interface Props {
  readonly category: Category
  /** Primary image of the category's newest product. */
  readonly imageUrl?: string
}

/** Large image with a serif label, linking to the shop filtered by the category. */
export function CategoryTile({ category, imageUrl }: Props) {
  return (
    <Link to={`/shop?category=${category.slug}`} className={styles.tile}>
      <AspectRatio ratio="4 / 5" className={styles.media}>
        {imageUrl ? (
          <img src={imageUrl} alt="" loading="lazy" className={styles.image} />
        ) : (
          <span className={styles.placeholder} aria-hidden="true" />
        )}
      </AspectRatio>
      <span className={styles.label}>{category.name}</span>
    </Link>
  )
}
```

Create `frontend/src/components/brand/CategoryTile.module.css`:

```css
.tile {
  display: block;
  color: var(--text);
  text-decoration: none;
}

.media {
  position: relative;
  overflow: hidden;
  background: var(--bg-subtle);
}

.image,
.placeholder {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.image {
  object-fit: cover;
  transition: transform 400ms ease;
}

.tile:hover .image {
  transform: scale(1.03);
}

/* The category name is data: no text-transform. */
.label {
  display: inline-block;
  margin-top: var(--sp-3);
  padding-bottom: 0.125rem;
  border-bottom: 1px solid var(--brand-champagne);
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 500;
  line-height: 1.2;
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npx vitest run src/components/brand/EditorialHero.test.tsx src/components/brand/CategoryTile.test.tsx`
Expected: PASS (6 tests).

- [ ] **Step 6: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  123 passed (123)`, `Test Files  31 passed (31)`; build succeeds.

- [ ] **Step 7: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/components/brand/EditorialHero.tsx frontend/src/components/brand/EditorialHero.module.css \
  frontend/src/components/brand/EditorialHero.test.tsx frontend/src/components/brand/CategoryTile.tsx \
  frontend/src/components/brand/CategoryTile.module.css frontend/src/components/brand/CategoryTile.test.tsx
git commit -F- <<'EOF'
feat: add EditorialHero and CategoryTile

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 8: Home page (Editorial Split), restyled collaborators, quiet `App.test`

Spec §3.1. Sections, in order: `EditorialHero` (D9 copy; image = primary image of the first featured product, falling back to the newest product); a `CategoryTile` per navigation category (by `sort_order`), each image = primary image of the newest product in that category, one `getProducts({ category, page_size: 1 })` per category in parallel; Featured = `SectionHeader` + `ProductGrid` of up to 7 featured products + "See more" (the grid applies D8); the brand statement; `CollaboratorsSection`. Loading shows skeletons; a section with no data is hidden (the hero always shows — its copy is static). The backend orders `GET /products` by `created_at DESC`, so `page_size: 1` is the newest product (verified in `api/routers/products.py`).

`CollaboratorsSection` is restyled: a `SectionHeader` title, square portraits (spec §1.3, square corners everywhere), names without `text-transform` (D10), every link named by the collaborator (logo links had no accessible name), and the marquee's duplicated copy hidden from assistive technology.

`App.test.tsx` rendered the home page and ended before its requests resolved, printing `act()` warnings from `HomePage` and `AuthProvider`. It now mocks every API the home page calls and awaits the settled page.

**Files:**
- Modify: `frontend/src/pages/public/HomePage.tsx` (whole file)
- Modify: `frontend/src/pages/public/HomePage.module.css` (whole file)
- Test: `frontend/src/pages/public/HomePage.test.tsx` (new)
- Modify: `frontend/src/components/ui/CollaboratorsSection.tsx` (whole file)
- Modify: `frontend/src/components/ui/CollaboratorsSection.module.css` (whole file)
- Test: `frontend/src/components/ui/CollaboratorsSection.test.tsx` (new)
- Modify: `frontend/src/App.test.tsx` (whole file)

**Interfaces:**
- Consumes: `getProducts(filters): Promise<PaginatedResponse<Product>>` (`api/products`, filters `featured`, `category`, `page_size`); `getCollaborators(): Promise<Collaborator[]>`; `useNavbarCategories` (Task 2); `EditorialHero`, `CategoryTile` (Task 7); `SectionHeader` (Plan 1); `ProductGrid` (Task 6); `primaryImage` (Task 5); `settle` (Task 2); `makeImage`, `makeProduct`, `makeProducts` (Task 5).
- Produces: `export function HomePage(): JSX.Element` (unchanged export); `export function CollaboratorsSection(): JSX.Element | null` (unchanged export).

- [ ] **Step 1: Write the failing home page test**

Create `frontend/src/pages/public/HomePage.test.tsx`:

```tsx
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ToastProvider } from '@shehandon/vcs-ui'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Category, PaginatedResponse, Product } from '../../types'
import { makeImage, makeProduct, makeProducts } from '../../test-fixtures'
import { settle } from '../../test-utils'
import { HomePage } from './HomePage'

const mockGetProducts = vi.hoisted(() => vi.fn())
const mockGetCategories = vi.hoisted(() => vi.fn())

vi.mock('../../api/products', () => ({ getProducts: mockGetProducts }))
vi.mock('../../api/categories', () => ({ getCategories: mockGetCategories }))
vi.mock('../../api/collaborators', () => ({ getCollaborators: vi.fn().mockResolvedValue([]) }))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: null }) }))
vi.mock('../../contexts/WishlistContext', () => ({
  useWishlist: () => ({ isWishlisted: () => false, toggle: vi.fn() }),
}))

function page(items: Product[]): PaginatedResponse<Product> {
  return { items, total: items.length, page: 1, page_size: Math.max(items.length, 1) }
}

interface Catalogue {
  readonly featured?: Product[]
  readonly newest?: Product[]
  readonly byCategory?: Readonly<Record<string, Product[]>>
}

function mockCatalogue({ featured = [], newest = [], byCategory = {} }: Catalogue) {
  mockGetProducts.mockImplementation((filters: { featured?: boolean; category?: string } = {}) => {
    if (filters.featured) return Promise.resolve(page(featured))
    if (filters.category) return Promise.resolve(page(byCategory[filters.category] ?? []))
    return Promise.resolve(page(newest))
  })
}

function withImage(id: string, url: string): Product {
  return makeProduct({ id, slug: id, name: id, images: [makeImage({ id: `${id}-img`, url, is_primary: true })] })
}

const CATEGORIES: Category[] = [
  { id: 'c2', name: 'Men', slug: 'men', sort_order: 2, show_in_navbar: true },
  { id: 'c3', name: 'Archive', slug: 'archive', sort_order: 0, show_in_navbar: false },
  { id: 'c1', name: 'Women', slug: 'women', sort_order: 1, show_in_navbar: true },
]

async function renderHome() {
  const view = render(
    <ToastProvider>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </ToastProvider>,
  )
  await settle()
  return view
}

beforeEach(() => {
  mockGetProducts.mockReset()
  mockGetCategories.mockReset()
  mockGetCategories.mockResolvedValue([])
})

describe('HomePage', () => {
  it('renders the hero copy and call to action', async () => {
    mockCatalogue({})
    await renderHome()
    expect(screen.getByText('New Season')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Quiet Luxury, Made to Move' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Shop the edit' })).toHaveAttribute('href', '/shop')
  })

  it('uses the first featured product for the hero image', async () => {
    mockCatalogue({
      featured: [withImage('f1', 'https://cdn.test/f1.webp')],
      newest: [withImage('n1', 'https://cdn.test/n1.webp')],
    })
    const { container } = await renderHome()
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://cdn.test/f1.webp')
  })

  it('falls back to the newest product and hides Featured when nothing is featured', async () => {
    mockCatalogue({ newest: [withImage('n1', 'https://cdn.test/n1.webp')] })
    const { container } = await renderHome()
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://cdn.test/n1.webp')
    expect(screen.queryByRole('heading', { name: 'Featured' })).not.toBeInTheDocument()
  })

  it('shows a tile per navigation category, in order, with its newest product image', async () => {
    mockGetCategories.mockResolvedValue(CATEGORIES)
    mockCatalogue({ byCategory: { women: [withImage('w1', 'https://cdn.test/w1.webp')], men: [] } })
    await renderHome()
    const section = screen.getByRole('region', { name: 'Shop by category' })
    const tiles = within(section).getAllByRole('link')
    expect(tiles.map((t) => t.textContent)).toEqual(['Women', 'Men'])
    expect(tiles.map((t) => t.getAttribute('href'))).toEqual(['/shop?category=women', '/shop?category=men'])
    expect(section.querySelectorAll('img')).toHaveLength(1)
    expect(section.querySelector('img')).toHaveAttribute('src', 'https://cdn.test/w1.webp')
    expect(mockGetProducts).toHaveBeenCalledWith({ category: 'women', page_size: 1 })
    expect(mockGetProducts).toHaveBeenCalledWith({ category: 'men', page_size: 1 })
  })

  it('shows an odd number of featured pieces beside See more', async () => {
    mockCatalogue({ featured: makeProducts(4) })
    await renderHome()
    expect(mockGetProducts).toHaveBeenCalledWith({ featured: true, page_size: 7 })
    const list = screen.getByRole('list', { name: 'Featured pieces' })
    expect(within(list).getAllByRole('heading', { level: 3 })).toHaveLength(3)
    expect(within(list).getByRole('link', { name: 'See more' })).toHaveAttribute('href', '/shop')
  })

  it('shows the brand statement', async () => {
    mockCatalogue({})
    await renderHome()
    expect(screen.getByText('Designed for those who move differently.')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run src/pages/public/HomePage.test.tsx`
Expected: FAIL — e.g. `Unable to find an accessible element with the role "heading" and name "Quiet Luxury, Made to Move"` (the old page renders "New Season, New Stories").

- [ ] **Step 3: Rewrite the home page**

Replace the whole of `frontend/src/pages/public/HomePage.tsx` with:

```tsx
import { useEffect, useState } from 'react'
import { Container, Grid } from '@shehandon/vcs-ui'
import { getProducts } from '../../api/products'
import { useNavbarCategories } from '../../hooks/useNavbarCategories'
import { EditorialHero } from '../../components/brand/EditorialHero'
import { CategoryTile } from '../../components/brand/CategoryTile'
import { SectionHeader } from '../../components/brand/SectionHeader'
import { ProductGrid } from '../../components/brand/ProductGrid'
import { primaryImage } from '../../components/brand/productImages'
import { CollaboratorsSection } from '../../components/ui/CollaboratorsSection'
import type { Product } from '../../types'
import styles from './HomePage.module.css'

/** Up to 7 featured pieces; ProductGrid then shows an odd count beside "See more". */
const FEATURED_LIMIT = 7

function firstImageUrl(products: readonly Product[]): string | undefined {
  const first = products[0]
  return first ? primaryImage(first.images)?.url : undefined
}

export function HomePage() {
  const categories = useNavbarCategories()
  const [featured, setFeatured] = useState<readonly Product[]>([])
  const [heroImage, setHeroImage] = useState<string | undefined>(undefined)
  const [loading, setLoading] = useState(true)
  const [tileImages, setTileImages] = useState<Readonly<Record<string, string>>>({})

  useEffect(() => {
    let active = true
    Promise.all([getProducts({ featured: true, page_size: FEATURED_LIMIT }), getProducts({ page_size: 1 })])
      .then(([featuredPage, newestPage]) => {
        if (!active) return
        setFeatured(featuredPage.items)
        // The first featured product's primary image, else the newest product's.
        setHeroImage(firstImageUrl(featuredPage.items) ?? firstImageUrl(newestPage.items))
      })
      .catch(() => {
        // The hero keeps its placeholder and the Featured section hides.
        if (active) setFeatured([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (categories.length === 0) return
    let active = true
    // One request per category, in parallel. A failed request leaves that tile without an image.
    void Promise.all(
      categories.map((c) =>
        getProducts({ category: c.slug, page_size: 1 })
          .then((result) => [c.slug, firstImageUrl(result.items)] as const)
          .catch(() => [c.slug, undefined] as const),
      ),
    ).then((entries) => {
      if (!active) return
      const images: Record<string, string> = {}
      for (const [slug, url] of entries) {
        if (url) images[slug] = url
      }
      setTileImages(images)
    })
    return () => {
      active = false
    }
  }, [categories])

  const tileColumns = Math.min(Math.max(categories.length, 2), 4)

  return (
    <>
      <EditorialHero
        kicker="New Season"
        headline="Quiet Luxury,"
        accent="Made to Move"
        cta={{ label: 'Shop the edit', to: '/shop' }}
        imageUrl={heroImage}
        loading={loading}
      />

      <Container size="lg" padding={{ base: '4', md: '6' }}>
        {categories.length > 0 && (
          <section aria-label="Shop by category" className={styles.section}>
            <Grid columns={{ base: 1, md: tileColumns }} gap="6">
              {categories.map((c) => (
                <CategoryTile key={c.id} category={c} imageUrl={tileImages[c.slug]} />
              ))}
            </Grid>
          </section>
        )}

        {(loading || featured.length > 0) && (
          <section className={styles.section}>
            <SectionHeader title="Featured" />
            <ProductGrid
              label="Featured pieces"
              products={featured}
              loading={loading}
              skeletonCount={4}
              seeMore={{ to: '/shop' }}
            />
          </section>
        )}

        <p className={styles.statement}>Designed for those who move differently.</p>

        <CollaboratorsSection />
      </Container>
    </>
  )
}
```

Replace the whole of `frontend/src/pages/public/HomePage.module.css` with:

```css
.section {
  padding-top: var(--sp-12);
}

.statement {
  padding-block: var(--sp-16);
  text-align: center;
  font-family: var(--font-display);
  font-style: italic;
  font-weight: 400;
  font-size: 1.75rem;
  line-height: 1.3;
  color: var(--text);
}

@media (min-width: 768px) {
  .section {
    padding-top: var(--sp-16);
  }

  .statement {
    font-size: 2.25rem;
  }
}
```

- [ ] **Step 4: Run the home page test to verify it passes**

Run: `npx vitest run src/pages/public/HomePage.test.tsx`
Expected: PASS (6 tests), no stderr output.

- [ ] **Step 5: Write the failing collaborators test**

Create `frontend/src/components/ui/CollaboratorsSection.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Collaborator } from '../../types'
import { settle } from '../../test-utils'
import { CollaboratorsSection } from './CollaboratorsSection'

const mockGetCollaborators = vi.hoisted(() => vi.fn())
vi.mock('../../api/collaborators', () => ({ getCollaborators: mockGetCollaborators }))

function collaborator(overrides: Partial<Collaborator>): Collaborator {
  return {
    id: 'x', name: 'x', instagram_url: 'https://instagram.test/x', image_url: null,
    is_featured: false, display_order: 0, collab_type: 'person', created_at: '', ...overrides,
  }
}

beforeEach(() => {
  mockGetCollaborators.mockReset()
})

describe('CollaboratorsSection', () => {
  it('renders nothing when there are no collaborators', async () => {
    mockGetCollaborators.mockResolvedValue([])
    const { container } = render(<CollaboratorsSection />)
    await settle()
    expect(container).toBeEmptyDOMElement()
  })

  it('links every collaborator to Instagram in a new tab, once each for assistive tech', async () => {
    mockGetCollaborators.mockResolvedValue([
      collaborator({ id: 'a', name: 'Ada', instagram_url: 'https://instagram.test/ada', is_featured: true }),
      collaborator({ id: 'b', name: 'bea studio', instagram_url: 'https://instagram.test/bea' }),
      collaborator({ id: 'c', name: 'Cleo', instagram_url: 'https://instagram.test/cleo' }),
      collaborator({ id: 'm', name: 'Maison', instagram_url: 'https://instagram.test/maison', collab_type: 'logo' }),
    ])
    render(<CollaboratorsSection />)
    await settle()
    expect(screen.getByRole('heading', { level: 2, name: 'Collaborators' })).toBeInTheDocument()
    const links = screen.getAllByRole('link')
    expect(links.map((l) => l.getAttribute('aria-label'))).toEqual(['Ada', 'bea studio', 'Cleo', 'Maison'])
    expect(links.every((l) => l.getAttribute('target') === '_blank' && l.getAttribute('rel') === 'noopener noreferrer')).toBe(true)
    expect(screen.getByRole('link', { name: 'Ada' })).toHaveAttribute('href', 'https://instagram.test/ada')
    expect(screen.getAllByText('bea studio')[0]).toBeInTheDocument()
  })
})
```

- [ ] **Step 6: Run it to verify it fails**

Run: `npx vitest run src/components/ui/CollaboratorsSection.test.tsx`
Expected: FAIL — the link-name assertion (links have no `aria-label` and the marquee copies are exposed).

- [ ] **Step 7: Restyle `CollaboratorsSection`**

Replace the whole of `frontend/src/components/ui/CollaboratorsSection.tsx` with:

```tsx
import { useEffect, useState } from 'react'
import { Box, Grid, Skeleton, Stack } from '@shehandon/vcs-ui'
import { getCollaborators } from '../../api/collaborators'
import type { Collaborator } from '../../types'
import { SectionHeader } from '../brand/SectionHeader'
import styles from './CollaboratorsSection.module.css'

interface StripEntry {
  readonly collaborator: Collaborator
  /** The marquee repeats the list once for a seamless loop; the copy is hidden from assistive tech. */
  readonly copy: boolean
}

function imageStyle(c: Collaborator) {
  return c.image_url ? { backgroundImage: `url(${c.image_url})` } : undefined
}

export function CollaboratorsSection() {
  const [collaborators, setCollaborators] = useState<Collaborator[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    getCollaborators()
      .then((items) => {
        if (active) setCollaborators(items)
      })
      .catch(() => {
        // The section hides when collaborators cannot be loaded.
        if (active) setCollaborators([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  if (loading) {
    return (
      <Box as="section" mt="8" aria-hidden="true">
        <SectionHeader title="Collaborators" />
        <Grid columns={{ base: 1, sm: 2 }} gap="4">
          {[0, 1].map((i) => (
            <Stack key={i} direction="column" align="center" gap="3">
              <Skeleton variant="rect" animation="shimmer" width={140} height={140} />
              <Skeleton variant="text" animation="shimmer" width={80} />
            </Stack>
          ))}
        </Grid>
      </Box>
    )
  }

  if (collaborators.length === 0) return null

  const featured = collaborators.filter((c) => c.is_featured)
  const persons = collaborators.filter((c) => !c.is_featured && c.collab_type === 'person')
  const logos = collaborators.filter((c) => !c.is_featured && c.collab_type === 'logo')

  function renderStrip(items: Collaborator[]) {
    const scrolling = items.length > 1
    const entries: StripEntry[] = items.map((collaborator) => ({ collaborator, copy: false }))
    if (scrolling) entries.push(...items.map((collaborator) => ({ collaborator, copy: true })))
    return (
      <div className={styles.stripWrap}>
        <div className={scrolling ? styles.strip : styles.stripStatic}>
          {entries.map(({ collaborator: c, copy }) => (
            <a
              key={`${c.id}-${copy ? 'copy' : 'main'}`}
              href={c.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={c.name}
              aria-hidden={copy || undefined}
              tabIndex={copy ? -1 : undefined}
              className={c.collab_type === 'logo' ? styles.stripItemLogo : styles.stripItem}
            >
              <div className={c.collab_type === 'person' ? styles.stripImagePerson : styles.stripImageLogo} style={imageStyle(c)} />
              {c.collab_type === 'person' && <span className={styles.stripName}>{c.name}</span>}
            </a>
          ))}
        </div>
      </div>
    )
  }

  return (
    <Box as="section" mt="8">
      <SectionHeader title="Collaborators" />

      {featured.length > 0 && (
        <Grid columns={{ base: 1, sm: 2 }} gap="4">
          {featured.map((c) => (
            <a
              key={c.id}
              href={c.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={c.name}
              className={styles.heroCard}
            >
              <div className={c.collab_type === 'person' ? styles.heroImagePerson : styles.heroImageLogo} style={imageStyle(c)} />
              {c.collab_type === 'person' && <span className={styles.heroName}>{c.name}</span>}
            </a>
          ))}
        </Grid>
      )}

      {persons.length > 0 && renderStrip(persons)}
      {logos.length > 0 && renderStrip(logos)}
    </Box>
  )
}
```

Replace the whole of `frontend/src/components/ui/CollaboratorsSection.module.css` with:

```css
/* Collaborator cards, square portraits and the marquee strip. The heading is
   the shared SectionHeader; names are data, so no text-transform. */
.heroCard {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-3);
  text-decoration: none;
  padding: var(--sp-4);
}

.heroImagePerson {
  width: 140px;
  height: 140px;
  background-color: var(--bg-subtle);
  background-size: cover;
  background-position: center;
}

.heroImageLogo {
  width: 320px;
  height: 160px;
  background-size: contain;
  background-position: center;
  background-repeat: no-repeat;
}

.heroName,
.stripName {
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  letter-spacing: 0.04em;
  color: var(--text-muted);
  text-align: center;
}

/* Marquee strip — infinite horizontal scroll, no vcs-ui equivalent. */
.stripWrap {
  overflow: hidden;
  margin-top: var(--sp-6);
}

.stripWrap:hover .strip {
  animation-play-state: paused;
}

.strip {
  display: flex;
  align-items: center;
  gap: var(--sp-8);
  animation: marquee 28s linear infinite;
  width: max-content;
}

.stripStatic {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--sp-8);
}

@keyframes marquee {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}

.stripItem,
.stripItemLogo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-1);
  text-decoration: none;
  flex-shrink: 0;
}

.stripImagePerson {
  width: 72px;
  height: 72px;
  background-color: var(--bg-subtle);
  background-size: cover;
  background-position: center;
}

.stripImageLogo {
  width: 320px;
  height: 160px;
  background-size: contain;
  background-position: center;
  background-repeat: no-repeat;
}

.stripName {
  max-width: 80px;
}
```

- [ ] **Step 8: Run the collaborators test to verify it passes**

Run: `npx vitest run src/components/ui/CollaboratorsSection.test.tsx`
Expected: PASS (2 tests).

- [ ] **Step 9: Quiet `App.test.tsx`**

Replace the whole of `frontend/src/App.test.tsx` with:

```tsx
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { settle } from './test-utils'
import App from './App'

vi.mock('./api/auth', () => ({
  refreshToken: vi.fn().mockResolvedValue(null),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  getMe: vi.fn(),
}))

vi.mock('./api/products', () => ({
  getProducts: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, page_size: 4 }),
  getProduct: vi.fn(),
  getProductFilters: vi.fn().mockResolvedValue({ colors: [], sizes: [] }),
}))

vi.mock('./api/categories', () => ({ getCategories: vi.fn().mockResolvedValue([]) }))
vi.mock('./api/collaborators', () => ({ getCollaborators: vi.fn().mockResolvedValue([]) }))

describe('App', () => {
  it('renders the home page', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Quiet Luxury, Made to Move' })).toBeInTheDocument()
    await settle()
  })
})
```

- [ ] **Step 10: Run the full suite, check the output and build**

Run: `npx vitest run && npm run build`
Expected: `Tests  131 passed (131)`, `Test Files  33 passed (33)`; build succeeds.

Run: `npx vitest run 2>&1 | grep "not wrapped in act"`
Expected: exactly two lines, both `Warning: An update to RegisterPage inside a test was not wrapped in act(...)` (pre-existing, Plan 3). Nothing from `HomePage`, `AuthProvider` or any file this plan touches.

- [ ] **Step 11: Verify the home page (controller)**

Open `http://localhost:5173/` and, at 390, 768 and 1440 px, run:

```js
const list = document.querySelector('ul[aria-label="Featured pieces"]')
const items = list ? list.children.length : 0
const cols = list ? getComputedStyle(list).gridTemplateColumns.split(' ').length : 0
const h1 = document.querySelector('main h1')
JSON.stringify({
  heading: h1.textContent,
  accentItalic: getComputedStyle(h1.querySelector('em')).fontStyle,
  cols,
  seeMoreShares: items === 0 || items % cols !== 1,
  heroSplit: getComputedStyle(h1.closest('section')).gridTemplateColumns.split(' ').length,
  statement: [...document.querySelectorAll('main p')].some((p) => p.textContent === 'Designed for those who move differently.'),
})
```

Expected at 390: `{"heading":"Quiet Luxury, Made to Move","accentItalic":"italic","cols":2,"seeMoreShares":true,"heroSplit":1,"statement":true}`. At 768: same with `"heroSplit":2`. At 1440: `"cols":4,"heroSplit":2`. The hero shows a product image, category tiles link to `/shop?category=<slug>`, collaborator portraits are square, and the console shows no errors.

- [ ] **Step 12: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/pages/public/HomePage.tsx frontend/src/pages/public/HomePage.module.css \
  frontend/src/pages/public/HomePage.test.tsx frontend/src/components/ui/CollaboratorsSection.tsx \
  frontend/src/components/ui/CollaboratorsSection.module.css frontend/src/components/ui/CollaboratorsSection.test.tsx \
  frontend/src/App.test.tsx
git commit -F- <<'EOF'
feat: Editorial Split home page and restyled collaborators

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 9: Drawer building blocks (`useDrawerFocus`, `useMediaQuery`) and `ColorSwatches`

Shared pieces for `FilterDrawer` (Task 10) and `EnquiryDrawer` (Task 13). Spec §6: drawers close on Esc and backdrop click and focus returns to the trigger; §3.7: drawers use `fullScreen` below `md`.

Verified: vcs-ui `Drawer` closes on Esc, on its Close button and on a backdrop click, but **moves no focus at all** — after a backdrop click focus falls to `<body>`. Its forwarded `ref` points at the `role="dialog"` panel (`tabIndex=-1`), which mounts after the parent's effect runs, so a synchronous `ref.current.focus()` finds `null`. Focusing inside `requestAnimationFrame` and restoring the previously focused element in the effect cleanup was verified (Esc, Close, backdrop) with no warnings. jsdom has no `window.matchMedia`, so `useMediaQuery` returns `false` when it is missing. vcs-ui `Chips` has no icon slot (verified), so colours get their own swatch toggle group; a colour's hex from the API is the only inline colour (it is data).

**Files:**
- Create: `frontend/src/hooks/useDrawerFocus.ts`
- Test: `frontend/src/hooks/useDrawerFocus.test.tsx`
- Create: `frontend/src/hooks/useMediaQuery.ts`
- Test: `frontend/src/hooks/useMediaQuery.test.tsx`
- Create: `frontend/src/components/brand/ColorSwatches.tsx`
- Create: `frontend/src/components/brand/ColorSwatches.module.css`
- Test: `frontend/src/components/brand/ColorSwatches.test.tsx`
- Modify: `CLAUDE.md` (structure + Frontend patterns)

**Interfaces:**
- Consumes: vcs-ui `Drawer` (tests only).
- Produces:
  - `export function useDrawerFocus(open: boolean): RefObject<HTMLDivElement>` — pass the ref to `<Drawer ref={…}>`
  - `export const BELOW_MD_QUERY = '(max-width: 767.98px)'`, `export function useMediaQuery(query: string): boolean`, `export function useIsBelowMd(): boolean` (from `hooks/useMediaQuery`)
  - `export interface SwatchColor { readonly name: string; readonly hex?: string }`
  - `export function ColorSwatches(props: { readonly label: string; readonly colors: readonly SwatchColor[]; readonly value: readonly string[]; readonly onChange: (value: string[]) => void; readonly mode?: 'single' | 'multiple' }): JSX.Element` — a `role="group"` named `label` with one `aria-pressed` button per colour, named by the colour name; `mode` defaults to `multiple`; in `single` mode a second click on the selected colour clears it.

- [ ] **Step 1: Write the failing hook tests**

Create `frontend/src/hooks/useDrawerFocus.test.tsx`:

```tsx
import { useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Drawer } from '@shehandon/vcs-ui'
import { describe, expect, it } from 'vitest'
import { useDrawerFocus } from './useDrawerFocus'

function Harness() {
  const [open, setOpen] = useState(false)
  const panelRef = useDrawerFocus(open)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Open filters</button>
      <Drawer ref={panelRef} open={open} onClose={() => setOpen(false)} title="Filters">
        <p>Body</p>
      </Drawer>
    </>
  )
}

async function openDrawer() {
  const user = userEvent.setup()
  render(<Harness />)
  await user.click(screen.getByRole('button', { name: 'Open filters' }))
  await waitFor(() => expect(screen.getByRole('dialog', { name: 'Filters' })).toHaveFocus())
  return user
}

async function expectClosedWithFocusOnTrigger() {
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(screen.getByRole('button', { name: 'Open filters' })).toHaveFocus()
}

describe('useDrawerFocus', () => {
  it('moves focus into the drawer when it opens', async () => {
    await openDrawer()
  })

  it('returns focus to the trigger after Esc', async () => {
    const user = await openDrawer()
    await user.keyboard('{Escape}')
    await expectClosedWithFocusOnTrigger()
  })

  it('returns focus to the trigger after a backdrop click', async () => {
    const user = await openDrawer()
    await user.click(screen.getByTestId('drawer-backdrop'))
    await expectClosedWithFocusOnTrigger()
  })
})
```

Create `frontend/src/hooks/useMediaQuery.test.tsx`:

```tsx
import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { BELOW_MD_QUERY, useIsBelowMd, useMediaQuery } from './useMediaQuery'

interface FakeMediaQueryList {
  matches: boolean
  addEventListener: (type: 'change', listener: () => void) => void
  removeEventListener: (type: 'change', listener: () => void) => void
}

function stubMatchMedia(initial: boolean) {
  const listeners = new Set<() => void>()
  const queries: string[] = []
  const list: FakeMediaQueryList = {
    matches: initial,
    addEventListener: (_type, listener) => {
      listeners.add(listener)
    },
    removeEventListener: (_type, listener) => {
      listeners.delete(listener)
    },
  }
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => {
      queries.push(query)
      return list
    },
  })
  return {
    queries,
    set(matches: boolean) {
      list.matches = matches
      listeners.forEach((listener) => listener())
    },
  }
}

afterEach(() => {
  Reflect.deleteProperty(window, 'matchMedia')
})

describe('useMediaQuery', () => {
  it('is false where matchMedia is unavailable', () => {
    const { result } = renderHook(() => useMediaQuery('(max-width: 10px)'))
    expect(result.current).toBe(false)
  })

  it('follows the below-md query as it changes', () => {
    const media = stubMatchMedia(true)
    const { result } = renderHook(() => useIsBelowMd())
    expect(result.current).toBe(true)
    expect(media.queries).toContain(BELOW_MD_QUERY)
    act(() => media.set(false))
    expect(result.current).toBe(false)
  })
})
```

- [ ] **Step 2: Run them to verify they fail**

Run: `npx vitest run src/hooks/useDrawerFocus.test.tsx src/hooks/useMediaQuery.test.tsx`
Expected: FAIL — `Failed to resolve import "./useDrawerFocus"` and `"./useMediaQuery"`.

- [ ] **Step 3: Implement the hooks**

Create `frontend/src/hooks/useDrawerFocus.ts`:

```ts
import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

/**
 * Focus management for vcs-ui Drawer, which moves no focus itself. Pass the
 * returned ref to <Drawer ref>. On open, focus moves to the panel; on close,
 * it returns to whatever was focused before (normally the trigger button).
 */
export function useDrawerFocus(open: boolean): RefObject<HTMLDivElement> {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null
    // The panel mounts after this effect runs, so wait one frame for the ref.
    const frame = requestAnimationFrame(() => panelRef.current?.focus())
    return () => {
      cancelAnimationFrame(frame)
      returnTo?.focus()
    }
  }, [open])

  return panelRef
}
```

Create `frontend/src/hooks/useMediaQuery.ts`:

```ts
import { useCallback, useSyncExternalStore } from 'react'

/** Below vcs-ui's md breakpoint (768px). */
export const BELOW_MD_QUERY = '(max-width: 767.98px)'

function canMatch(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
}

/** Live result of a CSS media query; false where matchMedia is unavailable (e.g. jsdom). */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!canMatch()) return () => undefined
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query],
  )
  const getSnapshot = () => canMatch() && window.matchMedia(query).matches
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}

/** True below md, where drawers go full screen (spec §3.7). */
export function useIsBelowMd(): boolean {
  return useMediaQuery(BELOW_MD_QUERY)
}
```

- [ ] **Step 4: Run the hook tests to verify they pass**

Run: `npx vitest run src/hooks/useDrawerFocus.test.tsx src/hooks/useMediaQuery.test.tsx`
Expected: PASS (5 tests), no stderr output.

- [ ] **Step 5: Write the failing swatch test**

Create `frontend/src/components/brand/ColorSwatches.test.tsx`:

```tsx
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ColorSwatches } from './ColorSwatches'

const COLORS = [{ name: 'Black', hex: '#000000' }, { name: 'Ivory', hex: '#f4f1ea' }, { name: 'Sage' }]

describe('ColorSwatches', () => {
  it('renders a labelled group with one toggle per colour', () => {
    render(<ColorSwatches label="Colour" colors={COLORS} value={['Ivory']} onChange={vi.fn()} />)
    const buttons = within(screen.getByRole('group', { name: 'Colour' })).getAllByRole('button')
    expect(buttons.map((b) => b.textContent)).toEqual(['Black', 'Ivory', 'Sage'])
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false'])
  })

  it('selects one colour at a time in single mode and clears on a second click', async () => {
    const onChange = vi.fn()
    const { rerender } = render(<ColorSwatches label="Colour" mode="single" colors={COLORS} value={[]} onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Black' }))
    expect(onChange).toHaveBeenLastCalledWith(['Black'])
    rerender(<ColorSwatches label="Colour" mode="single" colors={COLORS} value={['Black']} onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Ivory' }))
    expect(onChange).toHaveBeenLastCalledWith(['Ivory'])
    await userEvent.click(screen.getByRole('button', { name: 'Black' }))
    expect(onChange).toHaveBeenLastCalledWith([])
  })

  it('toggles colours in and out in multiple mode', async () => {
    const onChange = vi.fn()
    render(<ColorSwatches label="Colour" colors={COLORS} value={['Black']} onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Ivory' }))
    expect(onChange).toHaveBeenLastCalledWith(['Black', 'Ivory'])
    await userEvent.click(screen.getByRole('button', { name: 'Black' }))
    expect(onChange).toHaveBeenLastCalledWith([])
  })

  it('paints the swatch from the colour hex and leaves it neutral without one', () => {
    render(<ColorSwatches label="Colour" colors={COLORS} value={[]} onChange={vi.fn()} />)
    const dot = (name: string) => screen.getByRole('button', { name }).querySelector('[aria-hidden="true"]')
    expect(dot('Black')).toHaveStyle({ backgroundColor: 'rgb(0, 0, 0)' })
    expect(dot('Sage')).not.toHaveAttribute('style')
  })
})
```

- [ ] **Step 6: Run it to verify it fails**

Run: `npx vitest run src/components/brand/ColorSwatches.test.tsx`
Expected: FAIL — `Failed to resolve import "./ColorSwatches"`.

- [ ] **Step 7: Implement `ColorSwatches`**

Create `frontend/src/components/brand/ColorSwatches.tsx`:

```tsx
import styles from './ColorSwatches.module.css'

export interface SwatchColor {
  readonly name: string
  /** From the API; colours without one get a neutral swatch. */
  readonly hex?: string
}

interface Props {
  /** Accessible name of the group, e.g. "Colour". */
  readonly label: string
  readonly colors: readonly SwatchColor[]
  readonly value: readonly string[]
  readonly onChange: (value: string[]) => void
  /** single: at most one colour (a second click clears it). multiple: any number. */
  readonly mode?: 'single' | 'multiple'
}

/** Colour toggles showing a swatch and the colour name (vcs-ui Chips has no swatch slot). */
export function ColorSwatches({ label, colors, value, onChange, mode = 'multiple' }: Props) {
  const toggle = (name: string) => {
    const selected = value.includes(name)
    if (mode === 'single') onChange(selected ? [] : [name])
    else onChange(selected ? value.filter((v) => v !== name) : [...value, name])
  }

  return (
    <div role="group" aria-label={label} className={styles.group}>
      {colors.map((color) => (
        <button
          key={color.name}
          type="button"
          aria-pressed={value.includes(color.name)}
          onClick={() => toggle(color.name)}
          className={styles.swatch}
        >
          {/* The hex is data from the API, so it is the one inline colour. */}
          <span className={styles.dot} style={color.hex ? { backgroundColor: color.hex } : undefined} aria-hidden="true" />
          <span>{color.name}</span>
        </button>
      ))}
    </div>
  )
}
```

Create `frontend/src/components/brand/ColorSwatches.module.css`:

```css
.group {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2);
}

/* Colour names are data: no text-transform. */
.swatch {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-2);
  min-height: 2.25rem;
  padding: 0 var(--sp-3);
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  cursor: pointer;
  transition: border-color var(--dur) var(--ease);
}

.swatch:hover {
  border-color: var(--border-strong);
}

.swatch[aria-pressed='true'] {
  border-color: var(--text);
}

.swatch:focus-visible {
  outline: none;
  box-shadow: var(--ring);
}

.dot {
  width: 0.875rem;
  height: 0.875rem;
  flex-shrink: 0;
  border: 1px solid var(--border);
  background-color: var(--border-strong);
}
```

- [ ] **Step 8: Run the swatch test to verify it passes**

Run: `npx vitest run src/components/brand/ColorSwatches.test.tsx`
Expected: PASS (4 tests).

- [ ] **Step 9: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  140 passed (140)`, `Test Files  36 passed (36)`; build succeeds.

- [ ] **Step 10: Update `CLAUDE.md`**

Replace:

```
│       ├── hooks/       # useAuth, useDragSort, useNavbarCategories
```

with:

```
│       ├── hooks/       # useAuth, useDragSort, useNavbarCategories, useDrawerFocus, useMediaQuery
```

and insert after the line starting `- Wishlist hearts:`:

```
- Drawers: vcs-ui `Drawer` closes on Esc/backdrop but moves no focus. Pass `useDrawerFocus(open)`'s ref to it (focus into the panel on open, back to the trigger on close) and `fullScreen={useIsBelowMd()}` (full screen below 768px).
```

- [ ] **Step 11: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/hooks/useDrawerFocus.ts frontend/src/hooks/useDrawerFocus.test.tsx \
  frontend/src/hooks/useMediaQuery.ts frontend/src/hooks/useMediaQuery.test.tsx \
  frontend/src/components/brand/ColorSwatches.tsx frontend/src/components/brand/ColorSwatches.module.css \
  frontend/src/components/brand/ColorSwatches.test.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: drawer focus and media-query hooks, ColorSwatches

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 10: Shop filter model (`shopFilters`) and `FilterDrawer`

Spec §2.2 `FilterDrawer` (category, price range, colours, sizes, Apply / Clear; reads and writes URL search params), §3.2 (URL parameters unchanged), §6 (Esc / backdrop close, focus returns to the trigger), §8 ("`FilterDrawer` writes URL params on Apply and clears them on Clear"). The URL is external input, so `shopFilters.ts` parses it with a zod schema (project rule); an invalid value falls back to "no filter" instead of producing `NaN` as the current page does. The mapping otherwise reproduces today's `ShopPage` exactly: `color` / `size` are comma lists, prices at their defaults (0 / 1000) are omitted, Apply drops `page`, Clear removes every parameter.

Verified vcs-ui facts: `Chips mode="single"` is a `radiogroup` of `role="radio"` buttons (clicking the selected one does not call `onChange`); `Chips mode="multiple"` is a `group` of `aria-pressed` buttons; `Slider` is single-value only (no range API), so the price range stays two sliders ("Min price", "Max price") clamped against each other as today; `Drawer` renders `role="dialog"` named by `title`, shows `footer` below the body, closes on Esc / backdrop / Close, and `fullScreen` adds `_panel--full_…`. The current popover's disabled "Coming soon" placeholders (Model, Fit, Material, Accessory Style) are not carried over — the spec lists four filters and they had no behaviour.

**Files:**
- Create: `frontend/src/components/brand/shopFilters.ts`
- Test: `frontend/src/components/brand/shopFilters.test.ts`
- Create: `frontend/src/components/brand/FilterDrawer.tsx`
- Create: `frontend/src/components/brand/FilterDrawer.module.css`
- Test: `frontend/src/components/brand/FilterDrawer.test.tsx`

**Interfaces:**
- Consumes: `ColorSwatches` (Task 9); `useDrawerFocus`, `useIsBelowMd` (Task 9); `Button` (Task 1); `type ProductFilterColor = { name: string; hex: string }` (`api/products`); vcs-ui `Drawer`, `Chips`, `Slider`, `Stack`; `zod`.
- Produces (from `components/brand/shopFilters`):
  - `export const PRICE_MIN = 0`, `export const PRICE_MAX = 1000`, `export const PRICE_STEP = 10`
  - `export interface ShopFilters { readonly category?: string; readonly minPrice: number; readonly maxPrice: number; readonly colors: readonly string[]; readonly sizes: readonly string[] }`
  - `export const EMPTY_FILTERS: ShopFilters`
  - `export function parseShopFilters(params: URLSearchParams): ShopFilters`
  - `export function parsePage(params: URLSearchParams): number` (positive integer, else 1)
  - `export function filtersToParams(filters: ShopFilters): Record<string, string>`
  - `export function countActiveFilters(filters: ShopFilters): number`
  - `export interface ProductFilterQuery { readonly category?: string; readonly min_price?: number; readonly max_price?: number; readonly color?: string; readonly size?: string }`
  - `export function filtersToQuery(filters: ShopFilters): ProductFilterQuery`
- Produces (from `components/brand/FilterDrawer`): `export function FilterDrawer(props: { readonly open: boolean; readonly onClose: () => void; readonly categories: readonly Category[]; readonly colors: readonly ProductFilterColor[]; readonly sizes: readonly string[] }): JSX.Element` — must render inside a router; Apply / Clear write the URL and call `onClose`.

- [ ] **Step 1: Write the failing filter-model test**

Create `frontend/src/components/brand/shopFilters.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import {
  EMPTY_FILTERS, countActiveFilters, filtersToParams, filtersToQuery, parsePage, parseShopFilters,
} from './shopFilters'
import type { ShopFilters } from './shopFilters'

const params = (query: string) => new URLSearchParams(query)

const FULL: ShopFilters = { category: 'women', minPrice: 100, maxPrice: 1000, colors: ['Black', 'Ivory'], sizes: ['S'] }

describe('shopFilters', () => {
  it('parses every shop parameter', () => {
    expect(parseShopFilters(params('category=women&min_price=100&max_price=500&color=Black,Ivory&size=S'))).toEqual({
      category: 'women', minPrice: 100, maxPrice: 500, colors: ['Black', 'Ivory'], sizes: ['S'],
    })
  })

  it('falls back to no filter for missing or invalid values', () => {
    expect(parseShopFilters(params(''))).toEqual(EMPTY_FILTERS)
    expect(parseShopFilters(params('category=&min_price=abc&max_price=5000&color=&size=,'))).toEqual(EMPTY_FILTERS)
  })

  it('parsePage accepts positive integers only', () => {
    expect(['', 'page=3', 'page=0', 'page=x', 'page=2.5'].map((q) => parsePage(params(q)))).toEqual([1, 3, 1, 1, 1])
  })

  it('filtersToParams omits defaults and round-trips through the URL', () => {
    const filters: ShopFilters = { category: 'men', minPrice: 0, maxPrice: 300, colors: ['Black'], sizes: ['M', 'L'] }
    expect(filtersToParams(filters)).toEqual({ category: 'men', max_price: '300', color: 'Black', size: 'M,L' })
    expect(parseShopFilters(new URLSearchParams(filtersToParams(filters)))).toEqual(filters)
  })

  it('countActiveFilters counts category, price, colours and sizes once each', () => {
    expect(countActiveFilters(EMPTY_FILTERS)).toBe(0)
    expect(countActiveFilters(FULL)).toBe(4)
    expect(countActiveFilters({ ...EMPTY_FILTERS, maxPrice: 900 })).toBe(1)
  })

  it('filtersToQuery maps to getProducts parameters', () => {
    expect(filtersToQuery(FULL)).toEqual({ category: 'women', min_price: 100, max_price: undefined, color: 'Black,Ivory', size: 'S' })
    expect(filtersToQuery(EMPTY_FILTERS)).toEqual({
      category: undefined, min_price: undefined, max_price: undefined, color: undefined, size: undefined,
    })
  })
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run src/components/brand/shopFilters.test.ts`
Expected: FAIL — `Failed to resolve import "./shopFilters"`.

- [ ] **Step 3: Implement the filter model**

Create `frontend/src/components/brand/shopFilters.ts`:

```ts
import { z } from 'zod'

export const PRICE_MIN = 0
export const PRICE_MAX = 1000
export const PRICE_STEP = 10

export interface ShopFilters {
  readonly category?: string
  readonly minPrice: number
  readonly maxPrice: number
  readonly colors: readonly string[]
  readonly sizes: readonly string[]
}

export const EMPTY_FILTERS: ShopFilters = { minPrice: PRICE_MIN, maxPrice: PRICE_MAX, colors: [], sizes: [] }

const priceParam = (fallback: number) => z.coerce.number().finite().min(PRICE_MIN).max(PRICE_MAX).catch(fallback)

const listParam = z
  .string()
  .transform((value) => value.split(',').map((item) => item.trim()).filter(Boolean))
  .catch([])

/** The shop's URL parameters. URL input is external, so every value is validated;
    anything invalid falls back to "no filter" (or page 1). */
const ShopParamsSchema = z.object({
  category: z.string().min(1).optional().catch(undefined),
  min_price: priceParam(PRICE_MIN),
  max_price: priceParam(PRICE_MAX),
  color: listParam,
  size: listParam,
  page: z.coerce.number().int().min(1).catch(1),
})

function readParams(params: URLSearchParams) {
  return ShopParamsSchema.parse(Object.fromEntries(params))
}

export function parseShopFilters(params: URLSearchParams): ShopFilters {
  const p = readParams(params)
  return { category: p.category, minPrice: p.min_price, maxPrice: p.max_price, colors: p.color, sizes: p.size }
}

export function parsePage(params: URLSearchParams): number {
  return readParams(params).page
}

/** Filters → URL parameters. Defaults are omitted and `page` is dropped (new filters start at page 1). */
export function filtersToParams(filters: ShopFilters): Record<string, string> {
  const next: Record<string, string> = {}
  if (filters.category) next.category = filters.category
  if (filters.minPrice > PRICE_MIN) next.min_price = String(filters.minPrice)
  if (filters.maxPrice < PRICE_MAX) next.max_price = String(filters.maxPrice)
  if (filters.colors.length > 0) next.color = filters.colors.join(',')
  if (filters.sizes.length > 0) next.size = filters.sizes.join(',')
  return next
}

/** Category, price range, colours and sizes each count once (the Filter button's badge). */
export function countActiveFilters(filters: ShopFilters): number {
  return [
    Boolean(filters.category),
    filters.minPrice > PRICE_MIN || filters.maxPrice < PRICE_MAX,
    filters.colors.length > 0,
    filters.sizes.length > 0,
  ].filter(Boolean).length
}

export interface ProductFilterQuery {
  readonly category?: string
  readonly min_price?: number
  readonly max_price?: number
  readonly color?: string
  readonly size?: string
}

/** Filters → getProducts parameters; defaults are left undefined. */
export function filtersToQuery(filters: ShopFilters): ProductFilterQuery {
  return {
    category: filters.category,
    min_price: filters.minPrice > PRICE_MIN ? filters.minPrice : undefined,
    max_price: filters.maxPrice < PRICE_MAX ? filters.maxPrice : undefined,
    color: filters.colors.length > 0 ? filters.colors.join(',') : undefined,
    size: filters.sizes.length > 0 ? filters.sizes.join(',') : undefined,
  }
}
```

- [ ] **Step 4: Run the filter-model test to verify it passes**

Run: `npx vitest run src/components/brand/shopFilters.test.ts`
Expected: PASS (6 tests).

- [ ] **Step 5: Write the failing drawer test**

Create `frontend/src/components/brand/FilterDrawer.test.tsx`:

```tsx
import { useState } from 'react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import type { Category } from '../../types'
import { FilterDrawer } from './FilterDrawer'

const CATEGORIES: Category[] = [
  { id: 'c1', name: 'Women', slug: 'women', sort_order: 1, show_in_navbar: true },
  { id: 'c2', name: 'Men', slug: 'men', sort_order: 2, show_in_navbar: true },
]
const COLORS = [{ name: 'Black', hex: '#000000' }, { name: 'Ivory', hex: '#f4f1ea' }]
const SIZES = ['S', 'M', 'L']

function LocationProbe() {
  const { search } = useLocation()
  return <p data-testid="search">{search}</p>
}

function Harness() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Filter</button>
      <FilterDrawer open={open} onClose={() => setOpen(false)} categories={CATEGORIES} colors={COLORS} sizes={SIZES} />
      <LocationProbe />
    </>
  )
}

async function openAt(path: string) {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={[path]}>
      <Harness />
    </MemoryRouter>,
  )
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const drawer = screen.getByRole('dialog', { name: 'Filters' })
  await waitFor(() => expect(drawer).toHaveFocus())
  return { user, drawer }
}

const currentSearch = () => screen.getByTestId('search').textContent
const drawerClosed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

afterEach(() => {
  Reflect.deleteProperty(window, 'matchMedia')
})

describe('FilterDrawer', () => {
  it('starts from the filters in the URL', async () => {
    const { drawer } = await openAt('/shop?category=women&max_price=500&color=Black&size=S')
    expect(within(drawer).getByRole('radio', { name: 'Women' })).toHaveAttribute('aria-checked', 'true')
    expect(within(drawer).getByRole('slider', { name: 'Max price' })).toHaveValue('500')
    expect(within(drawer).getByRole('button', { name: 'Black' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(drawer).getByRole('button', { name: 'S' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('writes the chosen filters to the URL on Apply and closes', async () => {
    const { user, drawer } = await openAt('/shop')
    await user.click(within(drawer).getByRole('radio', { name: 'Men' }))
    fireEvent.change(within(drawer).getByRole('slider', { name: 'Min price' }), { target: { value: '100' } })
    await user.click(within(drawer).getByRole('button', { name: 'Ivory' }))
    await user.click(within(drawer).getByRole('button', { name: 'M' }))
    await user.click(within(drawer).getByRole('button', { name: 'Apply' }))
    await drawerClosed()
    expect(currentSearch()).toBe('?category=men&min_price=100&color=Ivory&size=M')
  })

  it('drops the page number when applying', async () => {
    const { user, drawer } = await openAt('/shop?size=S&page=3')
    await user.click(within(drawer).getByRole('button', { name: 'Apply' }))
    await drawerClosed()
    expect(currentSearch()).toBe('?size=S')
  })

  it('clears every filter on Clear', async () => {
    const { user, drawer } = await openAt('/shop?category=women&size=S&page=2')
    await user.click(within(drawer).getByRole('button', { name: 'Clear' }))
    await drawerClosed()
    expect(currentSearch()).toBe('')
  })

  it('closes on Esc without changing the URL and returns focus to the trigger', async () => {
    const { user } = await openAt('/shop?size=S')
    await user.keyboard('{Escape}')
    await drawerClosed()
    expect(currentSearch()).toBe('?size=S')
    expect(screen.getByRole('button', { name: 'Filter' })).toHaveFocus()
  })

  it('goes full screen below md', async () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }),
    })
    const { drawer } = await openAt('/shop')
    expect(drawer.className).toMatch(/_panel--full_/)
  })
})
```

- [ ] **Step 6: Run it to verify it fails**

Run: `npx vitest run src/components/brand/FilterDrawer.test.tsx`
Expected: FAIL — `Failed to resolve import "./FilterDrawer"`.

- [ ] **Step 7: Implement the drawer**

Create `frontend/src/components/brand/FilterDrawer.tsx`:

```tsx
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Chips, Drawer, Slider, Stack } from '@shehandon/vcs-ui'
import type { ProductFilterColor } from '../../api/products'
import type { Category } from '../../types'
import { useDrawerFocus } from '../../hooks/useDrawerFocus'
import { useIsBelowMd } from '../../hooks/useMediaQuery'
import { Button } from '../ui/Button'
import { ColorSwatches } from './ColorSwatches'
import { EMPTY_FILTERS, PRICE_MAX, PRICE_MIN, PRICE_STEP, filtersToParams, parseShopFilters } from './shopFilters'
import type { ShopFilters } from './shopFilters'
import styles from './FilterDrawer.module.css'

interface Props {
  readonly open: boolean
  readonly onClose: () => void
  readonly categories: readonly Category[]
  readonly colors: readonly ProductFilterColor[]
  readonly sizes: readonly string[]
}

const formatEuro = (value: number) => `€${value}`

/** Shop filters in a right-hand drawer. Apply writes the URL; Clear empties it. */
export function FilterDrawer({ open, onClose, categories, colors, sizes }: Props) {
  const [params, setParams] = useSearchParams()
  const [draft, setDraft] = useState<ShopFilters>(EMPTY_FILTERS)
  const panelRef = useDrawerFocus(open)
  const fullScreen = useIsBelowMd()

  // Each time the drawer opens, start from the filters currently in the URL.
  useEffect(() => {
    if (open) setDraft(parseShopFilters(params))
  }, [open, params])

  const update = (patch: Partial<ShopFilters>) => setDraft((current) => ({ ...current, ...patch }))

  const apply = () => {
    setParams(filtersToParams(draft))
    onClose()
  }

  const clear = () => {
    setDraft(EMPTY_FILTERS)
    setParams({})
    onClose()
  }

  return (
    <Drawer
      ref={panelRef}
      open={open}
      onClose={onClose}
      title="Filters"
      side="right"
      fullScreen={fullScreen}
      footer={
        <Stack direction="row" justify="between" align="center" gap="4">
          <Button variant="tertiary" onClick={clear}>Clear</Button>
          <Button onClick={apply}>Apply</Button>
        </Stack>
      }
    >
      <Stack direction="column" gap="8">
        <div className={styles.section}>
          <p className={styles.label}>Category</p>
          <Chips
            mode="single"
            aria-label="Category"
            options={[{ value: '', label: 'All' }, ...categories.map((c) => ({ value: c.slug, label: c.name }))]}
            value={[draft.category ?? '']}
            onChange={(value) => update({ category: value[0] || undefined })}
          />
        </div>

        <div className={styles.section}>
          <p className={styles.label}>Price</p>
          <Slider
            label="Min price"
            min={PRICE_MIN}
            max={PRICE_MAX}
            step={PRICE_STEP}
            value={draft.minPrice}
            showValue
            formatValue={formatEuro}
            onChange={(value) => setDraft((current) => ({ ...current, minPrice: Math.min(value, current.maxPrice) }))}
          />
          <Slider
            label="Max price"
            min={PRICE_MIN}
            max={PRICE_MAX}
            step={PRICE_STEP}
            value={draft.maxPrice}
            showValue
            formatValue={formatEuro}
            onChange={(value) => setDraft((current) => ({ ...current, maxPrice: Math.max(value, current.minPrice) }))}
          />
        </div>

        {colors.length > 0 && (
          <div className={styles.section}>
            <p className={styles.label}>Colour</p>
            <ColorSwatches label="Colour" colors={colors} value={draft.colors} onChange={(value) => update({ colors: value })} />
          </div>
        )}

        {sizes.length > 0 && (
          <div className={styles.section}>
            <p className={styles.label}>Size</p>
            <Chips
              mode="multiple"
              aria-label="Size"
              options={[...sizes]}
              value={[...draft.sizes]}
              onChange={(value) => update({ sizes: value })}
            />
          </div>
        )}
      </Stack>
    </Drawer>
  )
}
```

Create `frontend/src/components/brand/FilterDrawer.module.css`:

```css
.section {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}

/* Stone on parchment, 5.68:1. */
.label {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--text-muted);
}
```

- [ ] **Step 8: Run the drawer test to verify it passes**

Run: `npx vitest run src/components/brand/FilterDrawer.test.tsx`
Expected: PASS (6 tests), no stderr output.

- [ ] **Step 9: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  152 passed (152)`, `Test Files  38 passed (38)`; build succeeds.

- [ ] **Step 10: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/components/brand/shopFilters.ts frontend/src/components/brand/shopFilters.test.ts \
  frontend/src/components/brand/FilterDrawer.tsx frontend/src/components/brand/FilterDrawer.module.css \
  frontend/src/components/brand/FilterDrawer.test.tsx
git commit -F- <<'EOF'
feat: zod-validated shop filter model and FilterDrawer

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 11: Shop page

Spec §3.2: `PageHeader` (breadcrumb "Shop / <category>"), result count, "Filter" button with the active-filter count, `FilterDrawer` instead of the custom popover, `ProductGrid` with 12 per page and `Pagination`, and an `EmptyState` "No pieces match" with a "Clear filters" action. URL parameters are unchanged (Behaviour inventory). Verified: `Pagination` buttons are named `Page N`; `EmptyState` renders its title as a `<p>`. Today's `ShopPage` calls `getCategories()` without handling a rejection; both option requests now handle failure (the drawer then offers category and price only). Without a category the title is "Shop" and there is no breadcrumb; with a known category the title is its name (as received) and the breadcrumb is `Shop / <name>`. `ui/Chip` is no longer imported here (it stays until Plan 4 for admin `ProductFormPage`).

**Files:**
- Modify: `frontend/src/pages/public/ShopPage.tsx` (whole file)
- Modify: `frontend/src/pages/public/ShopPage.module.css` (whole file)
- Modify: `frontend/src/pages/public/ShopPage.test.tsx` (whole file; the two existing tests are kept and updated)

**Interfaces:**
- Consumes: `getProducts`, `getProductFilters`, `type ProductFilterColor` (`api/products`); `getCategories` (`api/categories`); `PageHeader` (Plan 1); `ProductGrid` (Task 6); `FilterDrawer`, `parseShopFilters`, `parsePage`, `countActiveFilters`, `filtersToQuery` (Task 10); `Button` (Task 1); `settle`, `makeProducts` (Tasks 2, 5); vcs-ui `Container`, `EmptyState`, `Pagination`, `Stack`.
- Produces: `export function ShopPage(): JSX.Element` (unchanged export).

- [ ] **Step 1: Rewrite the test file**

Replace the whole of `frontend/src/pages/public/ShopPage.test.tsx` with:

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ToastProvider } from '@shehandon/vcs-ui'
import { beforeEach, expect, it, vi } from 'vitest'
import type { Category } from '../../types'
import { makeProducts } from '../../test-fixtures'
import { settle } from '../../test-utils'
import { ShopPage } from './ShopPage'

const CATEGORIES = vi.hoisted((): Category[] => [
  { id: 'c1', name: 'Women', slug: 'women', sort_order: 1, show_in_navbar: true },
])
const mockGetProducts = vi.hoisted(() => vi.fn())

vi.mock('../../api/products', () => ({
  getProducts: mockGetProducts,
  getProductFilters: vi.fn().mockResolvedValue({ colors: [], sizes: [] }),
}))
vi.mock('../../api/categories', () => ({
  getCategories: vi.fn().mockResolvedValue(CATEGORIES),
}))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: null }) }))
vi.mock('../../contexts/WishlistContext', () => ({
  useWishlist: () => ({ isWishlisted: () => false, toggle: vi.fn() }),
}))

const EMPTY_PAGE = { items: [], total: 0, page: 1, page_size: 12 }
const NO_FILTERS = { category: undefined, min_price: undefined, max_price: undefined, color: undefined, size: undefined }

async function renderShop(path = '/shop') {
  render(
    <ToastProvider>
      <MemoryRouter initialEntries={[path]}>
        <ShopPage />
      </MemoryRouter>
    </ToastProvider>,
  )
  await settle()
}

beforeEach(() => {
  mockGetProducts.mockReset()
  mockGetProducts.mockResolvedValue(EMPTY_PAGE)
})

it('renders shop page with empty state', async () => {
  await renderShop()
  expect(screen.getByText('No pieces match')).toBeInTheDocument()
})

it('shows error message when products fail to load', async () => {
  mockGetProducts.mockRejectedValueOnce(new Error('Network error'))
  await renderShop()
  expect(screen.getByText(/failed to load products/i)).toBeInTheDocument()
})

it('requests products for the URL filters and page', async () => {
  await renderShop('/shop?category=women&min_price=100&color=Black&size=S,M&page=2')
  expect(mockGetProducts).toHaveBeenCalledWith({
    page: 2, page_size: 12, category: 'women', min_price: 100, max_price: undefined, color: 'Black', size: 'S,M',
  })
})

it('titles the page with the category and links back to the shop', async () => {
  await renderShop('/shop?category=women')
  expect(screen.getByRole('heading', { level: 1, name: 'Women' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Shop' })).toHaveAttribute('href', '/shop')
})

it('shows the result count and the number of active filters', async () => {
  mockGetProducts.mockResolvedValue({ items: makeProducts(2), total: 2, page: 1, page_size: 12 })
  await renderShop('/shop?category=women&color=Black&size=S')
  expect(screen.getByText('2 pieces')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Filter (3)' })).toBeInTheDocument()
  expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Piece 1', 'Piece 2'])
})

it('opens the filter drawer', async () => {
  await renderShop()
  await userEvent.click(screen.getByRole('button', { name: 'Filter' }))
  expect(screen.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument()
})

it('keeps the filters when changing page', async () => {
  mockGetProducts.mockResolvedValue({ items: makeProducts(12), total: 24, page: 1, page_size: 12 })
  await renderShop('/shop?category=women')
  await userEvent.click(screen.getByRole('button', { name: 'Page 2' }))
  await settle()
  expect(mockGetProducts).toHaveBeenLastCalledWith({ ...NO_FILTERS, page: 2, page_size: 12, category: 'women' })
})

it('clears the filters from the empty state', async () => {
  await renderShop('/shop?size=XL')
  await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
  await settle()
  expect(mockGetProducts).toHaveBeenLastCalledWith({ ...NO_FILTERS, page: 1, page_size: 12 })
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run src/pages/public/ShopPage.test.tsx`
Expected: FAIL — `renders shop page with empty state` (`Unable to find an element with the text: No pieces match`) and the new tests; `shows error message when products fail to load` passes.

- [ ] **Step 3: Rewrite the shop page**

Replace the whole of `frontend/src/pages/public/ShopPage.tsx` with:

```tsx
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SlidersHorizontal } from 'lucide-react'
import { Container, EmptyState, Pagination, Stack } from '@shehandon/vcs-ui'
import { getProductFilters, getProducts } from '../../api/products'
import type { ProductFilterColor } from '../../api/products'
import { getCategories } from '../../api/categories'
import { PageHeader } from '../../components/brand/PageHeader'
import { ProductGrid } from '../../components/brand/ProductGrid'
import { FilterDrawer } from '../../components/brand/FilterDrawer'
import { countActiveFilters, filtersToQuery, parsePage, parseShopFilters } from '../../components/brand/shopFilters'
import { Button } from '../../components/ui/Button'
import type { Category, PaginatedResponse, Product } from '../../types'
import styles from './ShopPage.module.css'

const PAGE_SIZE = 12

function countLabel(total: number): string {
  return total === 1 ? '1 piece' : `${total} pieces`
}

export function ShopPage() {
  const [params, setParams] = useSearchParams()
  const [data, setData] = useState<PaginatedResponse<Product> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [categories, setCategories] = useState<readonly Category[]>([])
  const [colors, setColors] = useState<readonly ProductFilterColor[]>([])
  const [sizes, setSizes] = useState<readonly string[]>([])
  const [filterOpen, setFilterOpen] = useState(false)

  const query = params.toString()
  const filters = parseShopFilters(params)
  const page = parsePage(params)
  const activeCount = countActiveFilters(filters)
  const category = filters.category ? categories.find((c) => c.slug === filters.category) : undefined

  useEffect(() => {
    let active = true
    // Filter options are optional: without them the drawer offers category and price only.
    getCategories()
      .then((result) => {
        if (active) setCategories(result)
      })
      .catch(() => {
        if (active) setCategories([])
      })
    getProductFilters()
      .then((result) => {
        if (!active) return
        setColors(result.colors)
        setSizes(result.sizes)
      })
      .catch(() => {
        if (!active) return
        setColors([])
        setSizes([])
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    const current = new URLSearchParams(query)
    setLoading(true)
    setError(null)
    getProducts({ page: parsePage(current), page_size: PAGE_SIZE, ...filtersToQuery(parseShopFilters(current)) })
      .then((result) => {
        if (active) setData(result)
      })
      .catch(() => {
        if (active) setError('Failed to load products. Please try again.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [query])

  const hasResults = !loading && !error && data !== null && data.items.length > 0
  const isEmpty = !loading && !error && data !== null && data.items.length === 0

  return (
    <Container size="lg" padding={{ base: '4', md: '6' }} className={styles.page}>
      <PageHeader
        title={category?.name ?? 'Shop'}
        crumbs={category ? [{ label: 'Shop', to: '/shop' }, { label: category.name }] : undefined}
      />

      <div className={styles.toolbar}>
        <p className={styles.count} aria-live="polite">
          {!loading && data ? countLabel(data.total) : ''}
        </p>
        <Button
          variant="secondary"
          aria-haspopup="dialog"
          leftIcon={<SlidersHorizontal size={14} strokeWidth={1.5} aria-hidden="true" />}
          onClick={() => setFilterOpen(true)}
        >
          {activeCount > 0 ? `Filter (${activeCount})` : 'Filter'}
        </Button>
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {loading && !error && <ProductGrid label="Products" products={[]} loading />}

      {isEmpty && (
        <EmptyState
          variant="no-results"
          title="No pieces match"
          description={activeCount > 0 ? 'Try removing a filter or two.' : undefined}
          action={
            activeCount > 0 ? (
              <Button variant="secondary" onClick={() => setParams({})}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      )}

      {hasResults && data && (
        <>
          <ProductGrid label="Products" products={data.items} />
          {data.total > data.page_size && (
            <Stack direction="row" justify="center" className={styles.pagination}>
              <Pagination
                page={page}
                totalPages={Math.ceil(data.total / data.page_size)}
                onChange={(next) => setParams({ ...Object.fromEntries(params), page: String(next) })}
              />
            </Stack>
          )}
        </>
      )}

      <FilterDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        categories={categories}
        colors={colors}
        sizes={sizes}
      />
    </Container>
  )
}
```

Replace the whole of `frontend/src/pages/public/ShopPage.module.css` with:

```css
.page {
  padding-bottom: var(--sp-16);
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-4);
  padding-bottom: var(--sp-6);
  margin-bottom: var(--sp-8);
  border-bottom: 1px solid var(--border);
}

.count {
  font-size: 0.8125rem;
  letter-spacing: 0.04em;
  color: var(--text-muted);
}

.error {
  font-size: 0.875rem;
  color: var(--danger);
}

.pagination {
  padding-top: var(--sp-12);
}
```

- [ ] **Step 4: Run the shop test to verify it passes**

Run: `npx vitest run src/pages/public/ShopPage.test.tsx`
Expected: PASS (8 tests), no stderr output other than the React Router future-flag notices.

- [ ] **Step 5: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  158 passed (158)`, `Test Files  38 passed (38)`; build succeeds; `grep -n "ui/Chip" frontend/src/pages/public/ShopPage.tsx` (from the repo root) prints nothing.

- [ ] **Step 6: Verify the shop in the browser (controller)**

Open `http://localhost:5173/shop` and, at 390, 768 and 1440 px, run:

```js
const list = document.querySelector('ul[aria-label="Products"]')
JSON.stringify({
  title: document.querySelector('main h1').textContent,
  cols: getComputedStyle(list).gridTemplateColumns.split(' ').length,
  filter: [...document.querySelectorAll('main button')].some((b) => b.textContent.startsWith('Filter')),
})
```

Expected at 390 and 768: `{"title":"Shop","cols":2,"filter":true}`; at 1440: `{"title":"Shop","cols":4,"filter":true}`.

Then, at 390 px, click "Filter" and run:

```js
const d = document.querySelector('[role="dialog"]')
JSON.stringify({ fullWidth: Math.round(d.getBoundingClientRect().width) === document.documentElement.clientWidth, focused: document.activeElement === d })
```

Expected: `{"fullWidth":true,"focused":true}`. At 1440 px the same check gives `"fullWidth":false`. Press Esc: the drawer closes and `document.activeElement.textContent` starts with `Filter`. Choose a category and a size, press Apply: the URL becomes `/shop?category=<slug>&size=<size>`, the heading shows the category name, the breadcrumb reads `Shop / <name>` and the button reads `Filter (2)`. Console shows no errors.

- [ ] **Step 7: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/pages/public/ShopPage.tsx frontend/src/pages/public/ShopPage.module.css \
  frontend/src/pages/public/ShopPage.test.tsx
git commit -F- <<'EOF'
feat: rebuild the shop page on PageHeader, FilterDrawer and ProductGrid

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 12: `ProductGallery` (replaces `ui/ImageGallery`)

Spec §2.2 `ProductGallery` (main image + thumbnail strip; swipe on mobile) and decision 4 (main image + thumbnails). Images are shown primary first, then by `sort_order` (`orderedImages`, Task 5). The main image uses the full `url`; thumbnails use `thumbnail_url`. A horizontal touch movement of at least 40px moves to the next/previous image (clamped at the ends, no wrap); `touch-action: pan-y` keeps vertical page scrolling native. Verified: React touch events work in jsdom (`fireEvent.touchStart(el, { touches: [{ clientX }] })` / `fireEvent.touchEnd(el, { changedTouches: [{ clientX }] })`). Thumbnail buttons keep today's names (`View image N`) and expose the selection with `aria-pressed`. With no images the gallery shows a 3:4 placeholder (today it rendered nothing, collapsing the column). Square corners replace the 12px / 8px radii.

D4: this task deletes `ui/ImageGallery*` and swaps `ProductDetailPage` to `ProductGallery` (import + one line; the page is rebuilt in Task 14). `key={product.id}` resets the gallery when navigating between products on the same route.

**Files:**
- Create: `frontend/src/components/brand/ProductGallery.tsx`
- Create: `frontend/src/components/brand/ProductGallery.module.css`
- Test: `frontend/src/components/brand/ProductGallery.test.tsx`
- Delete: `frontend/src/components/ui/ImageGallery.tsx`, `frontend/src/components/ui/ImageGallery.module.css`
- Modify: `frontend/src/pages/public/ProductDetailPage.tsx:8`, `:204`
- Modify: `CLAUDE.md` (product image line)

**Interfaces:**
- Consumes: `orderedImages` (Task 5); `FadeImage` (`components/ui/FadeImage`); `makeImage` (Task 5); vcs-ui `AspectRatio`.
- Produces: `export function ProductGallery(props: { readonly images: readonly ProductImage[]; readonly productName: string }): JSX.Element` — the main image's alt text is `productName`.

- [ ] **Step 1: Write the failing test**

Create `frontend/src/components/brand/ProductGallery.test.tsx`:

```tsx
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { makeImage } from '../../test-fixtures'
import { ProductGallery } from './ProductGallery'

const IMAGES = [
  makeImage({ id: 'a', url: 'a.webp', thumbnail_url: 'a-thumb.webp', sort_order: 1 }),
  makeImage({ id: 'b', url: 'b.webp', thumbnail_url: 'b-thumb.webp', sort_order: 0, is_primary: true }),
  makeImage({ id: 'c', url: 'c.webp', thumbnail_url: 'c-thumb.webp', sort_order: 2 }),
]

const mainImage = () => screen.getByRole('img', { name: 'Blue Dress' })

function swipe(fromX: number, toX: number) {
  fireEvent.touchStart(mainImage(), { touches: [{ clientX: fromX }] })
  fireEvent.touchEnd(mainImage(), { changedTouches: [{ clientX: toX }] })
}

describe('ProductGallery', () => {
  it('shows the primary image first as the main image', () => {
    render(<ProductGallery images={IMAGES} productName="Blue Dress" />)
    expect(mainImage()).toHaveAttribute('src', 'b.webp')
    const thumbs = screen.getAllByRole('button')
    expect(thumbs.map((t) => t.getAttribute('aria-label'))).toEqual(['View image 1', 'View image 2', 'View image 3'])
    expect(thumbs[0]).toHaveAttribute('aria-pressed', 'true')
  })

  it('switches the main image when a thumbnail is clicked', async () => {
    render(<ProductGallery images={IMAGES} productName="Blue Dress" />)
    await userEvent.click(screen.getByRole('button', { name: 'View image 3' }))
    expect(mainImage()).toHaveAttribute('src', 'c.webp')
    expect(screen.getByRole('button', { name: 'View image 3' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('swipes to the next and the previous image', () => {
    render(<ProductGallery images={IMAGES} productName="Blue Dress" />)
    swipe(300, 200)
    expect(mainImage()).toHaveAttribute('src', 'a.webp')
    swipe(100, 250)
    expect(mainImage()).toHaveAttribute('src', 'b.webp')
  })

  it('ignores short movements and stops at the ends', () => {
    render(<ProductGallery images={IMAGES} productName="Blue Dress" />)
    swipe(300, 280)
    expect(mainImage()).toHaveAttribute('src', 'b.webp')
    swipe(100, 300)
    expect(mainImage()).toHaveAttribute('src', 'b.webp')
  })

  it('shows a placeholder without images', () => {
    const { container } = render(<ProductGallery images={[]} productName="Blue Dress" />)
    expect(container.querySelector('img')).toBeNull()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('hides the thumbnail strip for a single image', () => {
    render(<ProductGallery images={[IMAGES[1]]} productName="Blue Dress" />)
    expect(mainImage()).toHaveAttribute('src', 'b.webp')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run src/components/brand/ProductGallery.test.tsx`
Expected: FAIL — `Failed to resolve import "./ProductGallery"`.

- [ ] **Step 3: Implement the gallery**

Create `frontend/src/components/brand/ProductGallery.tsx`:

```tsx
import { useRef, useState } from 'react'
import type { TouchEvent } from 'react'
import { AspectRatio } from '@shehandon/vcs-ui'
import type { ProductImage } from '../../types'
import { FadeImage } from '../ui/FadeImage'
import { orderedImages } from './productImages'
import styles from './ProductGallery.module.css'

/** Horizontal travel (px) that counts as a swipe rather than a tap. */
const SWIPE_THRESHOLD = 40

interface Props {
  readonly images: readonly ProductImage[]
  /** Alt text of the main image: the product name, exactly as received. */
  readonly productName: string
}

/** Main image with a thumbnail strip; swipe left/right on touch screens. */
export function ProductGallery({ images, productName }: Props) {
  const ordered = orderedImages(images)
  const [index, setIndex] = useState(0)
  const touchStartX = useRef<number | null>(null)
  const active = ordered[Math.min(index, ordered.length - 1)]

  if (!active) {
    return (
      <AspectRatio ratio="3 / 4" className={styles.main}>
        <span className={styles.placeholder} aria-hidden="true" />
      </AspectRatio>
    )
  }

  const show = (next: number) => setIndex(Math.max(0, Math.min(next, ordered.length - 1)))

  const handleTouchStart = (e: TouchEvent<HTMLElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null
  }

  const handleTouchEnd = (e: TouchEvent<HTMLElement>) => {
    const start = touchStartX.current
    const end = e.changedTouches[0]?.clientX
    touchStartX.current = null
    if (start === null || end === undefined) return
    const delta = end - start
    if (Math.abs(delta) < SWIPE_THRESHOLD) return
    show(delta < 0 ? index + 1 : index - 1)
  }

  return (
    <div className={styles.gallery}>
      <AspectRatio ratio="3 / 4" className={styles.main} onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
        <FadeImage key={active.id} src={active.url} alt={productName} className={styles.image} />
      </AspectRatio>
      {ordered.length > 1 && (
        <div className={styles.thumbs}>
          {ordered.map((image, i) => (
            <button
              key={image.id}
              type="button"
              aria-label={`View image ${i + 1}`}
              aria-pressed={image.id === active.id}
              onClick={() => show(i)}
              className={styles.thumb}
            >
              <img src={image.thumbnail_url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
```

Create `frontend/src/components/brand/ProductGallery.module.css`:

```css
.gallery {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}

/* pan-y keeps vertical page scrolling native while horizontal swipes change the image. */
.main {
  position: relative;
  overflow: hidden;
  background: var(--bg-subtle);
  touch-action: pan-y;
}

.image,
.placeholder {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.image {
  object-fit: cover;
}

.thumbs {
  display: flex;
  gap: var(--sp-2);
  overflow-x: auto;
}

.thumb {
  flex-shrink: 0;
  width: 4rem;
  aspect-ratio: 3 / 4;
  padding: 0;
  border: 1px solid transparent;
  background: var(--bg-subtle);
  cursor: pointer;
  opacity: 0.7;
  transition: opacity var(--dur) var(--ease), border-color var(--dur) var(--ease);
}

.thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.thumb:hover,
.thumb[aria-pressed='true'] {
  opacity: 1;
}

/* Decorative champagne frame on the selected thumbnail. */
.thumb[aria-pressed='true'] {
  border-color: var(--brand-champagne);
}

.thumb:focus-visible {
  outline: none;
  box-shadow: var(--ring);
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/components/brand/ProductGallery.test.tsx`
Expected: PASS (6 tests).

- [ ] **Step 5: Swap the product page over and delete the old gallery**

In `frontend/src/pages/public/ProductDetailPage.tsx`, replace:

```tsx
import { ImageGallery } from '../../components/ui/ImageGallery'
```

with:

```tsx
import { ProductGallery } from '../../components/brand/ProductGallery'
```

and replace:

```tsx
        <ImageGallery images={product.images} alt={product.name} />
```

with:

```tsx
        <ProductGallery key={product.id} images={product.images} productName={product.name} />
```

```bash
cd /Users/don/Desktop/Software/alienz
git rm frontend/src/components/ui/ImageGallery.tsx frontend/src/components/ui/ImageGallery.module.css
```

- [ ] **Step 6: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  164 passed (164)`, `Test Files  39 passed (39)`; build succeeds; `grep -rn "ImageGallery" frontend/src` (from the repo root) prints nothing.

- [ ] **Step 7: Update `CLAUDE.md`**

In the line starting `- Product imagery is square-cornered`, replace:

```
`ImageGallery` main image uses `border-radius: 12px`, thumbnails use `border-radius: 8px`.
```

with:

```
`components/brand/ProductGallery` shows the main image (primary first) with a thumbnail strip and swipes between images on touch.
```

- [ ] **Step 8: Verify the gallery in the browser (controller)**

Open `http://localhost:5173/shop`, open a product that has at least two images, and run:

```js
const main = document.querySelector('main img[alt]:not([alt=""])')
const thumbs = [...document.querySelectorAll('main button[aria-label^="View image"]')]
JSON.stringify({ radius: getComputedStyle(main.parentElement).borderTopLeftRadius, thumbs: thumbs.length >= 2, firstPressed: thumbs[0].getAttribute('aria-pressed') })
```

Expected: `{"radius":"0px","thumbs":true,"firstPressed":"true"}`. Clicking "View image 2" changes the main image. At 390 px with touch emulation, a left swipe on the main image shows the next image. Console shows no errors.

- [ ] **Step 9: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/components/brand/ProductGallery.tsx frontend/src/components/brand/ProductGallery.module.css \
  frontend/src/components/brand/ProductGallery.test.tsx frontend/src/pages/public/ProductDetailPage.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: add ProductGallery with thumbnails and swipe, replacing ImageGallery

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 13: `EnquiryDrawer`

Spec §2.2 `EnquiryDrawer` (right-side drawer: size, colour (pre-filled), quantity, message; submits via `submitEnquiry`), §3.3 (existing validation kept), §6 (inline errors in drawers; Esc / backdrop close; focus returns to the trigger), §8 ("`EnquiryDrawer` blocks submit without required size/colour"). The form moves unchanged from `ProductDetailPage` (Behaviour inventory): same messages, same payload `{ name, email, phone, size, color, quantity, message, product_id }`, guests type Name / Email / Phone, signed-in users send their profile's name, email and phone. Each time the drawer opens it starts from the size and colour chosen on the page, quantity 1 and an empty message.

Verified vcs-ui facts: `Chips mode="single"` is a `radiogroup` of `role="radio"` buttons; `NumberInput layout="flanking"` has `Increment` / `Decrement` buttons and passes `aria-label` to its spinbutton, and `Increment` calls `onChange(value + 1)`; `Drawer` is `role="dialog"` named by `title`, with focus handled by `useDrawerFocus` (Task 9). Guest-field tests match names with a prefix (`/^Name/`) because vcs-ui `Input` may decorate required labels; the size/colour validation tests run as a signed-in user so no native `required` field is involved.

**Files:**
- Create: `frontend/src/components/brand/EnquiryDrawer.tsx`
- Create: `frontend/src/components/brand/EnquiryDrawer.module.css`
- Test: `frontend/src/components/brand/EnquiryDrawer.test.tsx`

**Interfaces:**
- Consumes: `submitEnquiry(data: EnquiryPayload): Promise<Enquiry>` (`api/enquiries`); `useAuth()` (`hooks/useAuth`); `useDrawerFocus`, `useIsBelowMd`, `ColorSwatches`, `type SwatchColor` (Task 9); `Button` (Task 1); `Input` (`components/ui/Input`, props `{ label: string; error?: string } & vcs InputProps`); `makeProduct` (Task 5); vcs-ui `Drawer`, `Chips`, `NumberInput`, `Textarea`, `Stack`.
- Produces: `export function EnquiryDrawer(props: { readonly open: boolean; readonly onClose: () => void; readonly product: Product; readonly colors: readonly SwatchColor[]; readonly initialSize: string; readonly initialColor: string }): JSX.Element` — a dialog named `Enquire`; submit button `Send Enquiry`; `colors` are the product's colours with their hex.

- [ ] **Step 1: Write the failing test**

Create `frontend/src/components/brand/EnquiryDrawer.test.tsx`:

```tsx
import { useState } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Product, User } from '../../types'
import { makeProduct } from '../../test-fixtures'
import { EnquiryDrawer } from './EnquiryDrawer'

const mockSubmitEnquiry = vi.hoisted(() => vi.fn())
const auth = vi.hoisted(() => {
  const state: { user: User | null } = { user: null }
  return state
})

vi.mock('../../api/enquiries', () => ({ submitEnquiry: mockSubmitEnquiry }))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => auth }))

const USER: User = {
  id: 'u1', email: 'ada@example.com', role: 'client', first_name: 'Ada', last_name: 'Lovelace',
  phone: '+39 111', is_active: true, created_at: '',
}
const DRESS = makeProduct({ id: 'p1', sizes: ['S', 'M'], colors: ['Blue', 'Black'] })
const COLORS = [{ name: 'Blue', hex: '#1d3a8a' }, { name: 'Black', hex: '#000000' }]
const SENT = "Enquiry sent! We'll be in touch."

interface HarnessProps {
  readonly product?: Product
  readonly initialSize?: string
  readonly initialColor?: string
}

function Harness({ product = DRESS, initialSize = '', initialColor = '' }: HarnessProps) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Enquire about this piece</button>
      <EnquiryDrawer
        open={open}
        onClose={() => setOpen(false)}
        product={product}
        colors={COLORS}
        initialSize={initialSize}
        initialColor={initialColor}
      />
    </>
  )
}

async function openDrawer(props: HarnessProps = {}) {
  const user = userEvent.setup()
  render(<Harness {...props} />)
  await user.click(screen.getByRole('button', { name: 'Enquire about this piece' }))
  const drawer = screen.getByRole('dialog', { name: 'Enquire' })
  await waitFor(() => expect(drawer).toHaveFocus())
  return { user, drawer }
}

beforeEach(() => {
  auth.user = USER
  mockSubmitEnquiry.mockReset()
})

describe('EnquiryDrawer', () => {
  it('pre-fills the size and colour chosen on the page', async () => {
    const { drawer } = await openDrawer({ initialSize: 'M', initialColor: 'Blue' })
    expect(within(drawer).getByRole('radio', { name: 'M' })).toHaveAttribute('aria-checked', 'true')
    expect(within(drawer).getByRole('button', { name: 'Blue' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('blocks sending without a size when the product has sizes', async () => {
    const { user, drawer } = await openDrawer({ initialColor: 'Blue' })
    await user.click(within(drawer).getByRole('button', { name: 'Send Enquiry' }))
    expect(within(drawer).getByRole('alert')).toHaveTextContent('Please select a size.')
    expect(mockSubmitEnquiry).not.toHaveBeenCalled()
  })

  it('blocks sending without a colour when the product has colours', async () => {
    const { user, drawer } = await openDrawer({ initialSize: 'S' })
    await user.click(within(drawer).getByRole('button', { name: 'Send Enquiry' }))
    expect(within(drawer).getByRole('alert')).toHaveTextContent('Please select a colour.')
    expect(mockSubmitEnquiry).not.toHaveBeenCalled()
  })

  it('sends without size or colour when the product has none', async () => {
    mockSubmitEnquiry.mockResolvedValue({})
    const { user, drawer } = await openDrawer({ product: makeProduct({ id: 'p2' }) })
    await user.click(within(drawer).getByRole('button', { name: 'Send Enquiry' }))
    expect(await within(drawer).findByText(SENT)).toBeInTheDocument()
    expect(mockSubmitEnquiry).toHaveBeenCalledWith(expect.objectContaining({ size: '', color: '', product_id: 'p2' }))
  })

  it("sends a signed-in user's profile details with the selection", async () => {
    mockSubmitEnquiry.mockResolvedValue({})
    const { user, drawer } = await openDrawer({ initialSize: 'M', initialColor: 'Blue' })
    expect(within(drawer).queryByRole('textbox', { name: /^Name/ })).not.toBeInTheDocument()
    await user.click(within(drawer).getByRole('button', { name: 'Increment' }))
    await user.type(within(drawer).getByRole('textbox', { name: /^Message/ }), 'Is it lined?')
    await user.click(within(drawer).getByRole('button', { name: 'Send Enquiry' }))
    expect(await within(drawer).findByText(SENT)).toBeInTheDocument()
    expect(mockSubmitEnquiry).toHaveBeenCalledWith({
      name: 'Ada Lovelace', email: 'ada@example.com', phone: '+39 111',
      size: 'M', color: 'Blue', quantity: 2, message: 'Is it lined?', product_id: 'p1',
    })
  })

  it('asks guests for their name, email and phone', async () => {
    auth.user = null
    mockSubmitEnquiry.mockResolvedValue({})
    const { user, drawer } = await openDrawer({ initialSize: 'S', initialColor: 'Black' })
    await user.type(within(drawer).getByRole('textbox', { name: /^Name/ }), 'Bea')
    await user.type(within(drawer).getByRole('textbox', { name: /^Email/ }), 'bea@example.com')
    await user.type(within(drawer).getByRole('textbox', { name: /^Phone/ }), '+39 222')
    await user.click(within(drawer).getByRole('button', { name: 'Send Enquiry' }))
    expect(await within(drawer).findByText(SENT)).toBeInTheDocument()
    expect(mockSubmitEnquiry).toHaveBeenCalledWith({
      name: 'Bea', email: 'bea@example.com', phone: '+39 222',
      size: 'S', color: 'Black', quantity: 1, message: '', product_id: 'p1',
    })
  })

  it('shows an error when sending fails', async () => {
    mockSubmitEnquiry.mockRejectedValue(new Error('offline'))
    const { user, drawer } = await openDrawer({ initialSize: 'S', initialColor: 'Black' })
    await user.click(within(drawer).getByRole('button', { name: 'Send Enquiry' }))
    expect(await within(drawer).findByRole('alert')).toHaveTextContent('Failed to send enquiry. Please try again.')
  })

  it('closes on Esc and returns focus to the trigger', async () => {
    const { user } = await openDrawer()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Enquire about this piece' })).toHaveFocus()
  })
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run src/components/brand/EnquiryDrawer.test.tsx`
Expected: FAIL — `Failed to resolve import "./EnquiryDrawer"`.

- [ ] **Step 3: Implement the drawer**

Create `frontend/src/components/brand/EnquiryDrawer.tsx`:

```tsx
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Chips, Drawer, NumberInput, Stack, Textarea } from '@shehandon/vcs-ui'
import { submitEnquiry } from '../../api/enquiries'
import { useAuth } from '../../hooks/useAuth'
import { useDrawerFocus } from '../../hooks/useDrawerFocus'
import { useIsBelowMd } from '../../hooks/useMediaQuery'
import type { Product } from '../../types'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { ColorSwatches } from './ColorSwatches'
import type { SwatchColor } from './ColorSwatches'
import styles from './EnquiryDrawer.module.css'

interface Props {
  readonly open: boolean
  readonly onClose: () => void
  readonly product: Product
  /** The product's colours with their hex, in the product's order. */
  readonly colors: readonly SwatchColor[]
  readonly initialSize: string
  readonly initialColor: string
}

/** Enquiry form in a right-hand drawer, pre-filled with the size and colour chosen on the page. */
export function EnquiryDrawer({ open, onClose, product, colors, initialSize, initialColor }: Props) {
  const { user } = useAuth()
  const panelRef = useDrawerFocus(open)
  const fullScreen = useIsBelowMd()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [size, setSize] = useState(initialSize)
  const [color, setColor] = useState(initialColor)
  const [quantity, setQuantity] = useState(1)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Each time the drawer opens, start from the selection made on the page.
  useEffect(() => {
    if (!open) return
    setSize(initialSize)
    setColor(initialColor)
    setQuantity(1)
    setMessage('')
    setError(null)
    setSent(false)
  }, [open, initialSize, initialColor])

  const handleSubmit = async (e: FormEvent<HTMLElement>) => {
    e.preventDefault()
    if (!size && product.sizes.length > 0) {
      setError('Please select a size.')
      return
    }
    if (!color && product.colors.length > 0) {
      setError('Please select a colour.')
      return
    }
    setSending(true)
    setError(null)
    try {
      await submitEnquiry({
        name: user ? `${user.first_name} ${user.last_name}`.trim() : name,
        email: user ? user.email : email,
        phone: user ? user.phone : phone,
        size,
        color,
        quantity,
        message,
        product_id: product.id,
      })
      setSent(true)
    } catch {
      setError('Failed to send enquiry. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <Drawer ref={panelRef} open={open} onClose={onClose} title="Enquire" side="right" fullScreen={fullScreen}>
      {sent ? (
        <Stack direction="column" gap="6" className={styles.sent}>
          <p className={styles.sentMessage} role="status">Enquiry sent! We&apos;ll be in touch.</p>
          <Button variant="secondary" onClick={onClose}>Close</Button>
        </Stack>
      ) : (
        <Stack as="form" direction="column" gap="6" aria-label="Enquiry" onSubmit={(e) => void handleSubmit(e)}>
          <p className={styles.product}>{product.name}</p>

          {!user && (
            <>
              <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
              <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <Input label="Phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
            </>
          )}

          {product.sizes.length > 0 && (
            <div className={styles.field}>
              <p className={styles.label}>
                Size <span className={styles.required} aria-hidden="true">*</span>
              </p>
              <Chips
                mode="single"
                aria-label="Size"
                options={[...product.sizes]}
                value={size ? [size] : []}
                onChange={(value) => setSize(value[0] ?? '')}
              />
            </div>
          )}

          {product.colors.length > 0 && (
            <div className={styles.field}>
              <p className={styles.label}>
                Colour <span className={styles.required} aria-hidden="true">*</span>
              </p>
              <ColorSwatches
                label="Colour"
                mode="single"
                colors={colors}
                value={color ? [color] : []}
                onChange={(value) => setColor(value[0] ?? '')}
              />
            </div>
          )}

          <div className={styles.field}>
            <p className={styles.label}>Quantity</p>
            <NumberInput layout="flanking" min={1} value={quantity} onChange={setQuantity} aria-label="Quantity" />
          </div>

          <Textarea
            label="Message"
            helperText="Optional"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            placeholder="Any additional details…"
          />

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          <Button type="submit" loading={sending} fullWidth>
            Send Enquiry
          </Button>
        </Stack>
      )}
    </Drawer>
  )
}
```

Create `frontend/src/components/brand/EnquiryDrawer.module.css`:

```css
/* The product name is data: no text-transform. */
.product {
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 500;
  line-height: 1.2;
  color: var(--text);
}

.field {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}

/* Stone on parchment, 5.68:1. */
.label {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.required {
  color: var(--brand-bronze);
}

.error {
  font-size: 0.8125rem;
  color: var(--danger);
}

.sent {
  padding-top: var(--sp-4);
}

.sentMessage {
  font-family: var(--font-display);
  font-size: 1.5rem;
  line-height: 1.3;
  color: var(--text);
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/components/brand/EnquiryDrawer.test.tsx`
Expected: PASS (8 tests), no stderr output.

- [ ] **Step 5: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  172 passed (172)`, `Test Files  40 passed (40)`; build succeeds.

- [ ] **Step 6: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/components/brand/EnquiryDrawer.tsx frontend/src/components/brand/EnquiryDrawer.module.css \
  frontend/src/components/brand/EnquiryDrawer.test.tsx
git commit -F- <<'EOF'
feat: add EnquiryDrawer with the existing enquiry validation

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 14: Product detail page

Spec §3.3 and decision 4: breadcrumb, `ProductGallery`, title, Bronze price, colour swatches, size `Chips`; "Enquire about this piece" opens `EnquiryDrawer` pre-filled with the chosen size and colour (validation lives in the drawer, Task 13); wishlist button; `Accordion` with Description, Details, Fit & Material; "You may also like" — 4 products from the same category (`getProducts({ category, page_size: 5 })`, minus the current product, first 4). Single column below `md` (§3.7).

The breadcrumb and title come from `PageHeader` at the top of the info column (it already handles in-app breadcrumb clicks). Today's attribute groups keep their labels and move into the accordion: Details = Category, Models, Style; Fit & Material = Fits, Materials; each group is shown only when non-empty and is a `role="group"` named by its label, so tests can scope to it (collapsed panels stay in the DOM with `hidden`, verified — role queries need `{ hidden: true }`). The Back button keeps today's behaviour (history back, or `/shop` on a fresh load). "Product not found." becomes an `EmptyState` with a link back to the shop. Colour hexes come from `getProductFilters()`; unknown colours get a neutral swatch. Names, category names and colours render as received (D10).

`ProductDetailPage.test.tsx` is updated: its `getProducts` mock returned `{ results: [] }` (wrong shape — the page silently failed), `as any` is replaced by the typed fixture, and assertions that `Blue Dress` / `Dresses` appear once are scoped, because the breadcrumb now repeats them.

**Files:**
- Modify: `frontend/src/pages/public/ProductDetailPage.tsx` (whole file)
- Modify: `frontend/src/pages/public/ProductDetailPage.module.css` (whole file)
- Modify: `frontend/src/pages/public/ProductDetailPage.test.tsx` (whole file; the eight existing tests are kept and updated)

**Interfaces:**
- Consumes: `getProduct`, `getProductFilters`, `getProducts` (`api/products`); `PageHeader`, `type PageHeaderCrumb`, `SectionHeader` (Plan 1); `ButtonLink`, `Button` (Task 1); `WishlistButton` (Task 4); `formatPrice`, `makeProduct`, `makeProducts` (Task 5); `ProductGrid` (Task 6); `ColorSwatches` (Task 9); `ProductGallery` (Task 12); `EnquiryDrawer` (Task 13); `settle` (Task 2); vcs-ui `Accordion`, `type AccordionItem`, `Chips`, `Container`, `EmptyState`, `Grid`, `Skeleton`, `Stack`.
- Produces: `export function ProductDetailPage(): JSX.Element` (unchanged export).

- [ ] **Step 1: Rewrite the test file**

Replace the whole of `frontend/src/pages/public/ProductDetailPage.test.tsx` with:

```tsx
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ToastProvider } from '@shehandon/vcs-ui'
import { beforeEach, expect, it, vi } from 'vitest'
import type { Product } from '../../types'
import { makeProduct, makeProducts } from '../../test-fixtures'
import { settle } from '../../test-utils'
import { ProductDetailPage } from './ProductDetailPage'

const mockProduct: Product = makeProduct({
  id: '1', name: 'Blue Dress', slug: 'blue-dress', description: 'Nice',
  price: 49.99, category_id: 'c1', category_ids: ['c1'],
  category: { id: 'c1', name: 'Dresses', slug: 'dresses', sort_order: 1, show_in_navbar: true },
  sizes: ['S', 'M'], colors: ['Blue'],
  models: ['Regular'], fits: ['Slim'], materials: ['Cotton', 'Linen'],
  accessory_styles: ['Casual'],
})

const mockGetProduct = vi.hoisted(() => vi.fn())
const mockGetProducts = vi.hoisted(() => vi.fn())

vi.mock('../../api/products', () => ({
  getProduct: mockGetProduct,
  getProductFilters: vi.fn().mockResolvedValue({ colors: [{ name: 'Blue', hex: '#1d3a8a' }], sizes: [] }),
  getProducts: mockGetProducts,
}))
vi.mock('../../api/enquiries', () => ({ submitEnquiry: vi.fn() }))
vi.mock('../../hooks/useAuth', () => ({
  useAuth: vi.fn().mockReturnValue({ user: null }),
}))
vi.mock('../../contexts/WishlistContext', () => ({
  useWishlist: () => ({ isWishlisted: () => false, toggle: vi.fn() }),
}))

async function renderAt(path: string) {
  render(
    <ToastProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/shop/:slug" element={<ProductDetailPage />} />
          <Route path="/shop" element={<p>shop page</p>} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  )
  await settle()
}

const attributeGroup = (name: string) => screen.getByRole('group', { name, hidden: true })

beforeEach(() => {
  mockGetProduct.mockReset()
  mockGetProduct.mockResolvedValue(mockProduct)
  mockGetProducts.mockReset()
  mockGetProducts.mockResolvedValue({ items: [], total: 0, page: 1, page_size: 5 })
})

it('shows product name and price', async () => {
  await renderAt('/shop/blue-dress')
  expect(screen.getByRole('heading', { level: 1, name: 'Blue Dress' })).toBeInTheDocument()
  expect(screen.getByText('€49.99')).toBeInTheDocument()
})

it('shows not found message when product fetch fails', async () => {
  mockGetProduct.mockRejectedValueOnce(new Error('Not found'))
  await renderAt('/shop/missing')
  expect(screen.getByText(/product not found/i)).toBeInTheDocument()
})

it('shows category chip', async () => {
  await renderAt('/shop/blue-dress')
  expect(within(attributeGroup('Category')).getByText('Dresses')).toBeInTheDocument()
})

it('shows materials chips', async () => {
  await renderAt('/shop/blue-dress')
  const group = attributeGroup('Materials')
  expect(within(group).getByText('Cotton')).toBeInTheDocument()
  expect(within(group).getByText('Linen')).toBeInTheDocument()
})

it('shows fits chips', async () => {
  await renderAt('/shop/blue-dress')
  expect(within(attributeGroup('Fits')).getByText('Slim')).toBeInTheDocument()
})

it('shows models chips', async () => {
  await renderAt('/shop/blue-dress')
  expect(within(attributeGroup('Models')).getByText('Regular')).toBeInTheDocument()
})

it('shows accessory_styles chips', async () => {
  await renderAt('/shop/blue-dress')
  expect(within(attributeGroup('Style')).getByText('Casual')).toBeInTheDocument()
})

it('does not render empty attribute groups', async () => {
  mockGetProduct.mockResolvedValueOnce(
    makeProduct({ ...mockProduct, category: undefined, materials: [], fits: [], models: [], accessory_styles: [] }),
  )
  await renderAt('/shop/blue-dress')
  expect(screen.getByRole('heading', { level: 1, name: 'Blue Dress' })).toBeInTheDocument()
  expect(screen.queryByText('Category')).not.toBeInTheDocument()
  expect(screen.queryByText('Materials')).not.toBeInTheDocument()
  expect(screen.queryByText('Fits')).not.toBeInTheDocument()
  expect(screen.queryByText('Models')).not.toBeInTheDocument()
  expect(screen.queryByText('Style')).not.toBeInTheDocument()
})

it('links the breadcrumb to the shop and the category', async () => {
  await renderAt('/shop/blue-dress')
  expect(screen.getByRole('link', { name: 'Shop' })).toHaveAttribute('href', '/shop')
  expect(screen.getByRole('link', { name: 'Dresses' })).toHaveAttribute('href', '/shop?category=dresses')
})

it('opens the enquiry drawer with the chosen size and colour', async () => {
  await renderAt('/shop/blue-dress')
  const user = userEvent.setup()
  await user.click(screen.getByRole('radio', { name: 'M' }))
  await user.click(screen.getByRole('button', { name: 'Blue' }))
  await user.click(screen.getByRole('button', { name: 'Enquire about this piece' }))
  const drawer = screen.getByRole('dialog', { name: 'Enquire' })
  expect(within(drawer).getByRole('radio', { name: 'M' })).toHaveAttribute('aria-checked', 'true')
  expect(within(drawer).getByRole('button', { name: 'Blue' })).toHaveAttribute('aria-pressed', 'true')
  await waitFor(() => expect(drawer).toHaveFocus())
})

it('shows up to four related pieces from the same category', async () => {
  mockGetProducts.mockResolvedValue({ items: [mockProduct, ...makeProducts(5)], total: 6, page: 1, page_size: 5 })
  await renderAt('/shop/blue-dress')
  expect(mockGetProducts).toHaveBeenCalledWith({ category: 'dresses', page_size: 5 })
  const list = screen.getByRole('list', { name: 'You may also like' })
  expect(within(list).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
    'Piece 1', 'Piece 2', 'Piece 3', 'Piece 4',
  ])
})

it('offers the wishlist button', async () => {
  await renderAt('/shop/blue-dress')
  expect(screen.getByRole('button', { name: 'Save to wishlist' })).toHaveAttribute('aria-pressed', 'false')
})

it('goes back to the shop when opened directly', async () => {
  await renderAt('/shop/blue-dress')
  await userEvent.click(screen.getByRole('button', { name: 'Back' }))
  expect(screen.getByText('shop page')).toBeInTheDocument()
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run src/pages/public/ProductDetailPage.test.tsx`
Expected: FAIL — among others `Unable to find role="group" and name "Category"`, `Unable to find role="button" and name "Enquire about this piece"`, and the related-pieces list.

- [ ] **Step 3: Rewrite the page**

Replace the whole of `frontend/src/pages/public/ProductDetailPage.tsx` with:

```tsx
import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Accordion, Chips, Container, EmptyState, Grid, Skeleton, Stack } from '@shehandon/vcs-ui'
import type { AccordionItem } from '@shehandon/vcs-ui'
import { getProduct, getProductFilters, getProducts } from '../../api/products'
import { PageHeader } from '../../components/brand/PageHeader'
import type { PageHeaderCrumb } from '../../components/brand/PageHeader'
import { SectionHeader } from '../../components/brand/SectionHeader'
import { ProductGallery } from '../../components/brand/ProductGallery'
import { ProductGrid } from '../../components/brand/ProductGrid'
import { ColorSwatches } from '../../components/brand/ColorSwatches'
import { EnquiryDrawer } from '../../components/brand/EnquiryDrawer'
import { WishlistButton } from '../../components/brand/WishlistButton'
import { ButtonLink } from '../../components/brand/ButtonLink'
import { formatPrice } from '../../components/brand/formatPrice'
import { Button } from '../../components/ui/Button'
import type { Product } from '../../types'
import styles from './ProductDetailPage.module.css'

/** "You may also like" shows this many pieces from the same category. */
const RELATED_LIMIT = 4

interface AttributeGroupProps {
  readonly label: string
  readonly values: readonly string[]
}

function AttributeGroup({ label, values }: AttributeGroupProps) {
  if (values.length === 0) return null
  return (
    <div role="group" aria-label={label} className={styles.attribute}>
      <span className={styles.label}>{label}</span>
      <Stack direction="row" wrap gap="2">
        {values.map((value) => (
          <span key={value} className={styles.attributeValue}>{value}</span>
        ))}
      </Stack>
    </div>
  )
}

function accordionItemsFor(product: Product): AccordionItem[] {
  const items: AccordionItem[] = []
  if (product.description) {
    items.push({ value: 'description', title: 'Description', content: <p className={styles.description}>{product.description}</p> })
  }
  if (product.category || product.models.length > 0 || product.accessory_styles.length > 0) {
    items.push({
      value: 'details',
      title: 'Details',
      content: (
        <Stack direction="column" gap="4">
          {product.category && <AttributeGroup label="Category" values={[product.category.name]} />}
          <AttributeGroup label="Models" values={product.models} />
          <AttributeGroup label="Style" values={product.accessory_styles} />
        </Stack>
      ),
    })
  }
  if (product.fits.length > 0 || product.materials.length > 0) {
    items.push({
      value: 'fit',
      title: 'Fit & Material',
      content: (
        <Stack direction="column" gap="4">
          <AttributeGroup label="Fits" values={product.fits} />
          <AttributeGroup label="Materials" values={product.materials} />
        </Stack>
      ),
    })
  }
  return items
}

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const location = useLocation()

  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [colorHex, setColorHex] = useState<Readonly<Record<string, string>>>({})
  const [related, setRelated] = useState<readonly Product[]>([])
  const [selectedSize, setSelectedSize] = useState('')
  const [selectedColor, setSelectedColor] = useState('')
  const [enquiryOpen, setEnquiryOpen] = useState(false)

  useEffect(() => {
    if (!slug) {
      setNotFound(true)
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    setNotFound(false)
    setSelectedSize('')
    setSelectedColor('')
    getProduct(slug)
      .then((result) => {
        if (active) setProduct(result)
      })
      .catch(() => {
        if (active) setNotFound(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [slug])

  useEffect(() => {
    let active = true
    getProductFilters()
      .then((filters) => {
        if (!active) return
        const map: Record<string, string> = {}
        for (const c of filters.colors) map[c.name] = c.hex
        setColorHex(map)
      })
      .catch(() => {
        // Swatches fall back to a neutral colour.
        if (active) setColorHex({})
      })
    return () => {
      active = false
    }
  }, [])

  const categorySlug = product?.category?.slug
  const productId = product?.id

  useEffect(() => {
    setRelated([])
    if (!categorySlug || !productId) return
    let active = true
    getProducts({ category: categorySlug, page_size: RELATED_LIMIT + 1 })
      .then((result) => {
        if (active) setRelated(result.items.filter((p) => p.id !== productId).slice(0, RELATED_LIMIT))
      })
      .catch(() => {
        if (active) setRelated([])
      })
    return () => {
      active = false
    }
  }, [categorySlug, productId])

  const handleBack = () => {
    if (location.key !== 'default') navigate(-1)
    else navigate('/shop')
  }

  if (loading) {
    return (
      <Container size="lg" padding={{ base: '4', md: '6' }} className={styles.page}>
        <Grid columns={{ base: 1, md: 2 }} gap={{ base: '8', md: '12' }}>
          <Skeleton variant="rect" animation="shimmer" className={styles.imageSkeleton} />
          <Stack direction="column" gap="4">
            <Skeleton variant="text" animation="shimmer" className={styles.titleSkeleton} />
            <Skeleton variant="text" animation="shimmer" className={styles.priceSkeleton} />
            <Skeleton variant="text" animation="shimmer" lines={3} />
          </Stack>
        </Grid>
      </Container>
    )
  }

  if (notFound || !product) {
    return (
      <Container size="md" padding={{ base: '4', md: '6' }} className={styles.page}>
        <EmptyState
          variant="no-results"
          title="Product not found."
          description="It may have been removed or renamed."
          action={<ButtonLink to="/shop">Back to the shop</ButtonLink>}
        />
      </Container>
    )
  }

  const crumbs: PageHeaderCrumb[] = [
    { label: 'Shop', to: '/shop' },
    ...(product.category ? [{ label: product.category.name, to: `/shop?category=${product.category.slug}` }] : []),
    { label: product.name },
  ]
  const swatches = product.colors.map((name) => ({ name, hex: colorHex[name] }))
  const accordionItems = accordionItemsFor(product)

  return (
    <Container size="lg" padding={{ base: '4', md: '6' }} className={styles.page}>
      <Button
        variant="tertiary"
        leftIcon={<ArrowLeft size={14} strokeWidth={1.5} aria-hidden="true" />}
        onClick={handleBack}
        className={styles.back}
      >
        Back
      </Button>

      <Grid columns={{ base: 1, md: 2 }} gap={{ base: '8', md: '12' }}>
        <ProductGallery key={product.id} images={product.images} productName={product.name} />

        <Stack direction="column" gap="6">
          <PageHeader title={product.name} crumbs={crumbs} />
          <p className={styles.price}>{formatPrice(product.price)}</p>

          {product.colors.length > 0 && (
            <div className={styles.field}>
              <p className={styles.label}>Colour</p>
              <ColorSwatches
                label="Colour"
                mode="single"
                colors={swatches}
                value={selectedColor ? [selectedColor] : []}
                onChange={(value) => setSelectedColor(value[0] ?? '')}
              />
            </div>
          )}

          {product.sizes.length > 0 && (
            <div className={styles.field}>
              <p className={styles.label}>Size</p>
              <Chips
                mode="single"
                aria-label="Size"
                options={[...product.sizes]}
                value={selectedSize ? [selectedSize] : []}
                onChange={(value) => setSelectedSize(value[0] ?? '')}
              />
            </div>
          )}

          <Stack direction="column" gap="4" align="start">
            <Button fullWidth aria-haspopup="dialog" onClick={() => setEnquiryOpen(true)}>
              Enquire about this piece
            </Button>
            <WishlistButton productId={product.id} productName={product.name} appearance="labelled" />
          </Stack>

          {accordionItems.length > 0 && <Accordion type="multiple" variant="separated" items={accordionItems} />}
        </Stack>
      </Grid>

      {related.length > 0 && (
        <section className={styles.related}>
          <SectionHeader title="You may also like" />
          <ProductGrid label="You may also like" products={related} />
        </section>
      )}

      <EnquiryDrawer
        open={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        product={product}
        colors={swatches}
        initialSize={selectedSize}
        initialColor={selectedColor}
      />
    </Container>
  )
}
```

Replace the whole of `frontend/src/pages/public/ProductDetailPage.module.css` with:

```css
.page {
  padding-bottom: var(--sp-16);
}

.back {
  margin-block: var(--sp-4);
}

/* Bronze, 5.31:1 on ivory. */
.price {
  font-size: 1.125rem;
  letter-spacing: 0.06em;
  color: var(--brand-bronze);
}

.field,
.attribute {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}

/* Stone, 5.30:1 on ivory. */
.label {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.description {
  font-size: 1rem;
  line-height: 1.65;
  color: var(--text);
}

/* Attribute values are data: no text-transform. */
.attributeValue {
  padding: var(--sp-1) var(--sp-3);
  border: 1px solid var(--border);
  font-size: 0.8125rem;
  color: var(--text);
}

.related {
  padding-top: var(--sp-16);
}

.imageSkeleton {
  width: 100%;
  aspect-ratio: 3 / 4;
}

.titleSkeleton {
  width: 70%;
  height: 2.5rem;
}

.priceSkeleton {
  width: 6rem;
  height: 1.125rem;
}
```

- [ ] **Step 4: Run the page test to verify it passes**

Run: `npx vitest run src/pages/public/ProductDetailPage.test.tsx`
Expected: PASS (13 tests), no stderr output other than the React Router future-flag notices.

- [ ] **Step 5: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  177 passed (177)`, `Test Files  40 passed (40)`; build succeeds; `grep -rn "ui/Chip\|ImageGallery" frontend/src/pages/public` (from the repo root) prints nothing.

- [ ] **Step 6: Verify the product page (controller)**

Open `http://localhost:5173/shop`, open a product that has sizes and colours, and at 390, 768 and 1440 px run:

```js
const main = document.querySelector('main img[alt]:not([alt=""])')
const grid = main.closest('[style*="--grid-cols-base"]')
JSON.stringify({
  cols: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
  price: getComputedStyle([...document.querySelectorAll('main p')].find((p) => p.textContent.startsWith('€'))).color,
  breadcrumb: Boolean(document.querySelector('main nav a[href="/shop"]')),
  cta: [...document.querySelectorAll('main button')].some((b) => b.textContent === 'Enquire about this piece'),
})
```

Expected at 390: `{"cols":1,"price":"rgb(122, 95, 48)","breadcrumb":true,"cta":true}`; at 768 and 1440 `"cols":2` with the other values unchanged. Choose a size and a colour, click "Enquire about this piece": the drawer opens with both pre-selected and focus inside it; sending without a size (on a product with sizes) shows "Please select a size."; at 390 px the drawer fills the screen. Esc closes it and focus returns to the CTA. Console shows no errors.

- [ ] **Step 7: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/pages/public/ProductDetailPage.tsx frontend/src/pages/public/ProductDetailPage.module.css \
  frontend/src/pages/public/ProductDetailPage.test.tsx
git commit -F- <<'EOF'
feat: rebuild the product page with gallery, enquiry drawer and related pieces

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 15: Contact, Maintenance and the new Not-found page

Spec §3.4 (Contact: `PageHeader`, contact details left — phone, email, Instagram, TikTok — and the form on a Parchment card right; same `submitEnquiry` call), §3.5 (Maintenance: full-screen Ivory, logo, Cormorant message), §3.6 (Not found: catch-all `*` inside `PublicLayout`, logo, "This page has moved on", button to `/shop`). The contact copy and behaviour are unchanged (Behaviour inventory); the success message now replaces the form inside the card instead of the whole page. The maintenance page keeps its two sentences and its standalone `/maintenance` route (there is no frontend redirect to it today, and none is added). D9 gives the not-found heading but not the button label; the plan uses "Back to the shop", the same label as the product page's not-found state. Verified: vcs-ui `Card` renders `<div class="_card …">`; `ButtonLink` (Task 1) keeps a real `href` and navigates in-app.

**Files:**
- Modify: `frontend/src/pages/public/ContactPage.tsx` (whole file)
- Modify: `frontend/src/pages/public/ContactPage.module.css` (whole file)
- Test: `frontend/src/pages/public/ContactPage.test.tsx` (new)
- Modify: `frontend/src/pages/public/MaintenancePage.tsx` (whole file)
- Create: `frontend/src/pages/public/MaintenancePage.module.css`
- Test: `frontend/src/pages/public/MaintenancePage.test.tsx` (new)
- Create: `frontend/src/pages/public/NotFoundPage.tsx`
- Create: `frontend/src/pages/public/NotFoundPage.module.css`
- Test: `frontend/src/pages/public/NotFoundPage.test.tsx`
- Modify: `frontend/src/App.tsx` (one import, one route)
- Modify: `frontend/src/App.test.tsx`

**Interfaces:**
- Consumes: `submitEnquiry` (`api/enquiries`); `PageHeader` (Plan 1); `CONTACT`, `PHONE_HREF`, `InstagramIcon`, `TikTokIcon` (Task 3); `ButtonLink`, `Button` (Task 1); `Input` (`components/ui/Input`); `settle` (Task 2); vcs-ui `Card`, `Container`, `Grid`, `Stack`, `Textarea`.
- Produces: `export function ContactPage(): JSX.Element`, `export function MaintenancePage(): JSX.Element` (unchanged exports); `export function NotFoundPage(): JSX.Element`; route `<Route path="*" element={<NotFoundPage />} />` as the last child of the `PublicLayout` route.

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/pages/public/ContactPage.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CONTACT } from '../../components/brand/contact'
import { ContactPage } from './ContactPage'

const mockSubmitEnquiry = vi.hoisted(() => vi.fn())
vi.mock('../../api/enquiries', () => ({ submitEnquiry: mockSubmitEnquiry }))

function renderContact() {
  render(
    <MemoryRouter>
      <ContactPage />
    </MemoryRouter>,
  )
}

async function fillAndSend() {
  const user = userEvent.setup()
  await user.type(screen.getByRole('textbox', { name: /^Name/ }), 'Ada')
  await user.type(screen.getByRole('textbox', { name: /^Email/ }), 'ada@example.com')
  await user.type(screen.getByRole('textbox', { name: /^Message/ }), 'Hello')
  await user.click(screen.getByRole('button', { name: 'Send Message' }))
}

beforeEach(() => {
  mockSubmitEnquiry.mockReset()
})

describe('ContactPage', () => {
  it('shows the contact details', () => {
    renderContact()
    expect(screen.getByRole('heading', { level: 1, name: 'Contact' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '+39 389 143 8813' })).toHaveAttribute('href', 'tel:+393891438813')
    expect(screen.getByRole('link', { name: 'info@alienz.store' })).toHaveAttribute('href', 'mailto:info@alienz.store')
    expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', CONTACT.instagramUrl)
    expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute('target', '_blank')
    expect(screen.getByRole('link', { name: 'TikTok' })).toHaveAttribute('href', CONTACT.tiktokUrl)
  })

  it('sends the message and thanks the visitor', async () => {
    mockSubmitEnquiry.mockResolvedValue({})
    renderContact()
    await fillAndSend()
    expect(await screen.findByText("Thanks! We'll be in touch.")).toBeInTheDocument()
    expect(mockSubmitEnquiry).toHaveBeenCalledWith({ name: 'Ada', email: 'ada@example.com', phone: '', message: 'Hello' })
  })

  it('shows an error when sending fails', async () => {
    mockSubmitEnquiry.mockRejectedValue(new Error('offline'))
    renderContact()
    await fillAndSend()
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to send. Please try again.')
  })
})
```

Create `frontend/src/pages/public/MaintenancePage.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MaintenancePage } from './MaintenancePage'

describe('MaintenancePage', () => {
  it('shows the logo and the maintenance message', () => {
    render(<MaintenancePage />)
    expect(screen.getByRole('img', { name: 'The Alienz' })).toHaveAttribute('src', '/logo.png')
    expect(screen.getByRole('heading', { level: 1, name: "We'll be back soon" })).toBeInTheDocument()
    expect(screen.getByText('The store is temporarily down for maintenance.')).toBeInTheDocument()
  })
})
```

Create `frontend/src/pages/public/NotFoundPage.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { NotFoundPage } from './NotFoundPage'

function renderAtUnknownPath() {
  render(
    <MemoryRouter initialEntries={['/no-such-page']}>
      <Routes>
        <Route path="/shop" element={<p>shop page</p>} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('NotFoundPage', () => {
  it('shows the logo and the message', () => {
    renderAtUnknownPath()
    expect(screen.getByRole('img', { name: 'The Alienz' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'This page has moved on' })).toBeInTheDocument()
  })

  it('links to the shop', async () => {
    renderAtUnknownPath()
    const link = screen.getByRole('link', { name: 'Back to the shop' })
    expect(link).toHaveAttribute('href', '/shop')
    await userEvent.click(link)
    expect(screen.getByText('shop page')).toBeInTheDocument()
  })
})
```

In `frontend/src/App.test.tsx`, replace:

```tsx
import { describe, it, expect, vi } from 'vitest'
```

with:

```tsx
import { afterEach, describe, it, expect, vi } from 'vitest'
```

and replace:

```tsx
describe('App', () => {
```

with:

```tsx
afterEach(() => {
  window.history.pushState({}, '', '/')
})

describe('App', () => {
  it('shows the not-found page for unknown paths', async () => {
    window.history.pushState({}, '', '/no-such-page')
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'This page has moved on' })).toBeInTheDocument()
    await settle()
  })

```

- [ ] **Step 2: Run them to verify they fail**

Run: `npx vitest run src/pages/public/ContactPage.test.tsx src/pages/public/MaintenancePage.test.tsx src/pages/public/NotFoundPage.test.tsx src/App.test.tsx`
Expected: FAIL — `Failed to resolve import "./NotFoundPage"`; `ContactPage` fails on the `Instagram` link; `MaintenancePage` fails on the logo; the App not-found test fails (no heading).

- [ ] **Step 3: Rewrite the contact page**

Replace the whole of `frontend/src/pages/public/ContactPage.tsx` with:

```tsx
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Card, Container, Grid, Stack, Textarea } from '@shehandon/vcs-ui'
import { submitEnquiry } from '../../api/enquiries'
import { PageHeader } from '../../components/brand/PageHeader'
import { CONTACT, PHONE_HREF } from '../../components/brand/contact'
import { InstagramIcon, TikTokIcon } from '../../components/brand/SocialIcons'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import styles from './ContactPage.module.css'

export function ContactPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent<HTMLElement>) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await submitEnquiry({ name, email, phone: '', message })
      setSent(true)
    } catch {
      setError('Failed to send. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Container size="lg" padding={{ base: '4', md: '6' }} className={styles.page}>
      <PageHeader title="Contact" />

      <Grid columns={{ base: 1, md: 2 }} gap={{ base: '8', md: '12' }}>
        <Stack direction="column" gap="6">
          <div className={styles.detail}>
            <p className={styles.label}>Phone</p>
            <a href={PHONE_HREF} className={styles.link}>{CONTACT.phone}</a>
          </div>
          <div className={styles.detail}>
            <p className={styles.label}>Email</p>
            <a href={`mailto:${CONTACT.email}`} className={styles.link}>{CONTACT.email}</a>
          </div>
          <div className={styles.detail}>
            <p className={styles.label}>Follow</p>
            <Stack direction="row" gap="4">
              <a href={CONTACT.instagramUrl} target="_blank" rel="noopener noreferrer" className={styles.social}>
                <InstagramIcon />
                Instagram
              </a>
              <a href={CONTACT.tiktokUrl} target="_blank" rel="noopener noreferrer" className={styles.social}>
                <TikTokIcon />
                TikTok
              </a>
            </Stack>
          </div>
        </Stack>

        <Card padding="lg" className={styles.card}>
          {sent ? (
            <p className={styles.success} role="status">Thanks! We&apos;ll be in touch.</p>
          ) : (
            <Stack as="form" direction="column" gap="6" aria-label="Contact form" onSubmit={(e) => void handleSubmit(e)}>
              <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
              <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <Textarea label="Message" value={message} onChange={(e) => setMessage(e.target.value)} required rows={5} />
              {error && (
                <p className={styles.error} role="alert">
                  {error}
                </p>
              )}
              <Button type="submit" loading={loading}>
                Send Message
              </Button>
            </Stack>
          )}
        </Card>
      </Grid>
    </Container>
  )
}
```

Replace the whole of `frontend/src/pages/public/ContactPage.module.css` with:

```css
.page {
  padding-bottom: var(--sp-16);
}

.detail {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
}

/* Stone, 5.30:1 on ivory. */
.label {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.link {
  font-family: var(--font-display);
  font-size: 1.5rem;
  color: var(--text);
  text-decoration: none;
  transition: color var(--dur) var(--ease);
}

.link:hover {
  color: var(--brand-bronze);
}

/* Text link with a decorative champagne underline. */
.social {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-2);
  padding-bottom: 0.125rem;
  border-bottom: 1px solid var(--brand-champagne);
  font-size: 0.8125rem;
  letter-spacing: 0.08em;
  color: var(--text);
  text-decoration: none;
}

/* Parchment card (vcs-ui Card defaults to a glass background). */
.card {
  background: var(--surface);
  border: 1px solid var(--border);
}

.success {
  font-family: var(--font-display);
  font-size: 1.5rem;
  line-height: 1.3;
  color: var(--text);
}

.error {
  font-size: 0.8125rem;
  color: var(--danger);
}
```

- [ ] **Step 4: Rewrite the maintenance page and add the not-found page**

Replace the whole of `frontend/src/pages/public/MaintenancePage.tsx` with:

```tsx
import styles from './MaintenancePage.module.css'

/** Standalone full-screen page (no header/footer) shown at /maintenance. */
export function MaintenancePage() {
  return (
    <main className={styles.page}>
      <img src="/logo.png" alt="The Alienz" className={styles.logo} />
      <span className={styles.rule} aria-hidden="true" />
      <h1 className={styles.title}>We&apos;ll be back soon</h1>
      <p className={styles.text}>The store is temporarily down for maintenance.</p>
    </main>
  )
}
```

Create `frontend/src/pages/public/MaintenancePage.module.css`:

```css
.page {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--sp-6);
  padding: var(--sp-8) var(--sp-6);
  text-align: center;
  background: var(--bg);
  color: var(--text);
}

.logo {
  display: block;
  height: 1.75rem;
  width: auto;
}

/* Decorative champagne line. */
.rule {
  display: block;
  width: 3rem;
  height: 1px;
  background: var(--brand-champagne);
}

.title {
  font-family: var(--font-display);
  font-weight: 500;
  font-size: 2.25rem;
  line-height: 1.1;
}

.text {
  font-size: 1rem;
  line-height: 1.65;
  color: var(--text-muted);
}

@media (min-width: 768px) {
  .title {
    font-size: 3.25rem;
  }
}
```

Create `frontend/src/pages/public/NotFoundPage.tsx`:

```tsx
import { Container } from '@shehandon/vcs-ui'
import { ButtonLink } from '../../components/brand/ButtonLink'
import styles from './NotFoundPage.module.css'

/** Catch-all page for unknown paths, inside the public layout. */
export function NotFoundPage() {
  return (
    <Container size="sm" padding={{ base: '4', md: '6' }} className={styles.page}>
      <img src="/logo.png" alt="The Alienz" className={styles.logo} />
      <h1 className={styles.title}>This page has moved on</h1>
      <ButtonLink to="/shop">Back to the shop</ButtonLink>
    </Container>
  )
}
```

Create `frontend/src/pages/public/NotFoundPage.module.css`:

```css
.page {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-6);
  padding-block: var(--sp-24);
  text-align: center;
}

.logo {
  display: block;
  height: 1.5rem;
  width: auto;
}

.title {
  font-family: var(--font-display);
  font-weight: 500;
  font-size: 2.25rem;
  line-height: 1.1;
  color: var(--text);
}

@media (min-width: 768px) {
  .title {
    font-size: 3.25rem;
  }
}
```

- [ ] **Step 5: Add the catch-all route**

In `frontend/src/App.tsx`, after:

```tsx
import { ContactPage } from './pages/public/ContactPage'
```

add:

```tsx
import { NotFoundPage } from './pages/public/NotFoundPage'
```

and replace:

```tsx
                    <Route path="/account/profile" element={<ProfilePage />} />
                  </Route>
                </Route>
```

with:

```tsx
                    <Route path="/account/profile" element={<ProfilePage />} />
                  </Route>
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npx vitest run src/pages/public/ContactPage.test.tsx src/pages/public/MaintenancePage.test.tsx src/pages/public/NotFoundPage.test.tsx src/App.test.tsx`
Expected: PASS (8 tests: 3 + 1 + 2 + 2).

- [ ] **Step 7: Run the full suite, check the output and build**

Run: `npx vitest run && npm run build`
Expected: `Tests  184 passed (184)`, `Test Files  43 passed (43)`; build succeeds.

Run: `npx vitest run 2>&1 | grep -E "not wrapped in act|Not implemented"`
Expected: exactly two lines, both `Warning: An update to RegisterPage inside a test was not wrapped in act(...)` (pre-existing, Plan 3).

- [ ] **Step 8: Verify the pages (controller)**

Open `http://localhost:5173/contact` and, at 390, 768 and 1440 px, run:

```js
const card = document.querySelector('main form').closest('[class*="_card"]')
JSON.stringify({ cardBg: getComputedStyle(card).backgroundColor, cols: getComputedStyle(card.parentElement).gridTemplateColumns.split(' ').length })
```

Expected at 390: `{"cardBg":"rgb(251, 249, 244)","cols":1}`; at 768 and 1440: `"cols":2`.

Open `http://localhost:5173/maintenance` and run:

```js
JSON.stringify({ bg: getComputedStyle(document.querySelector('main')).backgroundColor, font: getComputedStyle(document.querySelector('h1')).fontFamily, header: Boolean(document.querySelector('header')) })
```

Expected: `{"bg":"rgb(244, 241, 234)","font":"Cormorant, Georgia, serif","header":false}`.

Open `http://localhost:5173/no-such-page` and run:

```js
JSON.stringify({ heading: document.querySelector('main h1').textContent, shop: document.querySelector('main a[href="/shop"]').textContent, header: Boolean(document.querySelector('header')), footer: Boolean(document.querySelector('footer')) })
```

Expected: `{"heading":"This page has moved on","shop":"Back to the shop","header":true,"footer":true}`. Clicking the button opens `/shop` without a full page reload. Console shows no errors on all three pages.

- [ ] **Step 9: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/pages/public/ContactPage.tsx frontend/src/pages/public/ContactPage.module.css \
  frontend/src/pages/public/ContactPage.test.tsx frontend/src/pages/public/MaintenancePage.tsx \
  frontend/src/pages/public/MaintenancePage.module.css frontend/src/pages/public/MaintenancePage.test.tsx \
  frontend/src/pages/public/NotFoundPage.tsx frontend/src/pages/public/NotFoundPage.module.css \
  frontend/src/pages/public/NotFoundPage.test.tsx frontend/src/App.tsx frontend/src/App.test.tsx
git commit -F- <<'EOF'
feat: restyle contact and maintenance pages, add the not-found page

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

## Plan 2 done when

- `npx vitest run` → `Tests  184 passed (184)`, `Test Files  43 passed (43)`; `npm run build` succeeds.
- `npx vitest run 2>&1 | grep -E "not wrapped in act|Not implemented"` prints only the two pre-existing `RegisterPage` lines (Plan 3).
- Every "(controller)" step matched its expected values at the stated widths, with a clean console.
- Fifteen task commits on `feat/atelier-redesign`, each ending with the two attribution lines.
- From the repo root, `grep -rn "layout/Navbar\|layout/Footer\|ui/ProductCard\|ui/ImageGallery" frontend/src` prints nothing, and `grep -rln "ui/Chip" frontend/src` lists only `frontend/src/pages/admin/ProductFormPage.tsx` (Plan 4).
- `CLAUDE.md` no longer mentions `Navbar`, `Footer`, `ImageGallery` or the 12px / 8px image radii, and documents the button variants, `ButtonLink`, the test helpers, the wishlist provider, the drawer hooks and the D1 dark-surface accent.
- The spec's Risks section records decision D1.
