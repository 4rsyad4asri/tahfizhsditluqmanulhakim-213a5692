import { describe, expect, it } from "vitest";
import { buildRaportData } from "@/utils/raportBuilder";
import {
  normalizeRaportHeader,
  normalizeRaportPeriodDates,
  resolveRaportDateForExam,
} from "@/utils/raportSettings";

describe("raportBuilder", () => {
  it("ignores old Tahfizh auto-fail metadata for legacy raport data", () => {
    const data = buildRaportData(
      {
        id: "ujian-1",
        mode: "Tahfizh",
        nilai_akhir: 94,
        status: "Tidak Lulus",
        grade: "D",
        assessed_by: "846588ce-5957-4f00-811f-f03121226abe",
        tanggal: "2026-04-10",
        nilai_aspek: {
          tahfizhMode: "Sertifikat",
          manualStopReason: "Batas maksimal kesalahan tercapai",
          autoFailConfig: { lahnJaliMax: 3, salahSambungMax: 15 },
          surahEntries: [
            {
              surah: "An-Naba",
              juz: 30,
              kelancaran: 100,
              lahn_jali: 3,
              lahn_khofi: 0,
              waqaf_ibtida: 0,
              salah_sambung_ayat: 0,
            },
          ],
        },
      },
      "Siswa",
      "Kelas 5D"
    );

    expect(data.nilaiAkhir).toBe(94);
    expect(data.status).toBe("Lulus");
    expect(data.predikat).not.toBe("Rosib");
    expect(data.className).toBe("V D");
  });

  it("uses the Sei Mencirim identity defaults and accepts admin overrides", () => {
    const defaults = normalizeRaportHeader();
    const overridden = normalizeRaportHeader({ headmaster: "Kepala Sekolah Baru" });

    expect(defaults.city).toBe("Sei Mencirim");
    expect(defaults.address).toContain("Jl. Jati No.4");
    expect(overridden.headmaster).toBe("Kepala Sekolah Baru");
  });

  it("keeps saved values for historical Tahsin Dasar exams", () => {
    const data = buildRaportData(
      {
        id: "ujian-tahsin-lama",
        mode: "Tahsin Dasar",
        nilai_akhir: 89,
        status: "Lulus",
        grade: "B+",
        tanggal: "2026-04-16",
        nilai_aspek: {
          rumus: "baru",
          entries: [{ nama_ebta: "EBTA 1", kelancaran: 90 }],
          config: { penalti_lahn_jali: 2, penalti_lahn_khofi: 1, bobot_kelancaran: 40 },
        },
      },
      "Siswa",
      "Kelas 1A"
    );

    expect(data.nilaiAkhir).toBe(89);
    expect(data.status).toBe("Lulus");
    expect(data.grade).toBe("B+");
  });

  it("normalizes and resolves official period raport dates across all exam modes", () => {
    const periodDates = normalizeRaportPeriodDates({
      datesBySemesterId: {
        "sem-2026-ganjil": {
          date: "2026-12-19",
          academicSemesterId: "sem-2026-ganjil",
          periodLabel: "2026/2027 · Semester Ganjil",
        },
        "sem-invalid": {
          date: "invalid-date",
        },
      },
    });

    expect(Object.keys(periodDates)).toEqual(["sem-2026-ganjil"]);

    const modes = ["Tahfizh", "Tahsin Dasar", "Tahsin Lanjutan"] as const;
    for (const mode of modes) {
      const data = buildRaportData(
        {
          id: `ujian-${mode}`,
          mode,
          nilai_akhir: 92,
          status: "Lulus",
          grade: "A",
          tanggal: "2026-12-10",
          academic_semester_id: "sem-2026-ganjil",
          nilai_aspek: mode === "Tahfizh" ? { surahEntries: [] } : { entries: [] },
        },
        "Siswa Uji",
        "Kelas 3A",
        undefined,
        undefined,
        undefined,
        undefined,
        periodDates
      );
      expect(data.tanggal).toBe("2026-12-19");
    }

    const otherPeriodData = buildRaportData(
      {
        id: "ujian-lama",
        mode: "Tahfizh",
        nilai_akhir: 90,
        status: "Lulus",
        grade: "A",
        tanggal: "2026-06-20",
        academic_semester_id: "sem-2025-genap",
        nilai_aspek: { surahEntries: [] },
      },
      "Siswa Lama",
      "Kelas 3A",
      undefined,
      undefined,
      undefined,
      undefined,
      periodDates
    );
    expect(otherPeriodData.tanggal).toBe("2026-06-20");

    expect(
      resolveRaportDateForExam(
        { academic_semester_id: "sem-2026-ganjil", tanggal: "2026-12-10" },
        periodDates,
        undefined,
        "2026-12-25"
      )
    ).toBe("2026-12-19");

    expect(
      resolveRaportDateForExam(
        { academic_semester_id: "sem-other", tanggal: "2026-12-10" },
        periodDates,
        undefined,
        "2026-12-25"
      )
    ).toBe("2026-12-25");
  });
});
