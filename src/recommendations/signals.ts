import { nowInSeconds, parseTitleKey, type Library, type TitleRef } from '@/lib/library'
import { REC } from './config'

export type Signal = {
  key: string
  ref: TitleRef
  /** From -1 (strong dislike) to +1 (strong like), already faded by age. */
  weight: number
}

/**
 * A 10 is +1, a 5 is neutral. Compared with the old 5.5 midpoint, a 7 or 8 now counts as a real
 * preference instead of a coin flip; that is what the feed should be built around.
 */
export function ratingWeight(rating: number): number {
  return (rating - 5) / 5
}

function decay(savedAt: number, now: number): number {
  const ageDays = Math.max(0, now - savedAt) / 86_400
  return Math.max(REC.minDecay, 0.5 ** (ageDays / REC.halfLifeDays))
}

/**
 * Turns the saved library into one weighted signal per title. When several apply, the most
 * informative wins: a rating beats "watched", which beats the watchlist, which beats "hidden".
 */
export function collectSignals(library: Library, now = nowInSeconds()): Signal[] {
  const keys = new Set([
    ...Object.keys(library.ratings),
    ...Object.keys(library.watched),
    ...Object.keys(library.watchlist),
    ...Object.keys(library.dismissed),
  ])

  const signals: Signal[] = []

  for (const key of keys) {
    const ref = parseTitleKey(key)
    if (!ref) continue

    const rating = library.ratings[key]
    let weight: number
    let at: number

    if (rating !== undefined) {
      weight = ratingWeight(rating)
      at = library.watched[key] ?? now
    } else if (key in library.watched) {
      weight = REC.weights.watchedUnrated
      at = library.watched[key]
    } else if (key in library.watchlist) {
      weight = REC.weights.watchlist
      at = library.watchlist[key]
    } else {
      weight = REC.weights.dismissed
      at = library.dismissed[key]
    }

    signals.push({ key, ref, weight: weight * decay(at, now) })
  }

  return signals
}

/**
 * Exact, order-independent fingerprint of everything that can change the taste. Counts and sums
 * are not enough: swapping a 9 and a 4 between two titles has the same sum but opposite taste.
 */
export function librarySignature(library: Library): string {
  const fingerprint = (saved: Record<string, number>) =>
    Object.keys(saved)
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
      .map((key) => `${key}:${saved[key]}`)
      .join(',')

  return [
    fingerprint(library.watchlist),
    fingerprint(library.watched),
    fingerprint(library.dismissed),
    fingerprint(library.ratings),
  ].join('|')
}

/** How many different titles tell the feed something about the taste (hidden ones do not count). */
export function countTasteTitles(library: Library): number {
  return new Set([
    ...Object.keys(library.ratings),
    ...Object.keys(library.watched),
    ...Object.keys(library.watchlist),
  ]).size
}
