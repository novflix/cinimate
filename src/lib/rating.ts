import { i18n } from '@/i18n'

export const MIN_RATING = 1
export const MAX_RATING = 10

/** Colour of the rating UI while nothing is chosen yet. */
export const NEUTRAL_RATING_COLOR = '#8a8b84'

type RatingStep = { labelKey: string; color: string }

/**
 * Index 0 is a 1/10. The colour runs from red through amber to the brand lime and on to mint,
 * so the accent of the rating UI tells the score at a glance. 7 is exactly `--accent`.
 */
const SCALE: readonly RatingStep[] = [
  { labelKey: 'rating.level1', color: '#ff4d4d' },
  { labelKey: 'rating.level2', color: '#ff6b3d' },
  { labelKey: 'rating.level3', color: '#ff8a3d' },
  { labelKey: 'rating.level4', color: '#ffa93d' },
  { labelKey: 'rating.level5', color: '#ffd83d' },
  { labelKey: 'rating.level6', color: '#e1f230' },
  { labelKey: 'rating.level7', color: '#c2fe1f' },
  { labelKey: 'rating.level8', color: '#8ff53a' },
  { labelKey: 'rating.level9', color: '#4be883' },
  { labelKey: 'rating.level10', color: '#2de8c8' },
]

/** A rating is a whole number from 1 to 10. */
export function isValidRating(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= MIN_RATING &&
    value <= MAX_RATING
  )
}

export function clampRating(value: number): number {
  return Math.min(MAX_RATING, Math.max(MIN_RATING, Math.round(value)))
}

export function ratingLabel(rating: number): string {
  return i18n.t(SCALE[clampRating(rating) - 1].labelKey)
}

export function ratingColor(rating: number): string {
  return SCALE[clampRating(rating) - 1].color
}
