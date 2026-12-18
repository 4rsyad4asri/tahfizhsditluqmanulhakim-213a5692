import { getSurahsForJuz } from "@/data/quranData";
import { getStandardExamGrading } from "@/data/grading";

export type TahfizhExamMode = "Sertifikat" | "Reguler";
export type TahfizhDocumentStatus = "Draft" | "Published";
export type TahfizhStatus = "Lulus" | "Tidak Lulus";
export type TahfizhStopReason = "auto_fail" | "manual_stop" | null;

export interface TahfizhSurahAssessment {
  surah: string;
  juz: number;
  ayatAwal?: number | string;
  ayatAkhir?: number | string;
  ayatRange?: string;
  kelancaran: number;
  lahnJali: number;
  lahnKhofi: number;
  waqaf: number;
  salahSambung: number;
  catatan?: string;
  sequenceLabel?: string;
}

export interface TahfizhPenaltyConfig {
  lahnJali: number;
  lahnKhofi: number;
  waqaf: number;
  salahSambung: number;
}

export interface TahfizhJuzSummary {
  juz: number;
  totalLahnJali: number;
  totalLahnKhofi: number;
  totalWaqaf: number;
  totalSalahSambung: number;
  rataKelancaran: number;
  nilaiJuz: number;
  jumlahSoal: number;
}

export interface TahfizhJuzResult extends TahfizhJuzSummary {
  surahs: TahfizhSurahAssessment[];
  nilaiPerSurah: number[];
  rataRataJuz: number;
}

export interface TahfizhAutoFailState {
  isFailed: boolean;
  totalBlockingErrors: number;
  totalLahnJali?: number;
  totalSalahSambung?: number;
  failedAtIndex?: number;
  failedAtSurah?: string;
  failedReason?: string;
  log?: string;
}

export interface TahfizhAutoFailConfig {
  lahnJaliMax: number;
  salahSambungMax: number;
  ignoreMaxErrors?: boolean;
}

export interface TahfizhExamResult {
  mode: TahfizhExamMode;
  nilaiPerJuz: TahfizhJuzResult[];
  summaries: TahfizhJuzSummary[];
  nilaiAkhir: number;
  rataRataAkhir: number;
  predikat: string;
  status: TahfizhStatus;
  grade: string;
  statusLabel: string;
  autoFail: TahfizhAutoFailState;
}

export interface NormalizeTahfizhPayloadInput {
  entries?: unknown[];
  nilaiAspek?: Record<string, unknown> | null;
  existingNilaiAspek?: Record<string, unknown> | null;
  tahfizhMode?: TahfizhExamMode;
  config?: Partial<TahfizhPenaltyConfig> | Record<string, unknown> | null;
  manualStopReason?: string;
  ignoreAutoFail?: boolean;
  autoFailConfig?: TahfizhAutoFailConfig;
}

export interface NormalizedTahfizhPayload {
  assessments: TahfizhSurahAssessment[];
  nilaiAspek: Record<string, unknown>;
  result: TahfizhExamResult;
  nilaiAkhir: number;
  status: TahfizhStatus;
  grade: string;
  predikat: string;
}

export const DEFAULT_TAHFIZH_PENALTY: TahfizhPenaltyConfig = {
  lahnJali: 2,
  lahnKhofi: 1,
  waqaf: 1,
  salahSambung: 2,
};

export const DEFAULT_TAHFIZH_AUTO_FAIL_CONFIG: TahfizhAutoFailConfig = {
  lahnJaliMax: 15,
  salahSambungMax: 15,
  ignoreMaxErrors: false,
};

export const JUZ_30_CERTIFICATE_SEQUENCE: TahfizhSurahAssessment[] = [
  { surah: "An-Naba", juz: 30, kelancaran: 100, lahnJali: 0, lahnKhofi: 0, waqaf: 0, salahSambung: 0 },
  { surah: "An-Nazi'at", juz: 30, kelancaran: 100, lahnJali: 0, lahnKhofi: 0, waqaf: 0, salahSambung: 0 },
  { surah: "'Abasa", juz: 30, kelancaran: 100, lahnJali: 0, lahnKhofi: 0, waqaf: 0, salahSambung: 0 },
  { surah: "At-Takwir", juz: 30, kelancaran: 100, lahnJali: 0, lahnKhofi: 0, waqaf: 0, salahSambung: 0 },
  { surah: "Al-Infitar - Al-Mutaffifin", juz: 30, kelancaran: 100, lahnJali: 0, lahnKhofi: 0, waqaf: 0, salahSambung: 0, sequenceLabel: "Al-Infitar - Al-Mutaffifin" },
  { surah: "Al-Insyiqaq - Al-Buruj", juz: 30, kelancaran: 100, lahnJali: 0, lahnKhofi: 0, waqaf: 0, salahSambung: 0 },
  { surah: "At-Tariq - Al-Ghasyiyah", juz: 30, kelancaran: 100, lahnJali: 0, lahnKhofi: 0, waqaf: 0, salahSambung: 0 },
  { surah: "Al-Fajr - Al-Balad", juz: 30, kelancaran: 100, lahnJali: 0, lahnKhofi: 0, waqaf: 0, salahSambung: 0 },
  { surah: "Asy-Syams - Asy-Syarh", juz: 30, kelancaran: 100, lahnJali: 0, lahnKhofi: 0, waqaf: 0, salahSambung: 0 },
  { surah: "At-Tin - Al-Bayyinah", juz: 30, kelancaran: 100, lahnJali: 0, lahnKhofi: 0, waqaf: 0, salahSambung: 0 },
  { surah: "Az-Zalzalah - At-Takasur", juz: 30, kelancaran: 100, lahnJali: 0, lahnKhofi: 0, waqaf: 0, salahSambung: 0 },
  { surah: "Al-'Asr - Al-Kausar", juz: 30, kelancaran: 100, lahnJali: 0, lahnKhofi: 0, waqaf: 0, salahSambung: 0 },
  { surah: "Al-Kafirun - An-Nas", juz: 30, kelancaran: 100, lahnJali: 0, lahnKhofi: 0, waqaf: 0, salahSambung: 0 },
];

type CertificateTemplateEntry = {
  surah: string;
  ayatAwal?: number | string;
  ayatAkhir?: number | string;
};

const CERTIFICATE_TEMPLATE_BY_JUZ: Record<number, CertificateTemplateEntry[]> = {
  1: [
    { surah: "Al-Baqarah", ayatAwal: 1, ayatAkhir: 16 },
    { surah: "Al-Baqarah", ayatAwal: 17, ayatAkhir: 29 },
    { surah: "Al-Baqarah", ayatAwal: 30, ayatAkhir: 48 },
    { surah: "Al-Baqarah", ayatAwal: 49, ayatAkhir: 61 },
    { surah: "Al-Baqarah", ayatAwal: 62, ayatAkhir: 76 },
    { surah: "Al-Baqarah", ayatAwal: 77, ayatAkhir: 88 },
    { surah: "Al-Baqarah", ayatAwal: 89, ayatAkhir: 101 },
    { surah: "Al-Baqarah", ayatAwal: 102, ayatAkhir: 112 },
    { surah: "Al-Baqarah", ayatAwal: 113, ayatAkhir: 126 },
    { surah: "Al-Baqarah", ayatAwal: 127, ayatAkhir: 141 },
  ],
  2: [
    { surah: "Al-Baqarah", ayatAwal: 142, ayatAkhir: 153 },
    { surah: "Al-Baqarah", ayatAwal: 154, ayatAkhir: 169 },
    { surah: "Al-Baqarah", ayatAwal: 170, ayatAkhir: 181 },
    { surah: "Al-Baqarah", ayatAwal: 182, ayatAkhir: 190 },
    { surah: "Al-Baqarah", ayatAwal: 191, ayatAkhir: 202 },
    { surah: "Al-Baqarah", ayatAwal: 203, ayatAkhir: 215 },
    { surah: "Al-Baqarah", ayatAwal: 216, ayatAkhir: 224 },
    { surah: "Al-Baqarah", ayatAwal: 225, ayatAkhir: 233 },
    { surah: "Al-Baqarah", ayatAwal: 234, ayatAkhir: 245 },
    { surah: "Al-Baqarah", ayatAwal: 246, ayatAkhir: 252 },
  ],
  3: [
    { surah: "Al-Baqarah", ayatAwal: 253, ayatAkhir: 259 },
    { surah: "Al-Baqarah", ayatAwal: 260, ayatAkhir: 269 },
    { surah: "Al-Baqarah", ayatAwal: 270, ayatAkhir: 281 },
    { surah: "Al-Baqarah", ayatAwal: 282, ayatAkhir: 286 },
    { surah: "Ali 'Imran", ayatAwal: 1, ayatAkhir: 15 },
    { surah: "Ali 'Imran", ayatAwal: 16, ayatAkhir: 29 },
    { surah: "Ali 'Imran", ayatAwal: 30, ayatAkhir: 45 },
    { surah: "Ali 'Imran", ayatAwal: 46, ayatAkhir: 61 },
    { surah: "Ali 'Imran", ayatAwal: 62, ayatAkhir: 77 },
    { surah: "Ali 'Imran", ayatAwal: 78, ayatAkhir: 91 },
  ],
  4: [
    { surah: "Ali 'Imran", ayatAwal: 92, ayatAkhir: 108 },
    { surah: "Ali 'Imran", ayatAwal: 109, ayatAkhir: 121 },
    { surah: "Ali 'Imran", ayatAwal: 122, ayatAkhir: 140 },
    { surah: "Ali 'Imran", ayatAwal: 141, ayatAkhir: 153 },
    { surah: "Ali 'Imran", ayatAwal: 154, ayatAkhir: 165 },
    { surah: "Ali 'Imran", ayatAwal: 166, ayatAkhir: 180 },
    { surah: "Ali 'Imran", ayatAwal: 181, ayatAkhir: 194 },
    { surah: "Ali 'Imran - An-Nisa", ayatAwal: 195, ayatAkhir: "An-Nisa 06" },
    { surah: "An-Nisa", ayatAwal: 7, ayatAkhir: 14 },
    { surah: "An-Nisa", ayatAwal: 15, ayatAkhir: 23 },
  ],
  5: [
    { surah: "An-Nisa", ayatAwal: 24, ayatAkhir: 33 },
    { surah: "An-Nisa", ayatAwal: 34, ayatAkhir: 44 },
    { surah: "An-Nisa", ayatAwal: 45, ayatAkhir: 59 },
    { surah: "An-Nisa", ayatAwal: 60, ayatAkhir: 74 },
    { surah: "An-Nisa", ayatAwal: 75, ayatAkhir: 86 },
    { surah: "An-Nisa", ayatAwal: 87, ayatAkhir: 94 },
    { surah: "An-Nisa", ayatAwal: 95, ayatAkhir: 105 },
    { surah: "An-Nisa", ayatAwal: 106, ayatAkhir: 121 },
    { surah: "An-Nisa", ayatAwal: 122, ayatAkhir: 134 },
    { surah: "An-Nisa", ayatAwal: 135, ayatAkhir: 147 },
  ],
  6: [
    { surah: "An-Nisa", ayatAwal: 148, ayatAkhir: 162 },
    { surah: "An-Nisa", ayatAwal: 163, ayatAkhir: 175 },
    { surah: "An-Nisa - Al-Ma'idah", ayatAwal: 176, ayatAkhir: "Al-Ma'idah 05" },
    { surah: "Al-Ma'idah", ayatAwal: 6, ayatAkhir: 13 },
    { surah: "Al-Ma'idah", ayatAwal: 14, ayatAkhir: 23 },
    { surah: "Al-Ma'idah", ayatAwal: 24, ayatAkhir: 36 },
    { surah: "Al-Ma'idah", ayatAwal: 37, ayatAkhir: 45 },
    { surah: "Al-Ma'idah", ayatAwal: 46, ayatAkhir: 57 },
    { surah: "Al-Ma'idah", ayatAwal: 58, ayatAkhir: 70 },
    { surah: "Al-Ma'idah", ayatAwal: 71, ayatAkhir: 82 },
  ],
  7: [
    { surah: "Al-Ma'idah", ayatAwal: 83, ayatAkhir: 95 },
    { surah: "Al-Ma'idah", ayatAwal: 96, ayatAkhir: 108 },
    { surah: "Al-Ma'idah", ayatAwal: 109, ayatAkhir: 120 },
    { surah: "Al-An'am", ayatAwal: 1, ayatAkhir: 18 },
    { surah: "Al-An'am", ayatAwal: 19, ayatAkhir: 35 },
    { surah: "Al-An'am", ayatAwal: 36, ayatAkhir: 52 },
    { surah: "Al-An'am", ayatAwal: 53, ayatAkhir: 68 },
    { surah: "Al-An'am", ayatAwal: 69, ayatAkhir: 81 },
    { surah: "Al-An'am", ayatAwal: 82, ayatAkhir: 94 },
    { surah: "Al-An'am", ayatAwal: 95, ayatAkhir: 110 },
  ],
  8: [
    { surah: "Al-An'am", ayatAwal: 111, ayatAkhir: 124 },
    { surah: "Al-An'am", ayatAwal: 125, ayatAkhir: 137 },
    { surah: "Al-An'am", ayatAwal: 138, ayatAkhir: 146 },
    { surah: "Al-An'am", ayatAwal: 147, ayatAkhir: 157 },
    { surah: "Al-An'am - Al-A'raf", ayatAwal: 158, ayatAkhir: "Al-A'raf 11" },
    { surah: "Al-A'raf", ayatAwal: 12, ayatAkhir: 30 },
    { surah: "Al-A'raf", ayatAwal: 31, ayatAkhir: 43 },
    { surah: "Al-A'raf", ayatAwal: 44, ayatAkhir: 57 },
    { surah: "Al-A'raf", ayatAwal: 58, ayatAkhir: 73 },
    { surah: "Al-A'raf", ayatAwal: 74, ayatAkhir: 87 },
  ],
};

type Juz30Group = {
  label: string;
  members: string[];
};

const JUZ_30_GROUPS: Juz30Group[] = [
  { label: "An-Naba", members: ["An-Naba"] },
  { label: "An-Nazi'at", members: ["An-Nazi'at"] },
  { label: "'Abasa", members: ["'Abasa", "Abasa"] },
  { label: "At-Takwir", members: ["At-Takwir"] },
  { label: "Al-Infitar - Al-Mutaffifin", members: ["Al-Infitar", "Al-Mutaffifin"] },
  { label: "Al-Insyiqaq - Al-Buruj", members: ["Al-Insyiqaq", "Al-Inshiqaq", "Al-Buruj"] },
  { label: "At-Tariq - Al-Ghasyiyah", members: ["At-Tariq", "Al-A'la", "Al-Ghasyiyah", "Al-Ghashiyah"] },
  { label: "Al-Fajr - Al-Balad", members: ["Al-Fajr", "Al-Balad"] },
  { label: "Asy-Syams - Asy-Syarh", members: ["Asy-Syams", "Ash-Shams", "Al-Lail", "Ad-Duha", "Asy-Syarh", "Ash-Sharh", "Al-Insyirah"] },
  { label: "At-Tin - Al-Bayyinah", members: ["At-Tin", "Al-Alaq", "Al-'Alaq", "Al-Qadr", "Al-Bayyinah"] },
  { label: "Az-Zalzalah - At-Takasur", members: ["Az-Zalzalah", "Al-Adiyat", "Al-'Adiyat", "Al-Qari'ah", "At-Takasur", "At-Takatsur", "At-Takathur"] },
  { label: "Al-'Asr - Al-Kausar", members: ["Al-'Asr", "Al-Asr", "Al-Humazah", "Al-Fil", "Quraisy", "Quraysh", "Al-Ma'un", "Al-Kausar", "Al-Kautsar", "Al-Kawthar"] },
  { label: "Al-Kafirun - An-Nas", members: ["Al-Kafirun", "An-Nasr", "Al-Masad", "Al-Lahab", "Al-Ikhlas", "Al-Falaq", "An-Nas"] },
];

export function createEmptyTahfizhAssessment(juz = 30): TahfizhSurahAssessment {
  const firstSurah = getSurahsForJuz(juz)[0];

  return {
    surah: firstSurah?.name || "An-Naba",
    juz,
    ayatRange: firstSurah?.ayatRange,
    kelancaran: 100,
    lahnJali: 0,
    lahnKhofi: 0,
    waqaf: 0,
    salahSambung: 0,
    catatan: "",
  };
}

export function createCertificateAssessment(index = 0): TahfizhSurahAssessment {
  return { ...JUZ_30_CERTIFICATE_SEQUENCE[index] };
}

function buildCertificateTemplateSequence(juz: number, template: CertificateTemplateEntry[]) {
  return template.map((item, index) => ({
    surah: item.surah,
    juz,
    ayatAwal: item.ayatAwal,
    ayatAkhir: item.ayatAkhir,
    ayatRange: undefined,
    kelancaran: 100,
    lahnJali: 0,
    lahnKhofi: 0,
    waqaf: 0,
    salahSambung: 0,
    catatan: "",
    sequenceLabel: `Soal ${index + 1}`,
  }));
}

function buildFallbackCertificateSequence(juz: number, count = 10) {
  const surahs = getSurahsForJuz(juz);

  return Array.from({ length: count }, (_, index) => ({
    surah: surahs[index % Math.max(surahs.length, 1)]?.name || "",
    juz,
    ayatAwal: undefined,
    ayatAkhir: undefined,
    ayatRange: undefined,
    kelancaran: 100,
    lahnJali: 0,
    lahnKhofi: 0,
    waqaf: 0,
    salahSambung: 0,
    catatan: "",
    sequenceLabel: `Soal ${index + 1}`,
  }));
}

export function getCertificateSequenceForJuz(juz = 30): TahfizhSurahAssessment[] {
  const template = CERTIFICATE_TEMPLATE_BY_JUZ[juz];
  if (template) {
    return buildCertificateTemplateSequence(juz, template);
  }

  if (juz === 30) {
    return JUZ_30_CERTIFICATE_SEQUENCE.map((item) => ({ ...item }));
  }

  if (juz >= 1 && juz <= 26) {
    return buildFallbackCertificateSequence(juz);
  }

  return getSurahsForJuz(juz).map((item) => ({
    surah: item.name,
    juz,
    ayatAwal: undefined,
    ayatAkhir: undefined,
    ayatRange: undefined,
    kelancaran: 100,
    lahnJali: 0,
    lahnKhofi: 0,
    waqaf: 0,
    salahSambung: 0,
    catatan: "",
    sequenceLabel: item.name,
  }));
}

function getSurahLabelForCertificate(name: string, ayatRange?: string) {
  return ayatRange ? `${name} (ayat ${ayatRange})` : name;
}

type RawTahfizhAssessment = Record<string, unknown>;

export function toSafeNumber(value: unknown, fallback: number): number {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "string" && value.trim() === "") return fallback;

  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function readString(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function readOptionalString(value: unknown) {
  return typeof value === "string" ? value : undefined;
}

function hasAyatValue(value: unknown) {
  return value !== null && value !== undefined && String(value).trim() !== "";
}

function normalizeSurahKey(value: unknown) {
  return String(value || "")
    .toLowerCase()
    .replace(/\bs\.d\b/g, "-")
    .replace(/\s+-\s+/g, "-")
    .replace(/[''`]/g, "")
    .replace(/[^a-z0-9]+/g, "");
}

function getJuz30GroupLabel(surah: string) {
  const key = normalizeSurahKey(surah);
  const group = JUZ_30_GROUPS.find(
    (item) => normalizeSurahKey(item.label) === key || item.members.some((member) => normalizeSurahKey(member) === key)
  );

  return group?.label;
}

function getJuz30GroupOrder(label: string) {
  const index = JUZ_30_GROUPS.findIndex((item) => item.label === label);
  return index === -1 ? JUZ_30_GROUPS.length : index;
}

export function normalizeTahfizhPenaltyConfig(config?: unknown): TahfizhPenaltyConfig {
  const raw = config && typeof config === "object"
    ? config as Record<string, unknown>
    : {};

  return {
    lahnJali: toSafeNumber(
      raw.lahnJali ?? raw.penalti_lahn_jali,
      DEFAULT_TAHFIZH_PENALTY.lahnJali
    ),
    lahnKhofi: toSafeNumber(
      raw.lahnKhofi ?? raw.penalti_lahn_khofi,
      DEFAULT_TAHFIZH_PENALTY.lahnKhofi
    ),
    waqaf: toSafeNumber(
      raw.waqaf ?? raw.penalti_waqaf,
      DEFAULT_TAHFIZH_PENALTY.waqaf
    ),
    salahSambung: toSafeNumber(
      raw.salahSambung ?? raw.penalti_salah_sambung,
      DEFAULT_TAHFIZH_PENALTY.salahSambung
    ),
  };
}

export function normalizeTahfizhAssessment(
  entry: unknown,
  fallbackAssessment?: TahfizhSurahAssessment
): TahfizhSurahAssessment {
  const raw = (entry || {}) as RawTahfizhAssessment;
  const fallback =
    fallbackAssessment && typeof fallbackAssessment === "object"
      ? fallbackAssessment
      : {
          surah: "",
          juz: 30,
          kelancaran: 90,
          lahnJali: 0,
          lahnKhofi: 0,
          waqaf: 0,
          salahSambung: 0,
        };
  const juz = toSafeNumber(raw.juz, fallback.juz);
  const rawSurahValue = raw.surah ?? raw.namaSurat;
  const rawSurah = String(
    typeof rawSurahValue === "string" && rawSurahValue.trim()
      ? rawSurahValue
      : fallback.surah ?? ""
  );
  const ayatAwal = raw.ayatAwal ?? raw.ayat_awal ?? raw.ayat_mulai ?? fallback.ayatAwal;
  const ayatAkhir = raw.ayatAkhir ?? raw.ayat_akhir ?? fallback.ayatAkhir;
  const hasManualAyatRange = hasAyatValue(ayatAwal) || hasAyatValue(ayatAkhir);

  return {
    // Selalu prioritaskan teks asli dari guru, jangan dipaksa jadi nama grup
    surah: rawSurah.replace(/\s+s\.d\s+/gi, " - "),
    juz,
    ayatAwal: ayatAwal as number | string | undefined,
    ayatAkhir: ayatAkhir as number | string | undefined,
    ayatRange: hasManualAyatRange
      ? undefined
      : readOptionalString(raw.ayatRange ?? raw.ayat_range) ?? fallback.ayatRange,
    kelancaran: toSafeNumber(raw.kelancaran, fallback.kelancaran),
    lahnJali: toSafeNumber(raw.lahnJali ?? raw.lahn_jali, fallback.lahnJali || 0),
    lahnKhofi: toSafeNumber(raw.lahnKhofi ?? raw.lahn_khofi, fallback.lahnKhofi || 0),
    waqaf: toSafeNumber(raw.waqaf ?? raw.waqaf_ibtida, fallback.waqaf || 0),
    salahSambung: toSafeNumber(
      raw.salahSambung ?? raw.salah_sambung_ayat,
      fallback.salahSambung || 0
    ),
    catatan: readString(raw.catatan, fallback.catatan || ""),
    sequenceLabel: readOptionalString(raw.sequenceLabel) ?? fallback.sequenceLabel,
  };
}

export function aggregateTahfizhAssessmentsForDisplay(
  assessments: unknown[]
): TahfizhSurahAssessment[] {
  const normalized = assessments.map((assessment) =>
    normalizeTahfizhAssessment(assessment)
  );
  const grouped = new Map<string, { base: TahfizhSurahAssessment; kelancaranTotal: number; count: number; order: number }>();
  const passthrough: TahfizhSurahAssessment[] = [];

  normalized.forEach((assessment, index) => {
    if (Number(assessment.juz || 30) !== 30) {
      passthrough.push(assessment);
      return;
    }

    const label = getJuz30GroupLabel(assessment.surah);
    if (!label) {
      passthrough.push(assessment);
      return;
    }

    const existing = grouped.get(label);
    if (!existing) {
      grouped.set(label, {
        base: {
          ...assessment,
          surah: label,
          sequenceLabel: label,
          lahnJali: Number(assessment.lahnJali || 0),
          lahnKhofi: Number(assessment.lahnKhofi || 0),
          waqaf: Number(assessment.waqaf || 0),
          salahSambung: Number(assessment.salahSambung || 0),
          catatan: assessment.catatan || "",
        },
        kelancaranTotal: Number(assessment.kelancaran || 0),
        count: 1,
        order: getJuz30GroupOrder(label),
      });
      return;
    }

    existing.base.lahnJali += Number(assessment.lahnJali || 0);
    existing.base.lahnKhofi += Number(assessment.lahnKhofi || 0);
    existing.base.waqaf += Number(assessment.waqaf || 0);
    existing.base.salahSambung += Number(assessment.salahSambung || 0);
    existing.kelancaranTotal += Number(assessment.kelancaran || 0);
    existing.count += 1;
    existing.base.kelancaran = Math.round(existing.kelancaranTotal / existing.count);

    if (assessment.catatan) {
      existing.base.catatan = [existing.base.catatan, assessment.catatan].filter(Boolean).join("; ");
    }
  });

  return [
    ...passthrough.filter((item) => Number(item.juz || 30) !== 30),
    ...[...grouped.values()]
      .sort((a, b) => a.order - b.order)
      .map((item) => item.base),
    ...passthrough.filter((item) => Number(item.juz || 30) === 30),
  ].sort((a, b) => {
    if (Number(a.juz || 30) !== Number(b.juz || 30)) return Number(b.juz || 30) - Number(a.juz || 30);
    if (Number(a.juz || 30) === 30) return getJuz30GroupOrder(a.surah) - getJuz30GroupOrder(b.surah);
    return 0;
  });
}

export function toLegacyTahfizhEntry(entry: TahfizhSurahAssessment) {
  return {
    surah: entry.surah,
    juz: entry.juz,
    lahn_jali: entry.lahnJali,
    lahn_khofi: entry.lahnKhofi,
    kelancaran: entry.kelancaran,
    waqaf_ibtida: entry.waqaf,
    salah_sambung_ayat: entry.salahSambung,
    ayat_awal: entry.ayatAwal,
    ayat_akhir: entry.ayatAkhir,
    ayat_range: entry.ayatRange,
    catatan: entry.catatan,
    sequenceLabel: entry.sequenceLabel,
  };
}

export function convertToTahfizhAssessment(entry: unknown): TahfizhSurahAssessment {
  return normalizeTahfizhAssessment(entry);
}

export function calculateTahfizhSurahScore(
  assessment: TahfizhSurahAssessment,
  config: TahfizhPenaltyConfig = DEFAULT_TAHFIZH_PENALTY
): number {
  const normalized = normalizeTahfizhAssessment(assessment);
  const normalizedConfig = normalizeTahfizhPenaltyConfig(config);
  const nilai =
    normalized.kelancaran -
    normalized.lahnJali * normalizedConfig.lahnJali -
    normalized.lahnKhofi * normalizedConfig.lahnKhofi -
    normalized.waqaf * normalizedConfig.waqaf -
    normalized.salahSambung * normalizedConfig.salahSambung;

  return Math.round(Math.max(0, Math.min(100, nilai)));
}

export function getTahfizhAutoFailState(
  assessments: TahfizhSurahAssessment[],
  configOrThreshold?: TahfizhAutoFailConfig | number
): TahfizhAutoFailState {
  let totalBlockingErrors = 0;
  let totalLahnJali = 0;
  let totalSalahSambung = 0;
  const legacyCombinedThreshold = typeof configOrThreshold === "number" ? configOrThreshold : configOrThreshold ? undefined : 10;
  const config = typeof configOrThreshold === "object" ? configOrThreshold : undefined;

  if (config?.ignoreMaxErrors) {
    assessments.forEach((item) => {
      totalLahnJali += Number(item.lahnJali || 0);
      totalSalahSambung += Number(item.salahSambung || 0);
    });

    return {
      isFailed: false,
      totalBlockingErrors: totalLahnJali + totalSalahSambung,
      totalLahnJali,
      totalSalahSambung,
    };
  }

  for (let index = 0; index < assessments.length; index += 1) {
    const item = assessments[index];
    totalLahnJali += Number(item.lahnJali || 0);
    totalSalahSambung += Number(item.salahSambung || 0);
    totalBlockingErrors = totalLahnJali + totalSalahSambung;

    if (config) {
      if (totalLahnJali >= config.lahnJaliMax) {
        return {
          isFailed: true,
          totalBlockingErrors,
          totalLahnJali,
          totalSalahSambung,
          failedAtIndex: index,
          failedAtSurah: item.surah,
          failedReason: "Lahn Jali",
          log: `Batas Lahn Jali ${config.lahnJaliMax} tercapai pada soal ke-${index + 1}: ${item.surah}.`,
        };
      }

      if (totalSalahSambung >= config.salahSambungMax) {
        return {
          isFailed: true,
          totalBlockingErrors,
          totalLahnJali,
          totalSalahSambung,
          failedAtIndex: index,
          failedAtSurah: item.surah,
          failedReason: "Salah Sambung",
          log: `Batas Salah Sambung ${config.salahSambungMax} tercapai pada soal ke-${index + 1}: ${item.surah}.`,
        };
      }

      continue;
    }

    if (legacyCombinedThreshold && totalBlockingErrors >= legacyCombinedThreshold) {
      return {
        isFailed: true,
        totalBlockingErrors,
        totalLahnJali,
        totalSalahSambung,
        failedAtIndex: index,
        failedAtSurah: item.surah,
        failedReason: "Lahn Jali + Salah Sambung",
        log: `Kesalahan ke-${legacyCombinedThreshold} tercapai pada soal ke-${index + 1}: ${item.surah}.`,
      };
    }
  }

  return {
    isFailed: false,
    totalBlockingErrors,
    totalLahnJali,
    totalSalahSambung,
  };
}

export function calculateTahfizhSummary(
  assessments: TahfizhSurahAssessment[],
  config: TahfizhPenaltyConfig = DEFAULT_TAHFIZH_PENALTY
): TahfizhJuzSummary[] {
  const grouped = new Map<number, TahfizhSurahAssessment[]>();
  const normalizedConfig = normalizeTahfizhPenaltyConfig(config);

  aggregateTahfizhAssessmentsForDisplay(assessments).forEach((assessment) => {
    const juz = Number(assessment.juz || 30);
    grouped.set(juz, [...(grouped.get(juz) || []), assessment]);
  });

  return [...grouped.entries()]
    .sort(([a], [b]) => a - b)
    .map(([juz, items]) => {
      const totalLahnJali = items.reduce((sum, item) => sum + Number(item.lahnJali || 0), 0);
      const totalLahnKhofi = items.reduce((sum, item) => sum + Number(item.lahnKhofi || 0), 0);
      const totalWaqaf = items.reduce((sum, item) => sum + Number(item.waqaf || 0), 0);
      const totalSalahSambung = items.reduce((sum, item) => sum + Number(item.salahSambung || 0), 0);
      const rataKelancaran = Math.round(
        items.reduce((sum, item) => sum + Number(item.kelancaran || 0), 0) / items.length
      );
      const nilaiJuz = Math.round(
        items.reduce((sum, item) => sum + calculateTahfizhSurahScore(item, normalizedConfig), 0) / items.length
      );

      return {
        juz,
        totalLahnJali,
        totalLahnKhofi,
        totalWaqaf,
        totalSalahSambung,
        rataKelancaran,
        nilaiJuz,
        jumlahSoal: items.length,
      };
    });
}

export function calculateTahfizhFinalScore(summaries: TahfizhJuzSummary[]): number {
  if (!summaries.length) return 0;

  const validScores = summaries
    .map((summary) => toSafeNumber(summary.nilaiJuz, Number.NaN))
    .filter(Number.isFinite);

  if (!validScores.length) return 0;
  return Math.round(validScores.reduce((sum, score) => sum + score, 0) / validScores.length);
}

function calculateJuzResults(
  assessments: TahfizhSurahAssessment[],
  config: TahfizhPenaltyConfig
): TahfizhJuzResult[] {
  const groupedAssessments = aggregateTahfizhAssessmentsForDisplay(assessments);
  const summaries = calculateTahfizhSummary(groupedAssessments, config);

  return summaries.map((summary) => {
    const surahs = groupedAssessments.filter((item) => Number(item.juz || 30) === summary.juz);
    const nilaiPerSurah = surahs.map((surah) => calculateTahfizhSurahScore(surah, config));

    return {
      ...summary,
      surahs,
      nilaiPerSurah,
      rataRataJuz: summary.nilaiJuz,
    };
  });
}

function getPredikatAndGrade(
  nilai: number,
  autoFail: TahfizhAutoFailState,
  manualStopReason?: string
): { predikat: string; grade: string; status: TahfizhStatus; statusLabel: string } {
  if (autoFail.isFailed || manualStopReason?.trim()) {
    return {
      predikat: "Rosib",
      grade: "D",
      status: "Tidak Lulus",
      statusLabel: "Ujian Tahfizh Diulangi / Gagal",
    };
  }

  const grading = getStandardExamGrading(nilai);
  return { ...grading, statusLabel: grading.status };
}

export function calculateTahfizhExamResult(
  assessments: TahfizhSurahAssessment[],
  mode: TahfizhExamMode = "Reguler",
  config: TahfizhPenaltyConfig = DEFAULT_TAHFIZH_PENALTY,
  manualStopReason = "",
  ignoreAutoFail = false,
  autoFailConfig?: TahfizhAutoFailConfig
): TahfizhExamResult {
  if (!assessments.length) {
    return {
      mode,
      nilaiPerJuz: [],
      summaries: [],
      nilaiAkhir: 0,
      rataRataAkhir: 0,
      predikat: "Rosib",
      status: "Tidak Lulus",
      grade: "D",
      statusLabel: "Tidak Lulus",
      autoFail: { isFailed: false, totalBlockingErrors: 0 },
    };
  }

  const normalized = aggregateTahfizhAssessmentsForDisplay(assessments);
  const normalizedConfig = normalizeTahfizhPenaltyConfig(config);
  const nilaiPerJuz = calculateJuzResults(normalized, normalizedConfig);
  const summaries = calculateTahfizhSummary(normalized, normalizedConfig);
  const rataRataAkhir = calculateTahfizhFinalScore(summaries);
  const autoFail =
    mode === "Sertifikat" && !ignoreAutoFail
      ? getTahfizhAutoFailState(normalized, autoFailConfig)
      : { ...getTahfizhAutoFailState(normalized, autoFailConfig), isFailed: false };
  const finalState = getPredikatAndGrade(rataRataAkhir, autoFail, manualStopReason);

  return {
    mode,
    nilaiPerJuz,
    summaries,
    nilaiAkhir: rataRataAkhir,
    rataRataAkhir,
    ...finalState,
    autoFail,
  };
}

export function normalizeTahfizhPayload(
  input: NormalizeTahfizhPayloadInput
): NormalizedTahfizhPayload {
  const existingAspek =
    input.existingNilaiAspek && typeof input.existingNilaiAspek === "object"
      ? input.existingNilaiAspek
      : {};
  const incomingAspek =
    input.nilaiAspek && typeof input.nilaiAspek === "object"
      ? input.nilaiAspek
      : {};
  const mergedAspek = { ...existingAspek, ...incomingAspek };
  const existingEntries = Array.isArray(existingAspek.surahEntries)
    ? existingAspek.surahEntries.map((entry) => normalizeTahfizhAssessment(entry))
    : [];
  const incomingEntries =
    input.entries && input.entries.length > 0
      ? input.entries
      : Array.isArray(incomingAspek.surahEntries) && incomingAspek.surahEntries.length > 0
        ? incomingAspek.surahEntries
        : existingEntries;
  const tahfizhMode =
    input.tahfizhMode ||
    (mergedAspek.tahfizhMode as TahfizhExamMode | undefined) ||
    "Reguler";

  const normalizedEntries = incomingEntries.map((entry, index) =>
    normalizeTahfizhAssessment(entry, existingEntries[index])
  );

  const assessments =
    tahfizhMode === "Sertifikat"
      ? aggregateTahfizhAssessmentsForDisplay(normalizedEntries)
      : normalizedEntries;
  const config = normalizeTahfizhPenaltyConfig(input.config ?? mergedAspek.config);
  const manualStopReason =
    input.manualStopReason ??
    (typeof mergedAspek.manualStopReason === "string" ? mergedAspek.manualStopReason : "");
  const autoFailConfig =
    input.autoFailConfig ??
    (mergedAspek.autoFailConfig as TahfizhAutoFailConfig | undefined);
  const result = calculateTahfizhExamResult(
    assessments,
    tahfizhMode,
    config,
    manualStopReason,
    input.ignoreAutoFail ?? false,
    autoFailConfig
  );
  const nilaiAspek: Record<string, unknown> = {
    ...mergedAspek,
    surahEntries: assessments.map(toLegacyTahfizhEntry),
    tahfizhMode,
    reportType:
      (mergedAspek.reportType as string | undefined) ||
      (tahfizhMode === "Sertifikat" ? "summary" : "detail"),
    rumus: "baru",
    config,
    manualStopReason,
    autoFailConfig,
    summaries: result.summaries,
    nilaiPerJuz: result.nilaiPerJuz,
    autoFailLog: result.autoFail.log || mergedAspek.autoFailLog || "",
    statusLabel: result.statusLabel,
    predikat: result.predikat,
  };

  return {
    assessments,
    nilaiAspek,
    result,
    nilaiAkhir: result.nilaiAkhir,
    status: result.status,
    grade: result.grade,
    predikat: result.predikat,
  };
}

export function validateTahfizhAssessment(
  assessment: TahfizhSurahAssessment
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!assessment.surah?.trim()) errors.push("Nama surat wajib diisi");
  if (!Number.isFinite(Number(assessment.juz)) || Number(assessment.juz) < 1 || Number(assessment.juz) > 30) {
    errors.push("Juz harus antara 1-30");
  }
  if (Number(assessment.kelancaran) < 0 || Number(assessment.kelancaran) > 100) {
    errors.push("Kelancaran harus antara 0-100");
  }
  if (Number(assessment.lahnJali) < 0) errors.push("Lahn Jali tidak boleh negatif");
  if (Number(assessment.lahnKhofi) < 0) errors.push("Lahn Khofi tidak boleh negatif");
  if (Number(assessment.waqaf) < 0) errors.push("Waqaf tidak boleh negatif");
  if (Number(assessment.salahSambung) < 0) errors.push("Salah Sambung tidak boleh negatif");

  return {
    valid: errors.length === 0,
    errors,
  };
}
