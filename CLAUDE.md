# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository Structure

Monorepo with a FastAPI backend (root) and a React/Vite frontend (`frontend/`).

```
/
├── api/              # FastAPI application package
│   ├── index.py      # App factory, middleware, router registration
│   ├── config.py     # Pydantic settings (reads .env)
│   ├── db.py         # psycopg2 RealDictCursor connection dependency
│   ├── auth.py       # JWT creation/decoding, password hashing
│   ├── dependencies.py  # FastAPI deps: get_current_user, require_admin, require_owner
│   ├── middleware.py  # MaintenanceModeMiddleware
│   ├── uploads.py    # store_image / delete_stored_image, shared by collaborators and covers
│   └── routers/      # One file per domain (auth, products, images, categories, account, enquiries, etc.)
├── migrations/       # Raw SQL files, run manually with psql
├── tests/            # pytest tests
├── frontend/         # React + Vite + TypeScript
│   └── src/
│       ├── api/      # Axios client + Zod-validated fetch functions per domain
│       ├── components/  # brand/ (Atelier brand components) + ui/ (Button, Input, PageLoader, ImageUploader, etc.) + layout/ + guards/
│       ├── contexts/    # AuthContext (access token state, refresh logic), ConfirmContext, WishlistContext (saved product ids)
│       ├── hooks/       # useAuth, useDragSort, useNavbarCategories, useDrawerFocus, useMediaQuery, useFeaturedImage, useCoverSlides, usePageViews, useScrollToTop
│       ├── pages/       # admin/, auth/, public/, account/
│       ├── styles/      # theme.css (Atelier brand tokens), global.css (reset + base type), applyBrandTheme.ts
│       ├── types/       # index.ts — shared TypeScript interfaces
│       └── utils/       # compressImage.ts, isPlainLeftClick.ts, returnPath.ts, swipeDirection.ts
└── vercel.json       # All requests rewrite to /api/index (Vercel serverless)
```

## Commands

### Backend
```bash
# Install dependencies
pip3 install -r requirements.txt

# Run dev server (from repo root)
uvicorn api.index:app --reload

# Run tests
pytest

# Run a single test file
pytest tests/test_auth.py

# Run tests without DB
pytest -m no_db
```

### Frontend
```bash
cd frontend

npm run dev          # Vite dev server (localhost:5173)
npm run build        # tsc + vite build
npm run test         # vitest watch mode
npm run test:run     # vitest single run
npm run test:coverage
```

### Database migrations
Migrations are plain SQL files, run manually in order:
```bash
psql $DATABASE_URL -f migrations/001_initial.sql
psql $DATABASE_URL -f migrations/002_ref_colors_sizes.sql
psql $DATABASE_URL -f migrations/003_ref_colors_hex.sql
psql $DATABASE_URL -f migrations/004_products_is_featured.sql
psql $DATABASE_URL -f migrations/005_products_category_ids.sql
# ...then the remaining files in order, up to:
psql $DATABASE_URL -f migrations/014_page_views.sql
```

### First-time setup (owner account)
```bash
curl -X POST http://localhost:8000/setup \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"...","first_name":"...","last_name":"..."}'
```

## Architecture

### Auth flow
- Login → backend sets HttpOnly `refresh_token` cookie + returns `access_token` in JSON body
- Frontend stores access token in React state (via `AuthContext`) and an `accessTokenRef` for the Axios interceptor
- Every request sends `Authorization: Bearer <access_token>`
- On 401, the Axios response interceptor calls `/auth/refresh` (sends the cookie automatically due to `withCredentials: true`), gets a new access token, and retries the original request once
- The interceptor skips the retry logic if the failing request IS `/auth/refresh` (prevents infinite loop)
- `secure` on the refresh cookie is `false` in development, `true` in production — controlled by `settings.environment`
- After signing in, `LoginPage` goes to `returnPathFrom(location.state)` (`utils/returnPath.ts`). That is the `state.from` location which `RequireAuth` and `WishlistButton` pass to `/auth/login`, when it is a same-site path outside `/auth`; otherwise `/account`. There is no "Remember me" option: the refresh cookie always has the same lifetime.

### Backend patterns
- All DB access uses `psycopg2` with `RealDictCursor`; the `get_db` dependency yields a connection that auto-commits on success and rolls back on exception
- Every product endpoint that returns data must explicitly convert psycopg2 types to JSON-safe Python primitives (`str()` for UUIDs, `float()` for Decimal price, `.isoformat()` for datetimes). Use `_normalise_product_row()` in `products.py` for list endpoints, and do it manually for detail endpoints. Product-card queries (`GET /products`, `GET /account/wishlist`) select `PRODUCT_CARD_COLUMNS` with `PRODUCT_CARD_JOINS` (both in `products.py`), so each item's `images` is the primary image, then the first non-primary image by `sort_order` (the card's hover image). The admin list selects no secondary image. `GET /products/{slug}` adds `category` (`{id, name, slug, sort_order, show_in_navbar}`, from the primary `category_id`, via `_category_from_row()`) and omits the key when the product has none, because the frontend `ProductSchema.category` is optional.
- Role hierarchy: `client < admin < owner`. Guards: `require_admin` (admin or owner), `require_owner` (owner only)
- Image upload goes to Supabase Storage via `api/storage.py`; images are processed (resize + WebP conversion) via `api/image_processor.py` before upload
- Site-wide settings (max products, image limits, maintenance mode, etc.) live in `site_config` DB table; read at request time via `get_config(key, conn)`
- `account.py` covers: `GET/PUT /account/profile`, `POST /account/change-password`, `GET/PUT /account/address`, `GET /account/enquiries`. All profile/user endpoints must return `is_active` — omitting it causes the frontend Zod `UserSchema` to reject the response. `GET/PUT /account/address` return the address without `user_id`, so `AddressSchema` must not require one. `GET /account/enquiries` also returns each enquiry's `quantity` and `rejection_reason`, and its product's `product_name`, `product_slug` and `product_thumbnail_url` (the primary image's thumbnail); all three are `null` for a general enquiry or a deleted product. `_account_enquiry()` shapes each row.
- `wishlist.py`: `POST` / `DELETE /account/wishlist/{product_id}`. `GET /account/wishlist` returns, per item, the original flat fields (`id`, `product_id`, `name`, `slug`, `price`, `primary_thumbnail`) plus `user_id`, `created_at` and `product` (the `GET /products` item shape). `_wishlist_item()` builds each item. The frontend `WishlistItemSchema` reads `id`, `user_id`, `product_id`, `created_at` and `product`; `addToWishlist` posts to `/account/wishlist/{id}` with no body.
- `covers.py` holds the home page carousel images: public `GET /covers` (by `display_order`), and admin `POST /covers`, `PUT` / `DELETE /covers/{id}`, `PATCH /covers/reorder`, `POST /admin/covers/upload-image`. `headline` and `link_path` are optional; `link_path` must be a path on this site (`/shop`, never `//host`). Covers are stored up to 2400px wide, not at `image_output_max_width`. Deleting a cover or replacing its image also deletes the stored file, but only inside the `covers/` folder.
- `traffic.py` is a cookieless visitor counter: public `POST /page-views` (always 204; bots and anything but `/`, `/shop`, `/shop/<slug>` and `/contact` are ignored) and admin `GET /admin/traffic?days=7|30`. A visitor is a hash of IP and user agent with a random salt that is deleted after its day, so the same person counts once per day and cannot be followed across days. Never store the IP. Views are kept 90 days. A new public route must be added to `_COUNTED_PATH` to be counted.

### Frontend patterns
- `/privacy` (`PrivacyPage`, linked in the footer) states what the site collects, who processes it and for how long. When that changes in the code (a new form field, cookie, outside service or retention period), update the text and its `LAST_UPDATED` date.
- `PublicLayout` calls `hooks/usePageViews`, which records each path once per navigation and skips staff. `pages/admin/TrafficSection` shows the report on the dashboard. Tests that render `PublicLayout` mock `api/traffic`.
- `hooks/useScrollToTop` (mounted once in `App.tsx`) opens every new page at the top. Back and Forward keep the browser's position, and `HomePage` does its own scrolling when only its page or filters change.
- The home page (`/`, `HomePage`) is catalog-first: `components/brand/CoverCarousel`, then `components/brand/ProductCatalog` (heading, count, filters, grid and pagination, driven by the URL's parameters; `ShopPage` renders the same component without a cover), then the brand statement and collaborators. All of it shows on every page and filter: changing them scrolls to the start of the catalog, and returning to `/` scrolls to the cover.
- `SiteHeader` shows "All" (the home page, i.e. the whole collection) and the categories switched on for navigation (Admin > Categories) on the left. There is no "Shop" link. The search icon opens `SearchDialog`, which goes to `/shop?search=<words>`. `search` lives in `ShopFilters`, so paging and the filter drawer keep it, but it is not counted as a filter. `GET /products` lists featured (starred) products first, then the newest. `GET /products?search=` needs every word to be in the name, description or a colour, or to be the whole category name.
- `CoverCarousel` slides come from `hooks/useCoverSlides`: the covers set in Admin > Covers (`pages/admin/CoversPage`), or, when there are none or the request fails, up to five featured products with an image. It advances every 6 s, waits while hovered or focused, and never advances by itself under `prefers-reduced-motion`; a single slide has no controls. Tests of anything that renders `HomePage` mock `api/covers`.
- All API calls go through `frontend/src/api/client.ts` → `getApiClient()` returns the singleton Axios instance
- Every API module (`products.ts`, `auth.ts`, etc.) parses responses with Zod schemas from `api/schemas/`. Schemas use `.default()` and `.passthrough()` to tolerate partial responses from list endpoints
- CSS is CSS Modules (`.module.css`) per component. Colour, font and radius tokens live in `styles/theme.css`: vcs-ui semantic tokens (`--bg`, `--surface`, `--border`, `--text`, `--text-muted`, …) plus brand-only tokens (`--brand-champagne`, `--brand-bronze`, `--brand-night`, `--brand-cream`, …, and `--brand-taupe` for UI boundaries only — ≥3:1 on ivory/parchment, never text). Never hard-code colours in components. Champagne is decorative only; small gold text uses `--brand-bronze`. Screen-reader-only text uses the global `.visually-hidden` utility from `styles/global.css`. `applyBrandTheme()` (called in `main.tsx`) applies the vcs-ui `gilded` skin, comfy density and the espresso accent. `theme.css` resets the gilded skin's gold `--accent-gradient` / `--glow` / `--bg-image`, and on dark surfaces (`data-mode="dark"`) sets a champagne accent with espresso text, so primary buttons there are champagne. `index.html` sets the same `data-skin` / `data-mode` / `data-density` attributes statically so the first paint is already themed; change accents only through `applyBrandTheme()`, because calling `applySkin({ accent })` again resets `--accent-fg` to white.
- Admin pages are gated by `RequireAdmin` route guard; owner-only routes additionally wrapped in `RequireOwner`
- Drag-and-drop reordering uses `useDragSort` hook (HTML5 DnD, no library); calls a `PATCH .../reorder` endpoint on drop
- Buttons: use the wrapper `components/ui/Button` (never vcs-ui `Button` directly). Variants: `primary` (solid accent — espresso on light surfaces), `secondary` (1px outline), `tertiary` (text link with a champagne underline), `danger`; all are pills with the sentence-case `0.875rem` label from `Button.module.css`. For an in-app link that looks like a button use `components/brand/ButtonLink` (real `href`, SPA navigation on plain clicks).
- Component tests that render something which fetches must let mocked requests settle inside `act()`: `await screen.findBy…` on the final state, or `await settle()` from `src/test-utils.ts`. Build typed test values with `makeProduct`, `makeImage` and `makeProducts` from `src/test-fixtures.ts`.
- Wishlist hearts: `WishlistProvider` (mounted in `App.tsx`, inside `AuthProvider`) loads the signed-in user's saved product ids once per signed-in user (the effect is keyed on the user's id, so a profile save does not reload them); `components/brand/WishlistButton` toggles them (a click while that product's request is in flight is ignored) and sends guests to `/auth/login`. The account `WishlistPage` shows the saved products in a `ProductGrid` (`showWishlist={false}`); its `renderAction` prop puts a tertiary Remove button under each card. The page removes items through the context's `remove`, never `removeFromWishlist` directly, so the hearts stay in sync. Tests of anything that renders a `WishlistButton` (and of `WishlistPage`) mock `contexts/WishlistContext` and `hooks/useAuth` and wrap in `ToastProvider` + `MemoryRouter`.
- `AuthContext` exposes `updateUser(user)` alongside `login` / `register` / `logout`. A page that changes the signed-in customer's own details (the account `ProfilePage`) passes the API's response to it, so the account greeting and forms show the new values at once. Account pages report saves with a `useToast` toast and failures with an inline `role="alert"` message. `updateUser` only applies to the user who is still signed in (same id); a late response after logout or an account switch is ignored.
- Drawers: vcs-ui `Drawer` closes on Esc, its Close button and a backdrop click. It tries to focus its panel on open but misses (the panel mounts a commit later), and on close it refocuses the trigger, which a backdrop click's mousedown then undoes. So pass `useDrawerFocus(open)`'s ref to it, or to vcs-ui `MobileMenu`, which forwards it to its `Drawer` (focus into the panel one frame after open, back to the trigger one frame after close) and `fullScreen={useIsBelowMd()}` (full screen below 768px). `EnquiryDrawer` asks for a phone whenever the sender has none on file — every guest, and a signed-in customer whose profile phone is empty — and sends `user.phone || phone`.
- Toast notifications via vcs-ui `ToastProvider` / `useToast` (import from `@shehandon/vcs-ui`). Confirm dialogs via `ConfirmContext` / `useConfirm` hook. Both providers are mounted in `App.tsx`; a component test that renders a page using `useToast` must wrap it in `ToastProvider`.
- Auth pages share `pages/auth/AuthLayout`. On the left is a `data-mode="dark"` Espresso Night brand panel: the first featured product's primary image (from `hooks/useFeaturedImage`) under an 85% night overlay, the inverted logo linking home, the headline and a per-page `brandSubtitle`. On the right is the ivory form panel (max-width 24rem, "Back to store" link). Below md the brand panel is a slim bar with only the logo. Status screens use `pages/auth/AuthMessage` (a centred h1, description and actions). `ConfirmEmailPage`: `?token=` confirms (loading, success, expired → resend form, invalid). `?resend=1&email=` (Register's "Resend confirmation" link) shows the resend form pre-filled and never calls `confirmEmail`. Forgot password is a contact-the-store message, because the backend has no reset flow. Tests of auth pages mock `hooks/useFeaturedImage`.
- Account pages sit in `pages/account/AccountLayout`, a layout route inside `RequireAuth` in `App.tsx`. It renders `PageHeader` "My Account", then a `<nav aria-label="Account">` of four `NavLink` line tabs, then the page. The tabs are Overview `/account` (with `end`), Enquiries `/account/orders`, Wishlist `/account/wishlist` and Profile `/account/profile`, with `aria-current="page"` on the active one. They are links, not vcs-ui `Tabs`, which are in-page panel buttons without an href. Account pages render no `Container` or `h1` of their own, only one `h2`: Overview's greeting, and a `.visually-hidden` `h2` on the others. Unknown `/account/*` paths render `NotFoundPage` inside `RequireAuth` but outside `AccountLayout`, so guests sign in first.
- Enquiries (`OrdersPage`, route `/account/orders`) shows one vcs-ui `Card` per enquiry:
  - the product thumbnail, and the name linking to `/shop/<slug>` (or "General enquiry");
  - the date, size, colour and quantity;
  - the message, clamped to two lines;
  - a subtle status `Badge`.
  The status labels and colours, and the `5 Mar 2026` date format, live in `pages/account/enquiryDisplay.ts`. Tests of en-GB dates avoid September, because Node's ICU writes `Sept`.
- Soft look: **Quicksand** for everything (`--font-sans`, `--font-display`, and `--font-mono`, which vcs-ui uses for labels), loaded in `index.html` and set in `styles/theme.css`. Text is sentence case: no `text-transform: uppercase` and no `letter-spacing`; `global.css` undoes vcs-ui's capitals. Corners come from `--radius-base` (20px → `--r-sm` 10, `--r-md` 20, `--r-lg` 30, `--r-xl` 40); buttons, chips and swatches are pills (`--r-full`). Never put a radius with clipping on an element whose text touches its corner (it cut the € off card prices).
- `ProductGrid` shows 2 columns on phones, 3 from 640px and 4 from 1024px. Product photos have rounded corners (`--r-lg`); the card around them does not. `components/brand/ProductCard` shows a 3:4 thumbnail that swaps to the second image and zooms (`scale(1.03)`) on hover and keyboard focus, a name rendered exactly as received, a bronze price (`formatPrice`), a wishlist heart and, on starred products (`is_featured`), a "Featured" label. `components/brand/ProductGallery` shows the main image (primary first) with a thumbnail strip, swipes between images on touch and announces "Image N of M" to screen readers. `components/ui/FadeImage` fades an image in on its first load only; a src already loaded this session shows at once.
- Colour choices use `components/brand/ColorSwatches` (taupe boundary, 2px inset ring when selected). In `mode="single"` a re-click clears the colour; required choices (`EnquiryDrawer`, the product page) pass `deselectable={false}` so it stays selected.
- Brand name is **The Alienz**. The logo is `frontend/public/logo.png` (black wordmark, transparent background) shown in `SiteHeader`, `SiteFooter` and the auth brand panel; on dark (`data-mode="dark"`) surfaces it is inverted with `filter: invert(1)`.

### Key env vars (`.env` at repo root)
```
DATABASE_URL=
JWT_SECRET=
ENVIRONMENT=development   # set to "production" to enable Secure cookie
FRONTEND_URL=http://localhost:5173
SUPABASE_URL=
SUPABASE_SERVICE_KEY=
SUPABASE_STORAGE_BUCKET=product-images
```

Frontend reads `VITE_API_URL` (defaults to `http://localhost:8000`).

# context-mode — MANDATORY routing rules

You have context-mode MCP tools available. These rules are NOT optional — they protect your context window from flooding. A single unrouted command can dump 56 KB into context and waste the entire session.

## BLOCKED commands — do NOT attempt these

### curl / wget — BLOCKED
Any Bash command containing `curl` or `wget` is intercepted and replaced with an error message. Do NOT retry.
Instead use:
- `ctx_fetch_and_index(url, source)` to fetch and index web pages
- `ctx_execute(language: "javascript", code: "const r = await fetch(...)")` to run HTTP calls in sandbox

### Inline HTTP — BLOCKED
Any Bash command containing `fetch('http`, `requests.get(`, `requests.post(`, `http.get(`, or `http.request(` is intercepted and replaced with an error message. Do NOT retry with Bash.
Instead use:
- `ctx_execute(language, code)` to run HTTP calls in sandbox — only stdout enters context

### WebFetch — BLOCKED
WebFetch calls are denied entirely. The URL is extracted and you are told to use `ctx_fetch_and_index` instead.
Instead use:
- `ctx_fetch_and_index(url, source)` then `ctx_search(queries)` to query the indexed content

## REDIRECTED tools — use sandbox equivalents

### Bash (>20 lines output)
Bash is ONLY for: `git`, `mkdir`, `rm`, `mv`, `cd`, `ls`, `npm install`, `pip install`, and other short-output commands.
For everything else, use:
- `ctx_batch_execute(commands, queries)` — run multiple commands + search in ONE call
- `ctx_execute(language: "shell", code: "...")` — run in sandbox, only stdout enters context

### Read (for analysis)
If you are reading a file to **Edit** it → Read is correct (Edit needs content in context).
If you are reading to **analyze, explore, or summarize** → use `ctx_execute_file(path, language, code)` instead. Only your printed summary enters context. The raw file content stays in the sandbox.

### Grep (large results)
Grep results can flood context. Use `ctx_execute(language: "shell", code: "grep ...")` to run searches in sandbox. Only your printed summary enters context.

## Tool selection hierarchy

1. **GATHER**: `ctx_batch_execute(commands, queries)` — Primary tool. Runs all commands, auto-indexes output, returns search results. ONE call replaces 30+ individual calls.
2. **FOLLOW-UP**: `ctx_search(queries: ["q1", "q2", ...])` — Query indexed content. Pass ALL questions as array in ONE call.
3. **PROCESSING**: `ctx_execute(language, code)` | `ctx_execute_file(path, language, code)` — Sandbox execution. Only stdout enters context.
4. **WEB**: `ctx_fetch_and_index(url, source)` then `ctx_search(queries)` — Fetch, chunk, index, query. Raw HTML never enters context.
5. **INDEX**: `ctx_index(content, source)` — Store content in FTS5 knowledge base for later search.

## Subagent routing

When spawning subagents (Agent/Task tool), the routing block is automatically injected into their prompt. Bash-type subagents are upgraded to general-purpose so they have access to MCP tools. You do NOT need to manually instruct subagents about context-mode.

## Output constraints

- Keep responses under 500 words.
- Write artifacts (code, configs, PRDs) to FILES — never return them as inline text. Return only: file path + 1-line description.
- When indexing content, use descriptive source labels so others can `ctx_search(source: "label")` later.

## ctx commands

| Command | Action |
|---------|--------|
| `ctx stats` | Call the `ctx_stats` MCP tool and display the full output verbatim |
| `ctx doctor` | Call the `ctx_doctor` MCP tool, run the returned shell command, display as checklist |
| `ctx upgrade` | Call the `ctx_upgrade` MCP tool, run the returned shell command, display as checklist |
