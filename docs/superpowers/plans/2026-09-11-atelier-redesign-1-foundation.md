# Atelier Redesign — Plan 1: Foundation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the redesign a green test baseline, apply the Atelier Ivory theme across the whole app, and add the two shared header components every later page uses.

**Architecture:** A brand theme layer sits on top of vcs-ui 0.31.1: `applyBrandTheme()` applies the `gilded` skin with an espresso accent, and `styles/theme.css` overrides vcs-ui's semantic colour/font/radius tokens with the Atelier palette at a specificity that beats the skin rules. `PageHeader` and `SectionHeader` are the first brand components in `components/brand/`.

**Tech Stack:** React 18 + TypeScript (strict), Vite, `@shehandon/vcs-ui` 0.31.1, react-router-dom 6.30, CSS Modules, Vitest 4 + Testing Library + user-event + jsdom.

**Spec:** `docs/superpowers/specs/2026-09-11-atelier-redesign-design.md` (§1 Visual system, §2.1 Theme layer, §2.2 `PageHeader` / `SectionHeader`, §8 Phase 0).

**This is Plan 1 of 5.** Plans 2 (storefront), 3 (auth + account + backend), 4 (admin) and 5 (cleanup + release) are written when their phase starts, against the code this plan produces.

**Deferred to Plan 2:** button typography from spec §1.4 (uppercase `0.6875rem` label, `letter-spacing: 0.24em`, outline and underline variants). vcs-ui's button classes are hashed, so it is applied through the app's own wrapper `frontend/src/components/ui/Button.tsx`, which Plan 2 rewrites alongside the storefront pages that use it. Plan 1 already delivers the espresso fill and ivory label colour through the accent.

## Global Constraints

- Branch: `feat/atelier-redesign`. Never commit to `main`.
- vcs-ui version: `@shehandon/vcs-ui` `0.31.1` exactly (already installed; `package.json` range `^0.31.1`).
- Palette (hex, exact): Ivory `#F4F1EA`, Parchment `#FBF9F4`, Sand `#D9CFBD`, Stone `#6B6258`, Espresso `#1A1714`, Espresso Night `#171411`, Cream `#EDE6D8`, Champagne `#A8864F`, Bronze `#7A5F30`, Gold on Night `#C9AD78`, strong border `#BFB29B`, dark border `#2A2622`.
- Champagne is decorative only (lines, headings ≥ 1.5rem) — never small text. Small gold text uses Bronze.
- Every text colour must meet WCAG AA (≥ 4.5:1).
- Fonts: `--font-display` Cormorant, `--font-sans` Urbanist. Font sizes in `rem` only.
- Square corners: `--radius-base: 0px`.
- Components: functional, named exports, `readonly` props, theme tokens only (no hard-coded colours in component CSS).
- CSS: CSS Modules, BEM-free camelCase class names (existing convention), mobile-first `min-width` media queries, breakpoint `768px` = `md`.
- Tests first for every behaviour; run with `npx vitest run <path>` from `frontend/`.
- Every commit message ends with:
  ```
  Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
  ```
- `CLAUDE.md` must stay in sync with every change (project rule).

## File Structure

| File | Status | Responsibility |
|---|---|---|
| `frontend/src/components/guards/guards.test.tsx` | Modify | Loader assertion matches `PageLoader`'s accessible role |
| `frontend/src/pages/admin/ProductsPage.test.tsx` | Modify | Wrap in vcs-ui `ToastProvider` |
| `frontend/src/pages/public/ShopPage.test.tsx` | Modify | Mock `getProductFilters` |
| `frontend/src/styles/applyBrandTheme.ts` | Create | Applies skin, mode, density, accent + ivory accent foreground |
| `frontend/src/styles/applyBrandTheme.test.ts` | Create | Unit test for the theme application |
| `frontend/src/styles/theme.css` | Create | Atelier token overrides (light + dark scopes) and brand-only tokens |
| `frontend/src/styles/global.css` | Modify | Keep reset/base type/spacing extensions; tokens move to `theme.css` |
| `frontend/src/main.tsx` | Modify | Import `theme.css`, call `applyBrandTheme()`, drop stale workaround |
| `frontend/src/components/brand/PageHeader.tsx` (+ `.module.css`, `.test.tsx`) | Create | Breadcrumb + serif page title |
| `frontend/src/components/brand/SectionHeader.tsx` (+ `.module.css`, `.test.tsx`) | Create | Serif section title + optional link |
| `CLAUDE.md` | Modify | Styling, toast and structure lines updated |

---

### Task 1: Green test baseline and vcs-ui 0.31.1 commit

The four failing tests are stale after the vcs-ui migration: the custom Spinner (`data-testid="spinner"`) was replaced by `PageLoader` (`role="status"`, `aria-label="Loading"`), vcs-ui's `useToast` needs vcs-ui's `ToastProvider`, and `ShopPage` now calls `getProductFilters`. These fixes were validated in a throwaway spike (2/2 passing) before this plan was written.

**Files:**
- Modify: `frontend/src/components/guards/guards.test.tsx:41`
- Modify: `frontend/src/pages/admin/ProductsPage.test.tsx`
- Modify: `frontend/src/pages/public/ShopPage.test.tsx:6-8`
- Modify: `CLAUDE.md:24`, `CLAUDE.md:106`
- Commit also: `frontend/package.json`, `frontend/package-lock.json` (vcs-ui 0.31.1, already on disk)

**Interfaces:**
- Consumes: nothing new.
- Produces: a fully green `npx vitest run` (50 tests) that every later task must keep green.

- [ ] **Step 1: Confirm the current failures**

Run (from `frontend/`): `npx vitest run`
Expected: `Tests  4 failed | 46 passed (50)`, failing in `guards.test.tsx`, `ProductsPage.test.tsx`, `ShopPage.test.tsx` (×2).

- [ ] **Step 2: Fix the loader assertion in `guards.test.tsx`**

Replace line 41:

```tsx
    expect(screen.getByTestId('spinner')).toBeInTheDocument()
```

with:

```tsx
    expect(screen.getByRole('status', { name: /loading/i })).toBeInTheDocument()
```

Also rename the test on line 38 from `'shows spinner while loading'` to `'shows the page loader while loading'`.

- [ ] **Step 3: Wrap `ProductsPage` in vcs-ui's `ToastProvider`**

Replace the whole file `frontend/src/pages/admin/ProductsPage.test.tsx` with:

```tsx
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { ToastProvider } from '@shehandon/vcs-ui'
import { ProductsPage } from './ProductsPage'

vi.mock('../../api/admin', () => ({
  getAdminProducts: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, page_size: 20 }),
  deleteProduct: vi.fn(),
}))

it('shows empty products state', async () => {
  render(
    <ToastProvider>
      <MemoryRouter><ProductsPage /></MemoryRouter>
    </ToastProvider>,
  )
  await waitFor(() => expect(screen.getByText(/no products/i)).toBeInTheDocument())
})
```

- [ ] **Step 4: Mock `getProductFilters` in `ShopPage.test.tsx`**

Replace lines 6–8:

```tsx
vi.mock('../../api/products', () => ({
  getProducts: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, page_size: 20 }),
}))
```

with:

```tsx
vi.mock('../../api/products', () => ({
  getProducts: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, page_size: 20 }),
  getProductFilters: vi.fn().mockResolvedValue({ colors: [], sizes: [] }),
}))
```

- [ ] **Step 5: Run the full suite**

Run: `npx vitest run`
Expected: `Tests  50 passed (50)`, `Test Files  16 passed (16)`.

- [ ] **Step 6: Update the stale `CLAUDE.md` lines**

Line 24 — replace:

```
│       ├── components/  # ui/ (Button, Input, Spinner, ImageUploader, etc.) + layout/ + guards/
```

with:

```
│       ├── components/  # ui/ (Button, Input, PageLoader, ImageUploader, etc.) + layout/ + guards/
```

Line 106 — replace:

```
- Toast notifications via `ToastContext` / `useToast` hook. Confirm dialogs via `ConfirmContext` / `useConfirm` hook. Both are mounted in `App.tsx`.
```

with:

```
- Toast notifications via vcs-ui `ToastProvider` / `useToast` (import from `@shehandon/vcs-ui`). Confirm dialogs via `ConfirmContext` / `useConfirm` hook. Both providers are mounted in `App.tsx`; a component test that renders a page using `useToast` must wrap it in `ToastProvider`.
```

- [ ] **Step 7: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/package.json frontend/package-lock.json \
  frontend/src/components/guards/guards.test.tsx \
  frontend/src/pages/admin/ProductsPage.test.tsx \
  frontend/src/pages/public/ShopPage.test.tsx CLAUDE.md
git commit -F- <<'EOF'
test: fix stale tests after vcs-ui migration; upgrade vcs-ui to 0.31.1

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 2: Brand theme layer

vcs-ui's skin rules only set base HSL values (`[data-skin=gilded]{--surface-h…}`); the semantic tokens pages use are derived in `:root,[data-mode=light]{--bg…}` and `[data-mode=dark]{--bg…}` (specificity 0,1,0). `theme.css` sets the semantic tokens under `:root[data-skin='gilded']` (0,2,0) and `:root[data-skin='gilded'] [data-mode='dark']` (0,3,0) so they win. `applySkin` with a hex accent writes inline `--accent-h/s/l`, `--accent-hover`, `--accent-active` and `--accent-fg` on `<html>`; for `#1A1714` it computes h=30, s=13%, l=9% and `--accent-fg: #ffffff`. The spec asks for ivory button text, so `applyBrandTheme` overwrites `--accent-fg` with Ivory after `applySkin` (inline, so it wins; Ivory on Espresso is 15.82:1).

**Files:**
- Create: `frontend/src/styles/applyBrandTheme.ts`
- Create: `frontend/src/styles/applyBrandTheme.test.ts`
- Create: `frontend/src/styles/theme.css`
- Modify: `frontend/src/styles/global.css:1-20`
- Modify: `frontend/src/main.tsx` (whole file)
- Modify: `CLAUDE.md:28`, `CLAUDE.md:103`, `CLAUDE.md:107`

**Interfaces:**
- Consumes: `applySkin(options: SkinOptions, target?: HTMLElement): void` from `@shehandon/vcs-ui`.
- Produces:
  - `export const BRAND_ACCENT = '#1A1714'`
  - `export const BRAND_ACCENT_FG = '#F4F1EA'`
  - `export function applyBrandTheme(target?: HTMLElement): void`
  - CSS custom properties available everywhere: `--brand-ivory`, `--brand-parchment`, `--brand-sand`, `--brand-stone`, `--brand-espresso`, `--brand-night`, `--brand-cream`, `--brand-champagne`, `--brand-bronze`, `--brand-gold-on-night`; overridden vcs-ui tokens `--bg`, `--bg-subtle`, `--surface`, `--border`, `--border-strong`, `--text`, `--text-muted`, `--text-subtle`, `--font-display`, `--font-sans`, `--radius-base`.

- [ ] **Step 1: Write the failing test**

Create `frontend/src/styles/applyBrandTheme.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { applyBrandTheme, BRAND_ACCENT_FG } from './applyBrandTheme'

describe('applyBrandTheme', () => {
  it('applies the gilded skin in light mode with comfy density', () => {
    const el = document.createElement('div')
    applyBrandTheme(el)
    expect(el.getAttribute('data-skin')).toBe('gilded')
    expect(el.getAttribute('data-mode')).toBe('light')
    expect(el.getAttribute('data-density')).toBe('comfy')
  })

  it('sets the espresso accent (hsl 30 13% 9%)', () => {
    const el = document.createElement('div')
    applyBrandTheme(el)
    expect(el.style.getPropertyValue('--accent-h')).toBe('30')
    expect(el.style.getPropertyValue('--accent-s')).toBe('13%')
    expect(el.style.getPropertyValue('--accent-l')).toBe('9%')
  })

  it('uses ivory, not white, as the accent foreground', () => {
    const el = document.createElement('div')
    applyBrandTheme(el)
    expect(el.style.getPropertyValue('--accent-fg')).toBe(BRAND_ACCENT_FG)
  })

  it('defaults to the document root', () => {
    applyBrandTheme()
    expect(document.documentElement.getAttribute('data-skin')).toBe('gilded')
  })
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run src/styles/applyBrandTheme.test.ts`
Expected: FAIL — `Failed to resolve import "./applyBrandTheme"`.

- [ ] **Step 3: Implement `applyBrandTheme`**

Create `frontend/src/styles/applyBrandTheme.ts`:

```ts
import { applySkin } from '@shehandon/vcs-ui'

/** Espresso. vcs-ui derives primary buttons, focus rings and hover shades from it. */
export const BRAND_ACCENT = '#1A1714'

/** Ivory. vcs-ui would pick #ffffff for an accent this dark; the brand uses ivory. */
export const BRAND_ACCENT_FG = '#F4F1EA'

/**
 * Applies The Alienz "Atelier Ivory" base skin. Colour, font and radius
 * tokens live in theme.css; this sets the skin attributes and the accent.
 */
export function applyBrandTheme(target: HTMLElement = document.documentElement): void {
  applySkin({ skin: 'gilded', mode: 'light', density: 'comfy', accent: BRAND_ACCENT }, target)
  // applySkin writes --accent-fg inline, so this must run after it to win.
  target.style.setProperty('--accent-fg', BRAND_ACCENT_FG)
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/styles/applyBrandTheme.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Create `theme.css`**

Create `frontend/src/styles/theme.css`:

```css
/* Atelier Ivory — The Alienz brand tokens, layered on vcs-ui's "gilded" skin.

   vcs-ui derives its semantic tokens in `:root,[data-mode=light]` and
   `[data-mode=dark]` (specificity 0,1,0). The selectors below out-rank both,
   so these values win on the page root and on every dark-mode surface
   (footer, auth brand panel, admin sidebar).

   Fonts are loaded via <link> in index.html. */

:root[data-skin='gilded'] {
  --brand-ivory: #f4f1ea;
  --brand-parchment: #fbf9f4;
  --brand-sand: #d9cfbd;
  --brand-stone: #6b6258;
  --brand-espresso: #1a1714;
  --brand-night: #171411;
  --brand-cream: #ede6d8;
  /* Decorative lines and headings >= 1.5rem only (3.01:1 on ivory). */
  --brand-champagne: #a8864f;
  /* Prices, small labels, text links (5.31:1 on ivory). */
  --brand-bronze: #7a5f30;
  /* Small labels on dark surfaces (8.50:1 on night). */
  --brand-gold-on-night: #c9ad78;

  --font-display: 'Cormorant', Georgia, serif;
  --font-sans: 'Urbanist', system-ui, sans-serif;

  /* Square corners everywhere. vcs-ui's data-radius="sharp" preset only
     scales --radius-base, which still leaves a visible 1-2px corner. */
  --radius-base: 0px;

  --bg: var(--brand-ivory);
  --bg-subtle: var(--brand-parchment);
  --surface: var(--brand-parchment);
  --border: var(--brand-sand);
  --border-strong: #bfb29b;
  --text: var(--brand-espresso);
  --text-muted: var(--brand-stone);
  --text-subtle: var(--brand-stone);
}

:root[data-skin='gilded'] [data-mode='dark'] {
  --bg: var(--brand-night);
  --border: #2a2622;
  --text: var(--brand-cream);
  --text-muted: var(--brand-gold-on-night);
}
```

- [ ] **Step 6: Move tokens out of `global.css`**

Replace lines 1–20 of `frontend/src/styles/global.css` (the top comment and the whole `:root { … }` block) with:

```css
/* Brand colour, font and radius tokens live in theme.css. */
:root {
  /* vcs-ui's spacing scale stops at --sp-12 (3rem); these extend it in the
     same convention for the couple of larger gaps the layout still needs. */
  --sp-16: 4rem;
  --sp-24: 6rem;
}
```

Leave the rest of `global.css` (reset, `body`, headings, `a`, `img`, reduced-motion rule) unchanged.

- [ ] **Step 7: Wire it up in `main.tsx`**

Replace the whole of `frontend/src/main.tsx` with:

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import '@shehandon/vcs-ui/style.css'
import './styles/theme.css'
import './styles/global.css'
import App from './App'
import { applyBrandTheme } from './styles/applyBrandTheme'

applyBrandTheme()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
```

- [ ] **Step 8: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  54 passed (54)`; build ends with `✓ built in …` and no TypeScript errors.

- [ ] **Step 9: Verify the computed theme in the browser**

With the dev servers running (`uvicorn api.index:app --reload` from the repo root, `npm run dev` from `frontend/`), open `http://localhost:5173/` in Chrome, scroll to the footer, and run in the page console (or via the browser automation JavaScript tool):

```js
const cs = (el) => getComputedStyle(el)
const root = document.documentElement
JSON.stringify({
  bodyBg: cs(document.body).backgroundColor,
  bodyText: cs(document.body).color,
  footerBg: cs(document.querySelector('footer')).backgroundColor,
  footerText: cs(document.querySelector('footer')).color,
  fontDisplay: cs(root).getPropertyValue('--font-display').trim(),
  radius: cs(root).getPropertyValue('--radius-base').trim(),
  accentFg: root.style.getPropertyValue('--accent-fg'),
})
```

Expected:

```json
{"bodyBg":"rgb(244, 241, 234)","bodyText":"rgb(26, 23, 20)","footerBg":"rgb(23, 20, 17)","footerText":"rgb(237, 230, 216)","fontDisplay":"'Cormorant', Georgia, serif","radius":"0px","accentFg":"#F4F1EA"}
```

Also check visually: home, shop, a product page and `/auth/login` render in ivory/espresso with square corners, and the console shows no errors. If any value differs, stop and report it — do not adjust the expected values.

- [ ] **Step 10: Update `CLAUDE.md`**

Line 28 — replace:

```
│       ├── styles/      # global.css, variables.css (CSS custom properties)
```

with:

```
│       ├── styles/      # theme.css (Atelier brand tokens), global.css (reset + base type), applyBrandTheme.ts
```

Line 103 — replace:

```
- CSS is CSS Modules (`.module.css`) per component. Design tokens live in `variables.css` (`--font-heading`, `--font-body`, `--text-primary`, `--gold`, `--border`, `--space-*`, etc.)
```

with:

```
- CSS is CSS Modules (`.module.css`) per component. Colour, font and radius tokens live in `styles/theme.css`: vcs-ui semantic tokens (`--bg`, `--surface`, `--border`, `--text`, `--text-muted`, …) plus brand-only tokens (`--brand-champagne`, `--brand-bronze`, `--brand-night`, `--brand-cream`, …). Never hard-code colours in components. Champagne is decorative only; small gold text uses `--brand-bronze`. `applyBrandTheme()` (called in `main.tsx`) applies the vcs-ui `gilded` skin, comfy density and the espresso accent.
```

Line 107 — replace:

```
- Body font is **Urbanist** (`--font-body`); heading font is set via `--font-heading`. Loaded via Google Fonts in `index.html`.
```

with:

```
- Body font is **Urbanist** (`--font-sans`); headings use **Cormorant** (`--font-display`). Both are loaded via Google Fonts in `index.html` and set in `styles/theme.css`.
```

- [ ] **Step 11: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/styles/applyBrandTheme.ts frontend/src/styles/applyBrandTheme.test.ts \
  frontend/src/styles/theme.css frontend/src/styles/global.css frontend/src/main.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: add Atelier Ivory brand theme layer

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 3: `PageHeader` brand component

vcs-ui `Breadcrumb` renders the last item as the current page (`<span aria-current="page">`), `href` items as plain `<a href>` — it ignores an item's `onClick` when `href` is set (verified in a spike) — and `onClick`-only items as `<button>`. A plain anchor would reload the SPA, so `PageHeader` keeps real `href`s (open-in-new-tab keeps working) and intercepts plain left-clicks on in-app links with one delegated `onClick` on the Breadcrumb's `<nav>` (the component spreads HTML attributes onto it), calling `navigate()`. The last crumb is always the current page. The delegation approach was validated in a second spike before this plan was finalised.

**Files:**
- Create: `frontend/src/components/brand/PageHeader.tsx`
- Create: `frontend/src/components/brand/PageHeader.module.css`
- Test: `frontend/src/components/brand/PageHeader.test.tsx`
- Modify: `CLAUDE.md:24`

**Interfaces:**
- Consumes: `Breadcrumb` and `type BreadcrumbItem` from `@shehandon/vcs-ui`; `useNavigate` from `react-router-dom`; tokens from Task 2.
- Produces:
  - `export interface PageHeaderCrumb { readonly label: string; readonly to?: string }`
  - `export function PageHeader(props: { readonly title: string; readonly crumbs?: readonly PageHeaderCrumb[]; readonly description?: string }): JSX.Element`

- [ ] **Step 1: Write the failing test**

Create `frontend/src/components/brand/PageHeader.test.tsx`:

```tsx
import type { ReactElement } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, it, expect } from 'vitest'
import { PageHeader } from './PageHeader'

function renderOnWomenPage(ui: ReactElement) {
  return render(
    <MemoryRouter initialEntries={['/shop/women']}>
      <Routes>
        <Route path="/shop/women" element={ui} />
        <Route path="/shop" element={<p>shop page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('PageHeader', () => {
  it('renders the title as the level-1 heading', () => {
    renderOnWomenPage(<PageHeader title="Women" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Women' })).toBeInTheDocument()
  })

  it('renders the description when given', () => {
    renderOnWomenPage(<PageHeader title="Women" description="Pieces cut like couture." />)
    expect(screen.getByText('Pieces cut like couture.')).toBeInTheDocument()
  })

  it('navigates in-app when a breadcrumb link is clicked', async () => {
    renderOnWomenPage(
      <PageHeader title="Women" crumbs={[{ label: 'Shop', to: '/shop' }, { label: 'Women' }]} />,
    )
    await userEvent.click(screen.getByRole('link', { name: 'Shop' }))
    expect(screen.getByText('shop page')).toBeInTheDocument()
  })

  it('keeps a real href on breadcrumb links', () => {
    renderOnWomenPage(
      <PageHeader title="Women" crumbs={[{ label: 'Shop', to: '/shop' }, { label: 'Women' }]} />,
    )
    expect(screen.getByRole('link', { name: 'Shop' })).toHaveAttribute('href', '/shop')
  })

  it('renders no links without crumbs', () => {
    renderOnWomenPage(<PageHeader title="Women" />)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run src/components/brand/PageHeader.test.tsx`
Expected: FAIL — `Failed to resolve import "./PageHeader"`.

- [ ] **Step 3: Implement `PageHeader`**

Create `frontend/src/components/brand/PageHeader.tsx`:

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

/** Serif page title with an optional breadcrumb trail, for content pages. */
export function PageHeader({ title, crumbs, description }: Props) {
  const navigate = useNavigate()
  const items: BreadcrumbItem[] = (crumbs ?? []).map(({ label, to }) => (to ? { label, href: to } : { label }))

  // Breadcrumb renders href items as plain anchors and ignores their onClick,
  // so plain left-clicks on in-app links are intercepted here to keep
  // navigation inside the SPA. Modified clicks (new tab etc.) keep the default.
  const handleClick = (e: MouseEvent<HTMLElement>) => {
    if (!(e.target instanceof Element) || !isPlainLeftClick(e)) return
    const href = e.target.closest('a')?.getAttribute('href')
    if (!href?.startsWith('/')) return
    e.preventDefault()
    navigate(href)
  }

  return (
    <header className={styles.header}>
      {items.length > 0 && <Breadcrumb items={items} tone="neutral" onClick={handleClick} />}
      <h1 className={styles.title}>{title}</h1>
      {description && <p className={styles.description}>{description}</p>}
    </header>
  )
}
```

Create `frontend/src/components/brand/PageHeader.module.css`:

```css
.header {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  padding-block: var(--sp-8) var(--sp-6);
}

.title {
  font-family: var(--font-display);
  font-weight: 500;
  font-size: 2rem;
  line-height: 1.1;
  color: var(--text);
}

.description {
  max-width: 40rem;
  font-size: 1rem;
  line-height: 1.65;
  color: var(--text-muted);
}

@media (min-width: 768px) {
  .title {
    font-size: 2.5rem;
  }
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/components/brand/PageHeader.test.tsx`
Expected: PASS (5 tests).

- [ ] **Step 5: Update `CLAUDE.md` line 24**

Replace:

```
│       ├── components/  # ui/ (Button, Input, PageLoader, ImageUploader, etc.) + layout/ + guards/
```

with:

```
│       ├── components/  # brand/ (Atelier brand components) + ui/ (Button, Input, PageLoader, ImageUploader, etc.) + layout/ + guards/
```

- [ ] **Step 6: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/components/brand/PageHeader.tsx frontend/src/components/brand/PageHeader.module.css \
  frontend/src/components/brand/PageHeader.test.tsx CLAUDE.md
git commit -F- <<'EOF'
feat: add PageHeader brand component

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

### Task 4: `SectionHeader` brand component

**Files:**
- Create: `frontend/src/components/brand/SectionHeader.tsx`
- Create: `frontend/src/components/brand/SectionHeader.module.css`
- Test: `frontend/src/components/brand/SectionHeader.test.tsx`

**Interfaces:**
- Consumes: `Link` from `react-router-dom`; tokens from Task 2 (`--brand-bronze`, `--brand-champagne`).
- Produces:
  - `export interface SectionHeaderAction { readonly label: string; readonly to: string }`
  - `export function SectionHeader(props: { readonly title: string; readonly action?: SectionHeaderAction }): JSX.Element`

- [ ] **Step 1: Write the failing test**

Create `frontend/src/components/brand/SectionHeader.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect } from 'vitest'
import { SectionHeader } from './SectionHeader'

describe('SectionHeader', () => {
  it('renders the title as a level-2 heading', () => {
    render(<MemoryRouter><SectionHeader title="Featured" /></MemoryRouter>)
    expect(screen.getByRole('heading', { level: 2, name: 'Featured' })).toBeInTheDocument()
  })

  it('renders the action as an in-app link', () => {
    render(
      <MemoryRouter>
        <SectionHeader title="Featured" action={{ label: 'View all', to: '/shop' }} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'View all' })).toHaveAttribute('href', '/shop')
  })

  it('renders no link without an action', () => {
    render(<MemoryRouter><SectionHeader title="Featured" /></MemoryRouter>)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run src/components/brand/SectionHeader.test.tsx`
Expected: FAIL — `Failed to resolve import "./SectionHeader"`.

- [ ] **Step 3: Implement `SectionHeader`**

Create `frontend/src/components/brand/SectionHeader.tsx`:

```tsx
import { Link } from 'react-router-dom'
import styles from './SectionHeader.module.css'

export interface SectionHeaderAction {
  readonly label: string
  readonly to: string
}

interface Props {
  readonly title: string
  /** Optional trailing link, e.g. "View all" → /shop. */
  readonly action?: SectionHeaderAction
}

/** Serif section title with an optional trailing link. */
export function SectionHeader({ title, action }: Props) {
  return (
    <div className={styles.row}>
      <h2 className={styles.title}>{title}</h2>
      {action && (
        <Link to={action.to} className={styles.action}>
          {action.label}
        </Link>
      )}
    </div>
  )
}
```

Create `frontend/src/components/brand/SectionHeader.module.css`:

```css
.row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--sp-4);
  margin-bottom: var(--sp-6);
}

.title {
  font-family: var(--font-display);
  font-weight: 500;
  font-size: 1.5rem;
  line-height: 1.15;
  color: var(--text);
}

/* Small gold text uses bronze (5.31:1); the champagne underline is decorative. */
.action {
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--brand-bronze);
  text-decoration: none;
  padding-bottom: 0.125rem;
  border-bottom: 1px solid var(--brand-champagne);
  transition: color var(--dur) var(--ease);
}

.action:hover {
  color: var(--text);
}

@media (min-width: 768px) {
  .title {
    font-size: 2rem;
  }
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/components/brand/SectionHeader.test.tsx`
Expected: PASS (3 tests).

- [ ] **Step 5: Run the full suite and the build**

Run: `npx vitest run && npm run build`
Expected: `Tests  62 passed (62)`; build succeeds with no TypeScript errors.

- [ ] **Step 6: Commit**

```bash
cd /Users/don/Desktop/Software/alienz
git add frontend/src/components/brand/SectionHeader.tsx frontend/src/components/brand/SectionHeader.module.css \
  frontend/src/components/brand/SectionHeader.test.tsx
git commit -F- <<'EOF'
feat: add SectionHeader brand component

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01D7RSf3zonJcVvDR7gjKWaQ
EOF
```

---

## Plan 1 done when

- `npx vitest run` → 62 passed, 0 failed.
- `npm run build` succeeds.
- The computed-style check in Task 2 Step 9 matches exactly.
- Four commits on `feat/atelier-redesign` after `e854bad`, and `CLAUDE.md` has no references to `variables.css`, `--font-heading`, `--font-body`, the custom Spinner or `ToastContext`.
