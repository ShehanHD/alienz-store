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
