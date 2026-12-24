// Fallback values shown while live stats load, or if the stats API fails.
// Last synced from /api/stats on 2026-11-25 — refresh occasionally so a failed
// fetch doesn't show badly stale numbers.
export const DEFAULT_STATS = {
  github: {
    stars: 104,
    repos: 25,
    followers: 19,
    languages: [
      { name: "Python", percentage: 52 },
      { name: "TypeScript", percentage: 33 },
      { name: "JavaScript", percentage: 10 },
      { name: "CSS", percentage: 5 },
    ],
  },
  leetcode: {
    solved: 885,
    easy: 321,
    medium: 488,
    hard: 76,
    totalQuestions: 4124,
    rating: 1902,
    badge: "Knight",
  },
  codeforces: {
    rating: 1809,
    maxRating: 1858,
    rank: "expert",
  },
  chess: {
    rating: 820,
    highestTactics: 1476,
    winRate: 60,
    totalGames: 222,
  },
  duolingo: {
    streak: 469,
    xp: 27598,
    language: "Spanish",
  },
};

export type Stats = typeof DEFAULT_STATS;
