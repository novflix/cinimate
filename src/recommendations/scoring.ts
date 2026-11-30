import type { MediaKind, PopularMediaItem } from '@/api/tmdb'
import { REC } from './config'
import type { TitleFeatures } from './features'
import type { Affinity, TasteProfile } from './profile'

/** A title that could go into the feed, with everything the scoring needs. */
export type Candidate = {
  key: string
  kind: MediaKind
  item: PopularMediaItem
  genreIds: number[]
  language: string
  year: number
  votes: number
  rating: number
  popularity: number
  /** How strongly the user's favourites point at this title (TMDB "also liked"), sum of seed weights. */
  seedSupport: number
  /** 0–1: found by a keyword / person query built from the user's own taste. */
  evidence: number
  /** Feature ids known from the source query (one id per split keyword/person/actor query). */
  matchedKeywords: number[]
  matchedPeople: number[]
  matchedCast: number[]
  /** Full keyword/credit details, loaded only for the strongest shortlist candidates. */
  features?: TitleFeatures
  /** Where it came from; only `explore` means "outside the known taste". */
  roles: Set<'seed' | 'discover' | 'explore' | 'base'>
}

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))
const unique = (ids: number[]) => [...new Set(ids)]

/**
 * A candidate can carry dozens of keywords, most of them irrelevant. Use its strongest matching
 * features (and a mild average of them) instead of diluting a real hit with generic tags.
 */
function overlapAffinity(ids: number[], affinity: Affinity): number {
  if (ids.length === 0) return 0

  const values = ids
    .map((id) => affinity.get(id) ?? 0)
    .filter((value) => Math.abs(value) > 0.001)
  if (values.length === 0) return 0

  const positives = values.filter((value) => value > 0).sort((a, b) => b - a).slice(0, 5)
  const positive = positives.length
    ? 0.6 * (positives[0] ?? 0) +
      0.4 * (positives.reduce((sum, value) => sum + value, 0) / positives.length)
    : 0
  const worst = values.filter((value) => value < 0).sort((a, b) => a - b)[0] ?? 0

  return clamp(positive + 0.5 * worst, -1, 1)
}

function keywordsOf(candidate: Candidate): number[] {
  return unique([...candidate.matchedKeywords, ...(candidate.features?.keywords ?? [])])
}

function peopleOf(candidate: Candidate): number[] {
  return unique([...candidate.matchedPeople, ...(candidate.features?.people ?? [])])
}

function castOf(candidate: Candidate): number[] {
  return unique([...candidate.matchedCast, ...(candidate.features?.cast ?? [])])
}

/**
 * How well the title fits the taste, from -1 to +1. Genres are cheap and always available;
 * keywords, directors and actors come from split discovery queries and from detail features of
 * the strongest shortlist candidates.
 */
export function contentScore(candidate: Candidate, profile: TasteProfile): number {
  const genreIds = candidate.genreIds.length
    ? candidate.genreIds
    : (candidate.features?.genres ?? [])
  const genre = overlapAffinity(genreIds, profile.genres)
  const keyword = overlapAffinity(keywordsOf(candidate), profile.keywords)
  const people = overlapAffinity(peopleOf(candidate), profile.people)
  const cast = overlapAffinity(castOf(candidate), profile.cast)
  const language = profile.languages.get(candidate.language) ?? 0
  const decade = profile.decades.get(Math.floor(candidate.year / 10) * 10) ?? 0
  const kind = profile.kinds[candidate.kind]

  return clamp(
    0.3 * genre +
      0.22 * keyword +
      0.11 * people +
      0.08 * cast +
      0.06 * language +
      0.05 * decade +
      0.06 * kind +
      0.12 * candidate.evidence,
    -1,
    1,
  )
}

/** Bayesian average: a 9.0 from 12 votes is worth less than an 8.2 from 20 000. */
export function qualityScore(candidate: Candidate): number {
  const m = REC.bayesVotes
  const v = candidate.votes
  const bayes = (v / (v + m)) * candidate.rating + (m / (v + m)) * REC.bayesMean

  return clamp((bayes - 5.5) / 3)
}

function popularityScore(candidate: Candidate): number {
  return clamp(Math.log10(1 + candidate.popularity) / Math.log10(1 + 500))
}

/**
 * Freshness follows the years the user actually watches. A modern-only viewer gets almost
 * nothing old; a retro fan keeps their era. Without enough dated titles it falls back to age.
 */
function freshnessScore(candidate: Candidate, profile: TasteProfile): number {
  if (!candidate.year) return 0.3

  const age = Math.max(0, new Date().getFullYear() - candidate.year)
  const absolute = Math.exp(-age / REC.freshness.halfLifeYears)
  const era = profile.era

  if (era.confidence <= 0 || era.center <= 0) return absolute

  const spread = Math.min(
    REC.freshness.maxSpreadYears,
    Math.max(REC.freshness.minSpreadYears, era.spread),
  )
  const fit = Math.exp(-Math.abs(candidate.year - era.center) / spread)

  return absolute * (1 - era.confidence) + fit * era.confidence
}

/** How much the title looks like the corner of the taste the user hid or rated low. */
function negativeScore(candidate: Candidate, profile: TasteProfile): number {
  const { negative } = profile
  if (negative.strength <= 0) return 0

  const genre = overlapAffinity(candidate.genreIds, negative.genres)
  const keyword = overlapAffinity(keywordsOf(candidate), negative.keywords)
  const people = overlapAffinity(peopleOf(candidate), negative.people)
  const cast = overlapAffinity(castOf(candidate), negative.cast)
  const kind = Math.max(0, negative.kinds[candidate.kind])
  const language = candidate.language
    ? Math.max(0, negative.languages.get(candidate.language) ?? 0)
    : 0
  const decade = candidate.year
    ? Math.max(0, negative.decades.get(Math.floor(candidate.year / 10) * 10) ?? 0)
    : 0

  return clamp(
    0.42 * genre +
      0.24 * keyword +
      0.12 * people +
      0.08 * cast +
      0.06 * kind +
      0.04 * language +
      0.04 * decade,
  ) * negative.strength
}

export function scoreCandidate(
  candidate: Candidate,
  profile: TasteProfile,
  impressions: number,
): number {
  const w = REC.score
  const confidence = profile.confidence

  // Taste is the main signal even for a new user; generic quality only breaks ties and fills in
  // the gaps where the profile is genuinely thin.
  const contentWeight = w.content * (0.5 + 0.5 * confidence)
  const qualityWeight = w.quality + w.content * (1 - confidence) * 0.5

  const seed = 1 - Math.exp(-candidate.seedSupport * 1.8)
  const content = (contentScore(candidate, profile) + 1) / 2

  const base =
    contentWeight * content +
    w.seed * seed +
    qualityWeight * qualityScore(candidate) +
    w.popularity * popularityScore(candidate) +
    w.freshness * freshnessScore(candidate, profile) -
    w.negative * negativeScore(candidate, profile)

  return base * (1 - REC.impressionPenalty * Math.min(impressions, REC.maxImpressions))
}

function jaccard(left: number[], right: number[]): number {
  if (left.length === 0 || right.length === 0) return 0

  const a = new Set(left)
  const b = new Set(right)
  let shared = 0
  for (const id of b) if (a.has(id)) shared += 1
  return shared / new Set([...a, ...b]).size
}

/** How alike two titles are, 0–1: used to keep a page of the feed varied. */
export function similarity(a: Candidate, b: Candidate): number {
  const genres = jaccard(a.genreIds, b.genreIds)
  const keywords = jaccard(keywordsOf(a), keywordsOf(b))
  const cast = jaccard(castOf(a), castOf(b))

  const sameKind = a.kind === b.kind ? 1 : 0
  const sameLanguage = a.language && b.language ? (a.language === b.language ? 1 : 0) : 0
  let year = 0
  if (a.year && b.year) year = Math.exp(-Math.abs(a.year - b.year) / 12)
  const rating = 1 - Math.min(1, Math.abs(a.rating - b.rating) / 10)
  const popularity =
    1 -
    Math.min(1, Math.abs(Math.log10(1 + a.popularity) - Math.log10(1 + b.popularity)) / 2)

  return (
    0.45 * genres +
    0.12 * year +
    0.08 * sameKind +
    0.06 * sameLanguage +
    0.04 * rating +
    0.03 * popularity +
    0.14 * keywords +
    0.08 * cast
  )
}
