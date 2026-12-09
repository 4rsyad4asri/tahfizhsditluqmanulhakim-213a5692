import { describe, expect, it } from "vitest";
import {
  calculateTahsinDasarCappedResult,
  calculateTahsinDasarResult,
  calculateTahsinLanjutanCappedResult,
  createEmptyTahsinDasarEntry,
  createEmptyTahsinLanjutanEntry,
  DEFAULT_TAHSIN_DASAR_CONFIG,
  DEFAULT_TAHSIN_LANJUTAN_CONFIG,
  DEFAULT_TAHSIN_DASAR_KELANCARAN,
  MIN_TAHSIN_DASAR_KELANCARAN,
  MAX_TAHSIN_DASAR_KELANCARAN,
  normalizeTahsinDasarDefaultKelancaran,
  getTahsinDasarEbtaNames,
  getTahsinDasarCap,
  getTahsinDasarGrading,
  EBTA_ITEMS,
  createEmptyWaqafTest,
} from "@/data/tahsinScoring";

describe("Tahsin Dasar new scoring rules", () => {
  it("uses EBTA 1 through EBTA 6 as the six default items", () => {
    expect(EBTA_ITEMS).toEqual([
      "EBTA 1",
      "EBTA 2",
      "EBTA 3",
      "EBTA 4",
      "EBTA 5",
      "EBTA 6",
    ]);
  });

  it("uses EBTA items dynamically for the selected Iqra level", () => {
    expect(getTahsinDasarEbtaNames(1)).toEqual(["EBTA 1"]);
    expect(getTahsinDasarEbtaNames(2)).toEqual(["EBTA 1"]);
    expect(getTahsinDasarEbtaNames(2, true)).toEqual(["EBTA 1", "EBTA 2"]);
    expect(getTahsinDasarEbtaNames(3)).toEqual(["EBTA 1", "EBTA 2"]);
    expect(getTahsinDasarEbtaNames(3, true)).toEqual(["EBTA 1", "EBTA 2", "EBTA 3"]);
    expect(getTahsinDasarEbtaNames(6)).toEqual(EBTA_ITEMS.slice(0, 5));
    expect(getTahsinDasarEbtaNames(6, true)).toEqual(EBTA_ITEMS);
  });

  it("defaults new Tahsin Dasar items to 100 and accepts Admin defaults from 60 through 100", () => {
    expect(DEFAULT_TAHSIN_DASAR_KELANCARAN).toBe(100);
    expect(MIN_TAHSIN_DASAR_KELANCARAN).toBe(60);
    expect(MAX_TAHSIN_DASAR_KELANCARAN).toBe(100);
    expect(createEmptyTahsinDasarEntry("EBTA 1").kelancaran).toBe(100);
    expect(createEmptyTahsinDasarEntry("EBTA 1", 95).kelancaran).toBe(95);
    expect(normalizeTahsinDasarDefaultKelancaran(60)).toBe(60);
    expect(normalizeTahsinDasarDefaultKelancaran("95")).toBe(95);
    expect(normalizeTahsinDasarDefaultKelancaran(100)).toBe(100);
    expect(normalizeTahsinDasarDefaultKelancaran(59)).toBe(100);
    expect(normalizeTahsinDasarDefaultKelancaran(101)).toBe(100);
    expect(normalizeTahsinDasarDefaultKelancaran(95.5)).toBe(100);
  });

  it("starts every Iqra cap at 65", () => {
    for (let iqraLevel = 1; iqraLevel <= 6; iqraLevel += 1) {
      expect(getTahsinDasarCap(1, iqraLevel)).toBeCloseTo(
        65 + (iqraLevel - 1) * (21 / 5)
      );
    }
  });

  it("uses the class-specific maximum at Iqra 6", () => {
    expect(getTahsinDasarCap(1, 6)).toBe(86);
    expect(getTahsinDasarCap(3, 6)).toBe(86);
    expect(getTahsinDasarCap(4, 6)).toBe(80);
    expect(getTahsinDasarCap(5, 6)).toBe(80);
    expect(getTahsinDasarCap(6, 6)).toBe(76);
  });

  it("applies the cap to the average raw score for a new exam", () => {
    const entry = createEmptyTahsinDasarEntry("EBTA 1");
    entry.kelancaran = 100;
    const result = calculateTahsinDasarCappedResult(
      [entry],
      DEFAULT_TAHSIN_DASAR_CONFIG,
      1,
      1
    );

    expect(result.rataRataSkorMentah).toBe(100);
    expect(result.ambangBatas).toBe(65);
    expect(result.nilaiAkhir).toBe(65);
  });

  it("passes a score of 60 and fails a score of 59", () => {
    const tepatKkm = getTahsinDasarGrading(60);
    const diBawahKkm = getTahsinDasarGrading(59);

    expect(tepatKkm).toMatchObject({ status: "Lulus", grade: "C", predikat: "Maqbul" });
    expect(diBawahKkm).toMatchObject({ status: "Tidak Lulus", grade: "D", predikat: "Rosib" });
  });

  it("uses the requested B band of 70 through 85", () => {
    expect(getTahsinDasarGrading(70).grade).toBe("B");
    expect(getTahsinDasarGrading(85).grade).toBe("B");
    expect(getTahsinDasarGrading(86).grade).toBe("B+");
  });

  it("leaves the previous uncapped calculation available for saved exams", () => {
    const entry = createEmptyTahsinDasarEntry("EBTA 1");
    entry.kelancaran = 90;

    expect(calculateTahsinDasarResult([entry], DEFAULT_TAHSIN_DASAR_CONFIG).nilaiAkhir).toBe(90);
  });
});

describe("Tahsin Lanjutan new scoring rule", () => {
  it("caps the average raw score at 92 while retaining the existing grading", () => {
    const entry = createEmptyTahsinLanjutanEntry();
    entry.kelancaran = 100;
    const waqafTest = { ...createEmptyWaqafTest(), waqaf_lazim: true, waqaf_jaiz: true, waqaf_mamnu: true };
    const result = calculateTahsinLanjutanCappedResult(
      [entry],
      DEFAULT_TAHSIN_LANJUTAN_CONFIG,
      2,
      waqafTest
    );

    expect(result.ambangBatas).toBe(92);
    expect(result.nilaiAkhir).toBe(92);
    expect(result.status).toBe("Lulus");
  });
});