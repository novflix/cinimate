import {
  applyFilters,
  baselineFilters,
  GENRES,
  isRated,
  withoutGenres,
} from '@/api/filters'
import {
  getJson,
  toPopularMediaItem,
  type MediaKind,
  type TmdbTrendingItem,
} from '@/api/tmdb'
import { titleKey } from '@/lib/library'
import { REC } from './config'
import { favouriteActors, topFeatures, type TasteProfile } from './profile'
import type { Candidate } from './scoring'

/** One TMDB source that feeds the pool. Each call to `fetchPage(page)` gives the next page of it. */
export type Query = {
  id: string
  kind: MediaKind | 'mixed'
  role: 'seed' | 'discover' | 'explore' | 'base'
  /** Seed queries: how much the title they came from is liked. */
  seedWeight?: number
  /** Discover queries built from keywords / people: how strong that taste is (0–1). */
  evidence?: number
  /** Feature ids this source is known to match, so evidence is attributed to the right title. */
  matched?: { keywords?: number[]; people?: number[]; cast?: number[] }
  /** Per-source audience floor. Trending/filmographies need far more proof than a favourite's twin. */
  quality?: { votes: number; rating: number }
  /** Higher-priority sources are fetched first when the pool needs more titles. */
  priority: number
  maxPages: number
  fetchPage: (page: number) => Promise<QueryPage>
}

const PRIORITY = {
  actor: 92,
  seed: 90,
  people: 80,
  keyword: 70,
  genre: 60,
  genreTop: 58,
  coldTop: 60,
  coldPopular: 55,
  trending: 30,
  explore: 20,
} as const

type TmdbPage = { results: TmdbTrendingItem[]; total_pages?: number }
type TmdbCredit = TmdbTrendingItem & { character?: string }

export type QueryPage = {
  results: TmdbTrendingItem[]
  /** The last page TMDB reports; single-response sources (person credits) have just one. */
  totalPages: number
}

const tmdbKind = (kind: MediaKind) => (kind === 'movie' ? 'movie' : 'tv')
const KINDS: MediaKind[] = ['movie', 'series']

async function listPage(path: string): Promise<QueryPage> {
  const response = await getJson<TmdbPage>(path)
  return { results: response.results, totalPages: response.total_pages ?? 1 }
}

// "Self", "Himself (archive footage)" and the like: the actor plays no real role in the title.
const SELF_ROLE = /^(self|himself|herself|themselves)\b/i
const ARCHIVE_FOOTAGE = /archive footage/i

/**
 * An actor's whole filmography in one response. It covers movies and series alike, which the
 * TV discover endpoint cannot do with `with_people`, so a recurring actor is followed this way.
 * Credits are ranked by rated quality before popularity so 60 slots are not eaten by whichever
 * minor appearances happen to be trending this week.
 */
async function personCreditsPage(personId: number): Promise<QueryPage> {
  const response = await getJson<{ cast?: TmdbCredit[] }>(
    `/person/${personId}/combined_credits`,
  )

  const seen = new Set<string>()
  const results: TmdbCredit[] = []

  for (const credit of response.cast ?? []) {
    if (credit.media_type !== 'movie' && credit.media_type !== 'tv') continue

    const role = credit.character?.trim() ?? ''
    if (ARCHIVE_FOOTAGE.test(role)) continue
    if (credit.media_type === 'tv' && SELF_ROLE.test(role)) continue

    const key = `${credit.media_type}-${credit.id}`
    if (seen.has(key)) continue
    seen.add(key)
    results.push(credit)
  }

  const rank = (credit: TmdbCredit) =>
    (credit.vote_average ?? 0) * Math.log10(1 + (credit.popularity ?? 0))

  return {
    results: results
      .sort((a, b) => rank(b) - rank(a))
      .slice(0, REC.cast.creditLimit),
    totalPages: 1,
  }
}

// Discover queries only ask for titles with a real audience; the app-wide filters run after.
// TMDB rejects a repeated parameter with a 400, so the default vote floor is added only when
// the query does not set its own.
const discover = (kind: MediaKind, params: string, page: number) => {
  const votes = params.includes('vote_count.gte=') ? '' : '&vote_count.gte=150'
  return `/discover/${tmdbKind(kind)}?${params}${votes}&page=${page}`
}

/** Genres the user actively dislikes, as long as they are not also a clear favourite. */
function excludedGenres(profile: TasteProfile): number[] {
  return [...profile.negative.genres.entries()]
    .filter(([id, value]) => value > 0.2 && (profile.genres.get(id) ?? 0) < 0.15)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3)
    .map(([id]) => id)
}

function withoutDisliked(params: string, excluded: number[]): string {
  if (excluded.length === 0) return params
  return `${params}${params ? '&' : ''}without_genres=${excluded.join(',')}`
}

/** Evidence of one feature: a shared tag is only useful when the user actually likes it. */
function featureEvidence(affinity: Map<number, number>, id: number): number {
  return Math.min(1, Math.max(0, affinity.get(id) ?? 0) * 2.5)
}

/** Personalised plan: what to ask TMDB for, built from the taste profile. */
export function buildPlan(profile: TasteProfile): Query[] {
  const queries: Query[] = []

  // 1. "People who liked X also liked": TMDB's own collaborative signal for the user's favourites.
  for (const { ref, weight } of profile.seeds) {
    queries.push({
      id: `rec:${titleKey(ref)}`,
      kind: ref.kind,
      role: 'seed',
      seedWeight: weight,
      quality: REC.quality.seed,
      priority: PRIORITY.seed + weight * 10,
      maxPages: REC.pages.seed,
      fetchPage: (page) =>
        listPage(`/${tmdbKind(ref.kind)}/${ref.id}/recommendations?page=${page}`),
    })
  }

  const genres = topFeatures(profile.genres, null, 5)
  const keywords = topFeatures(profile.keywords, profile.keywordCounts, 3, 2)
  const people = topFeatures(profile.people, profile.peopleCounts, 3, 2)
  const actors = favouriteActors(profile)
  const excluded = excludedGenres(profile)

  for (const kind of KINDS) {
    // 2. Discover by the strongest genres: tightly matched, plus a looser high-rated version.
    if (genres.length >= 2) {
      queries.push({
        id: `genres-and:${kind}`,
        kind,
        role: 'discover',
        quality: REC.quality.discover,
        priority: PRIORITY.genre,
        maxPages: REC.pages.discover,
        fetchPage: (page) =>
          listPage(
            discover(
              kind,
              withoutDisliked(
                `sort_by=vote_average.desc&vote_count.gte=500&with_genres=${genres
                  .slice(0, 2)
                  .join(',')}`,
                excluded,
              ),
              page,
            ),
          ),
      })
    }

    if (genres.length >= 1) {
      queries.push({
        id: `genres-or:${kind}`,
        kind,
        role: 'discover',
        quality: REC.quality.discover,
        priority: PRIORITY.genreTop,
        maxPages: REC.pages.discover,
        fetchPage: (page) =>
          listPage(
            discover(
              kind,
              withoutDisliked(
                `sort_by=popularity.desc&with_genres=${genres.slice(0, 3).join('|')}`,
                excluded,
              ),
              page,
            ),
          ),
      })
    }

    // 3. One query per recurring keyword. A combined OR query credited every result with the
    //    whole group's affinity, which made unrelated titles look personally recommended.
    for (const keyword of keywords) {
      const evidence = featureEvidence(profile.keywords, keyword)
      queries.push({
        id: `keyword:${kind}:${keyword}`,
        kind,
        role: 'discover',
        evidence,
        matched: { keywords: [keyword] },
        quality: REC.quality.discover,
        priority: PRIORITY.keyword + evidence * 8,
        maxPages: REC.pages.discover,
        fetchPage: (page) =>
          listPage(
            discover(
              kind,
              withoutDisliked(`sort_by=vote_average.desc&with_keywords=${keyword}`, excluded),
              page,
            ),
          ),
      })
    }
  }

  // 4. Favourite directors and actors (TMDB only supports `with_people` for movies).
  for (const person of people) {
    const evidence = featureEvidence(profile.people, person)
    queries.push({
      id: `people:${person}`,
      kind: 'movie',
      role: 'discover',
      evidence,
      matched: { people: [person] },
      quality: REC.quality.discover,
      priority: PRIORITY.people + evidence * 5,
      maxPages: REC.pages.discover,
      fetchPage: (page) =>
        listPage(
          discover(
            'movie',
            withoutDisliked(`sort_by=vote_average.desc&with_people=${person}`, excluded),
            page,
          ),
        ),
    })
  }

  // 5. Actors who keep appearing in liked titles get one query each. Their credits cover both
  //    movies and series, so a familiar face can pull a title in even when genres do not match.
  for (const actor of actors) {
    const evidence = actorEvidence(profile, actor)

    queries.push({
      id: `actor:${actor}`,
      kind: 'mixed',
      role: 'discover',
      evidence,
      matched: { cast: [actor] },
      quality: REC.quality.actor,
      priority: PRIORITY.actor + evidence * 8,
      maxPages: 1,
      fetchPage: () => personCreditsPage(actor),
    })
  }

  // 6. Trending and the next-best genres are kept, but with a much higher quality floor and no
  //    guaranteed slot in the feed: they only surface if they genuinely score like the rest.
  queries.push(trending(REC.pages.trending))

  const adjacent = genres.slice(2, 5)
  for (const genre of adjacent) {
    for (const kind of KINDS) {
      queries.push({
        id: `adjacent:${kind}:${genre}`,
        kind,
        role: 'explore',
        quality: REC.quality.explore,
        priority: PRIORITY.explore,
        maxPages: REC.pages.explore,
        fetchPage: (page) =>
          listPage(
            discover(
              kind,
              withoutDisliked(`sort_by=vote_average.desc&with_genres=${genre}`, excluded),
              page,
            ),
          ),
      })
    }
  }

  return queries
}

/** Plan for a user with (almost) no history: well-liked titles of every kind, minus dislikes. */
export function buildColdPlan(profile?: TasteProfile): Query[] {
  const excluded = profile ? excludedGenres(profile) : []
  const plan: Query[] = [trending(2)]

  for (const kind of KINDS) {
    plan.push({
      id: `cold-top:${kind}`,
      kind,
      role: 'base',
      quality: REC.quality.cold,
      priority: PRIORITY.coldTop,
      maxPages: REC.pages.cold,
      fetchPage: (page) =>
        listPage(
          discover(
            kind,
            withoutDisliked(
              `sort_by=vote_average.desc&vote_count.gte=${kind === 'movie' ? 2000 : 800}`,
              excluded,
            ),
            page,
          ),
        ),
    })
    plan.push({
      id: `cold-pop:${kind}`,
      kind,
      role: 'base',
      quality: REC.quality.cold,
      priority: PRIORITY.coldPopular,
      maxPages: REC.pages.cold,
      fetchPage: (page) =>
        listPage(discover(kind, withoutDisliked('sort_by=popularity.desc', excluded), page)),
    })
  }

  return plan
}

function trending(maxPages: number): Query {
  return {
    id: 'trending',
    kind: 'mixed',
    role: 'explore',
    quality: REC.quality.explore,
    priority: PRIORITY.trending,
    maxPages,
    fetchPage: (page) => listPage(`/trending/all/week?page=${page}`),
  }
}

/** How strongly a recurring actor points at their other titles (recurrence adds to affinity). */
function actorEvidence(profile: TasteProfile, actor: number): number {
  const affinity = profile.cast.get(actor) ?? 0
  const count = profile.castCounts.get(actor) ?? 0

  return Math.min(1, Math.max(0, affinity) * 2 + Math.min(count, 5) * 0.06)
}

const gate = [...baselineFilters, withoutGenres(GENRES.talkShow, GENRES.news)]

export type PageResult = { candidates: Candidate[]; hasMorePages: boolean }

/** Loads one page of a query and turns the titles that pass the quality gate into candidates. */
export async function fetchQueryPage(query: Query, page: number): Promise<PageResult> {
  const response = await query.fetchPage(page)
  const filters = query.quality
    ? [...gate, isRated(query.quality.votes, query.quality.rating)]
    : gate

  const candidates = applyFilters(response.results, filters).flatMap((raw) => {
    const kind = resolveKind(query, raw)
    if (!kind) return []

    const item = toPopularMediaItem(raw, kind)
    if (!item) return []

    const candidate: Candidate = {
      key: titleKey({ kind, id: raw.id }),
      kind,
      item,
      genreIds: raw.genre_ids ?? [],
      language: raw.original_language ?? '',
      year: Number(item.year) || 0,
      votes: raw.vote_count,
      rating: raw.vote_average,
      popularity: raw.popularity,
      seedSupport: query.role === 'seed' ? (query.seedWeight ?? 0) : 0,
      evidence: query.evidence ?? 0,
      matchedKeywords: query.matched?.keywords ?? [],
      matchedPeople: query.matched?.people ?? [],
      matchedCast: query.matched?.cast ?? [],
      roles: new Set([query.role]),
    }

    return [candidate]
  })

  return {
    candidates,
    hasMorePages: page < Math.min(response.totalPages, query.maxPages),
  }
}

function resolveKind(query: Query, raw: TmdbTrendingItem): MediaKind | null {
  if (query.kind !== 'mixed') return query.kind
  if (raw.media_type === 'movie') return 'movie'
  if (raw.media_type === 'tv') return 'series'
  return null
}
