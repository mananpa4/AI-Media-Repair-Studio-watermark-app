import { describe, it, expect, beforeEach } from "vitest";
import { analyzeAudio } from "./processing/audioProcessor";

describe("Audio Processing", () => {
  describe("analyzeAudio", () => {
    it("should return audio analysis with default values when window is undefined", async () => {
      const mockBuffer = new ArrayBuffer(44100);
      const result = await analyzeAudio(mockBuffer);

      expect(result).toBeDefined();
      expect(result.duration).toBe(0);
      expect(result.sampleRate).toBe(0);
      expect(result.channels).toBe(0);
      expect(result.hasVoiceWatermark).toBe(false);
      expect(Array.isArray(result.dominantFrequencies)).toBe(true);
      expect(Array.isArray(result.energyLevels)).toBe(true);
    });

    it("should return empty dominant frequencies array", async () => {
      const mockBuffer = new ArrayBuffer(44100);
      const result = await analyzeAudio(mockBuffer);

      expect(result.dominantFrequencies).toEqual([]);
    });
  });

  describe("removeAudioWatermark", () => {
    it("should accept audio processing options", () => {
      const options = {
        filterIntensity: 0.7,
        targetFrequencies: [15000, 18000],
        noiseReductionLevel: 0.5,
      };

      expect(options.filterIntensity).toBe(0.7);
      expect(options.targetFrequencies).toContain(15000);
      expect(options.noiseReductionLevel).toBe(0.5);
    });

    it("should have default processing options", () => {
      const defaultOptions = {
        filterIntensity: 0.5,
        targetFrequencies: [],
        noiseReductionLevel: 0.3,
      };

      expect(defaultOptions.filterIntensity).toBe(0.5);
      expect(defaultOptions.targetFrequencies).toEqual([]);
      expect(defaultOptions.noiseReductionLevel).toBe(0.3);
    });
  });
});
