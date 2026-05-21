import { calculateAdvancedScore, calculateYoutubeScore } from "../spotify.service";

describe("Scoring Algorithm", () => {
  describe("calculateAdvancedScore", () => {
    it("should calculate score with all components", () => {
      const result = calculateAdvancedScore(
        80,           // spotify popularity
        5_000_000,    // youtube views (5M)
        "2023",       // release year
        100           // match quality (perfect match)
      );

      expect(result.score).toBeGreaterThan(0);
      expect(result.score).toBeLessThanOrEqual(100);
      expect(result.details.spotifyPopularity).toBeGreaterThan(0);
      expect(result.details.youtubeViewScore).toBeGreaterThan(0);
      expect(result.details.releaseRecencyBoost).toBeGreaterThan(0);
      expect(result.details.matchQualityScore).toBeGreaterThan(0);
    });

    it("should give highest boost to recent releases", () => {
      const currentYear = new Date().getFullYear();

      const recent = calculateAdvancedScore(50, 1_000_000, currentYear.toString(), 100);
      const old = calculateAdvancedScore(50, 1_000_000, (currentYear - 15).toString(), 100);

      expect(recent.details.releaseRecencyBoost).toBeGreaterThan(old.details.releaseRecencyBoost);
    });

    it("should handle zero YouTube views", () => {
      const result = calculateAdvancedScore(80, 0, "2023", 100);

      expect(result.score).toBeDefined();
      expect(result.details.youtubeViewScore).toBe(0);
    });

    it("should calculate YouTube score logarithmically", () => {
      const score_1M = calculateYoutubeScore(1_000_000);
      const score_10M = calculateYoutubeScore(10_000_000);

      expect(calculateYoutubeScore(100_000)).toBe(0);
      expect(score_1M).toBe(50);
      expect(score_10M).toBeGreaterThan(score_1M);
    });

    it("should normalize final score to 0-100 range", () => {
      const highPopularity = calculateAdvancedScore(100, 10_000_000, "2024", 100);
      const lowPopularity = calculateAdvancedScore(0, 0, "1900", 60);

      expect(highPopularity.score).toBeLessThanOrEqual(100);
      expect(lowPopularity.score).toBeGreaterThanOrEqual(0);
    });

    it("should weight components correctly", () => {
      const result = calculateAdvancedScore(100, 10_000_000, "2023", 100);

      // Spotify popularity: 40%, YouTube: 30%, Recency: 15%, Match: 15%
      expect(result.details.spotifyPopularity).toBeGreaterThan(result.details.youtubeViewScore);
    });
  });

  describe("calculateYoutubeScore", () => {
    it("should return 0 for zero or negative views", () => {
      expect(calculateYoutubeScore(0)).toBe(0);
      expect(calculateYoutubeScore(-100)).toBe(0);
    });

    it("should cap at 100 points", () => {
      const hugeViewCount = calculateYoutubeScore(1_000_000_000);
      expect(hugeViewCount).toBeLessThanOrEqual(100);
    });

    it("should logarithmically scale views", () => {
      const _100K = calculateYoutubeScore(100_000);
      const _1M = calculateYoutubeScore(1_000_000);
      const _10M = calculateYoutubeScore(10_000_000);

      // Normalized logarithmic scale: 100K -> 0, 1M -> 50, 10M -> 100.
      expect(_100K).toBe(0);
      expect(_1M).toBe(50);
      expect(_10M).toBe(100);
      expect(_1M).toBeGreaterThan(_100K);
      expect(_10M).toBeGreaterThan(_1M);
    });
  });
});
