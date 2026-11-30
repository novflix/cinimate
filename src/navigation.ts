import type { MediaKind } from '@/api/tmdb'

/** Every page has its own path; the site root is only a redirect to the home page. */
export const homePath = '/home'

/** Translation keys instead of labels, so the navbar follows the selected language. */
export const navItems = [
  { labelKey: 'nav.home', href: homePath },
  { labelKey: 'nav.forYou', href: '/recommendations' },
  { labelKey: 'nav.search', href: '/search' },
] as const

/** Route of a title's page: `/movie/<id>` or `/series/<id>`. */
export function titlePath(kind: MediaKind, id: number): string {
  return `/${kind}/${id}`
}

/** Route of a person's page (actor, director, ...): `/person/<id>`. */
export function personPath(id: number): string {
  return `/person/${id}`
}