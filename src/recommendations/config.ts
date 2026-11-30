/**
 * Every tunable number of the recommendation system lives here, so the behaviour can be adjusted
 * without touching the algorithm itself.
 */
export const REC = {
  /** Fewer weighted signals than this and the feed falls back to the general (cold start) mix. */
  minSignals: 3,
  /**
   * Titles (watched, rated or on the watchlist) a user needs before the For You page shows a
   * personal feed; until then it asks them to add more (see `TasteSetup`).
   */
  minTitlesForFeed: 5,
  /** Signals needed before the taste profile gets its full weight in the score. */
  fullConfidenceSignals: 5,

  /** Weights of the signals (see `signals.ts`). */
  weights: {
    watchedUnrated: 0.4,
    watchlist: 0.6,
    dismissed: -1,
  },
  /** An old signal counts half as much every `halfLifeDays`, but never less than `minDecay`. */
  halfLifeDays: 180,
  minDecay: 0.25,

  /** How many titles are used to learn the taste: the best-liked ones and the latest hidden ones. */
  positiveSeedLimit: 24,
  negativeSeedLimit: 12,
  /** How many of the best-liked titles ask TMDB for "people who liked this also liked". */
  recommendationSeeds: 8,
  /** A new seed this similar to one already chosen waits, so the seeds cover more than one corner. */
  seedDiversity: 0.68,
  /** Negative signals needed before candidate-level suppression gets its full weight. */
  negativeConfidence: 4,

  /** Shrinkage of a feature's affinity: a single title cannot define a taste on its own. */
  shrinkage: 1.2,
  /** Features present in most of the user's titles still matter, but do not drown the rest. */
  commonDamping: 0.25,

  /**
   * Taste now carries the score. Generic rating/popularity only breaks ties for users whose taste
   * is still thin; a title resembling something the user hid is penalised much harder.
   */
  score: {
    content: 0.62,
    seed: 0.14,
    quality: 0.12,
    popularity: 0.03,
    freshness: 0.04,
    negative: 0.28,
  },

  /**
   * Freshness is measured against the years the user actually likes: someone who only watches
   * new releases should not get 1990s titles, while a retro fan keeps theirs.
   */
  freshness: {
    /** Fallback half-life for profiles without enough dated titles. */
    halfLifeYears: 20,
    /** How far from the liked years still counts as a good match. */
    minSpreadYears: 6,
    maxSpreadYears: 20,
  },

  /** Actors the user keeps meeting in the titles they save and rate highly. */
  cast: {
    /** How many recurring actors get their own TMDB query. */
    queryLimit: 3,
    /** An actor has to appear in this many titles before it counts as a favourite. */
    minTitles: 2,
    /** At most this many credits are taken from one actor's filmography. */
    creditLimit: 60,
  },
  /** Bayesian rating: titles with few votes are pulled towards the global average. */
  bayesVotes: 300,
  bayesMean: 6.6,
  /** Each earlier impression of a title lowers its score by this share (up to `maxImpressions`). */
  impressionPenalty: 0.25,
  maxImpressions: 3,

  /**
   * Relevance dominates the final MMR pass: a little variety is useful, but a page of merely
   * "different" titles is exactly what makes the feed feel random.
   */
  mmrLambda: 0.88,
  /** Deep keyword/credit details are loaded only for the strongest candidates before selection. */
  candidateFeatureLimit: 24,
  /** While taste-based candidates exist, do not spend feed slots on titles this far below the best. */
  scoreBandRatio: 0.62,

  /**
   * Stricter gates per source. Trending and "adjacent genre" sources are the noisiest, so they
   * need a much stronger public record before they can reach the feed at all.
   */
  quality: {
    seed: { votes: 100, rating: 5.5 },
    discover: { votes: 250, rating: 6 },
    actor: { votes: 250, rating: 6 },
    explore: { votes: 600, rating: 6.2 },
    cold: { votes: 800, rating: 6.5 },
  },
  /** Pages per source: popularity dumps and trending no longer get six chances each. */
  pages: {
    seed: 2,
    discover: 4,
    explore: 1,
    trending: 1,
    cold: 3,
  },
  /** High-priority sources are fetched first; this many at most per refill. */
  queriesPerRefill: 6,
  /** The pool is topped up until it holds this many titles per requested title. */
  poolPerRequested: 3,

  /** Local caches. */
  featureTtlDays: 14,
  featureCacheLimit: 500,
  impressionCacheLimit: 2000,
  /** An open feed is kept (so going to a title and back is instant) for this long. */
  sessionMinutes: 30,
} as const
