import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { RaportHeader } from "@/utils/raportPdf";

const RAPORT_SETTINGS_ID = "raport-identity";
export const RAPORT_PERIOD_DATES_SETTINGS_ID = "raport-period-dates-v1";

export interface ActiveRaportPeriod {
  academicSemesterId: string;
  academicYearId: string;
  academicYearName: string;
  semesterNumber: number;
  semesterName: string;
  label: string;
}

export interface RaportPeriodDateEntry {
  date: string;
  academicSemesterId: string;
  academicYearId?: string | null;
  periodLabel?: string;
  updatedAt?: string;
}

export type RaportPeriodDatesMap = Record<string, RaportPeriodDateEntry>;

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDateString(value: unknown): value is string {
  return typeof value === "string" && ISO_DATE_RE.test(value.trim());
}

export function formatIndonesianRaportDate(isoDate: string): string {
  if (!isIsoDateString(isoDate)) return isoDate;
  const [year, month, day] = isoDate.trim().split("-").map(Number);
  const localDate = new Date(year, month - 1, day);
  if (Number.isNaN(localDate.getTime())) return isoDate;
  return localDate.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function normalizeRaportPeriodDates(value: unknown): RaportPeriodDatesMap {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const rawObject = value as Record<string, unknown>;
  const rawMap =
    rawObject.datesBySemesterId &&
    typeof rawObject.datesBySemesterId === "object" &&
    !Array.isArray(rawObject.datesBySemesterId)
      ? (rawObject.datesBySemesterId as Record<string, unknown>)
      : rawObject;

  const result: RaportPeriodDatesMap = {};
  for (const [semesterId, rawEntry] of Object.entries(rawMap)) {
    if (!semesterId || !rawEntry || typeof rawEntry !== "object" || Array.isArray(rawEntry)) {
      continue;
    }
    const entry = rawEntry as Record<string, unknown>;
    if (!isIsoDateString(entry.date)) continue;
    result[semesterId] = {
      date: entry.date.trim(),
      academicSemesterId:
        typeof entry.academicSemesterId === "string" && entry.academicSemesterId
          ? entry.academicSemesterId
          : semesterId,
      academicYearId: typeof entry.academicYearId === "string" ? entry.academicYearId : null,
      periodLabel: typeof entry.periodLabel === "string" ? entry.periodLabel : undefined,
      updatedAt: typeof entry.updatedAt === "string" ? entry.updatedAt : undefined,
    };
  }
  return result;
}

export function resolveRaportDateForExam(
  ujian: { academic_semester_id?: string | null; tanggal?: string | null } | null | undefined,
  periodDates?: RaportPeriodDatesMap | null,
  fallbackDate?: string,
  globalFixedDate?: string | null,
): string {
  const semesterId = ujian?.academic_semester_id;
  const periodEntry = semesterId && periodDates ? periodDates[semesterId] : undefined;
  if (periodEntry && isIsoDateString(periodEntry.date)) {
    return periodEntry.date.trim();
  }
  if (isIsoDateString(globalFixedDate)) {
    return globalFixedDate.trim();
  }
  if (typeof ujian?.tanggal === "string" && ujian.tanggal.trim()) {
    return ujian.tanggal.trim();
  }
  return fallbackDate || new Date().toISOString().split("T")[0];
}

export async function loadActiveRaportPeriod(): Promise<ActiveRaportPeriod | null> {
  const { data, error } = await supabase
    .from("academic_semesters")
    .select("id, academic_year_id, semester_number, name, academic_years(name)")
    .eq("is_active", true)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const yearRel = data.academic_years as { name?: string } | { name?: string }[] | null;
  const academicYearName = (Array.isArray(yearRel) ? yearRel[0]?.name : yearRel?.name) || "";
  const label = academicYearName
    ? `${academicYearName} · Semester ${data.name}`
    : `Semester ${data.name}`;

  return {
    academicSemesterId: data.id,
    academicYearId: data.academic_year_id,
    academicYearName,
    semesterNumber: data.semester_number,
    semesterName: data.name,
    label,
  };
}

export async function loadGlobalRaportPeriodDates(): Promise<RaportPeriodDatesMap> {
  const { data, error } = await supabase
    .from("app_settings")
    .select("value")
    .eq("id", RAPORT_PERIOD_DATES_SETTINGS_ID)
    .maybeSingle();

  if (error) throw error;
  return normalizeRaportPeriodDates(data?.value);
}

export async function saveGlobalRaportPeriodDate(
  period: ActiveRaportPeriod,
  date: string,
): Promise<RaportPeriodDatesMap> {
  const cleanedDate = date.trim();
  if (!period.academicSemesterId) {
    throw new Error("Periode semester aktif belum ditemukan.");
  }
  if (!isIsoDateString(cleanedDate)) {
    throw new Error("Format tanggal raport tidak valid.");
  }

  const current = await loadGlobalRaportPeriodDates();
  const next: RaportPeriodDatesMap = {
    ...current,
    [period.academicSemesterId]: {
      date: cleanedDate,
      academicSemesterId: period.academicSemesterId,
      academicYearId: period.academicYearId,
      periodLabel: period.label,
      updatedAt: new Date().toISOString(),
    },
  };

  const { data: userData } = await supabase.auth.getUser();
  const { error } = await supabase.from("app_settings").upsert({
    id: RAPORT_PERIOD_DATES_SETTINGS_ID,
    value: { datesBySemesterId: next } as unknown as Json,
    updated_by: userData.user?.id || null,
  });

  if (error) throw error;
  return next;
}

export const DEFAULT_RAPORT_HEADER: RaportHeader = {
  schoolName: "SDIT Luqmanul Hakim",
  programName: "Program Tahfizh & Tahsin Al-Qur'an",
  address:
    "Jl. Jati No.4, Tj. Selamat, Kec. Sunggal, Kabupaten Deli Serdang, Sumatera Utara 20351",
  headmaster: "Amrullah Rozy Dalimunthe, S.Si",
  headmasterTitle: "Kepala Sekolah",
  nip: "-",
  city: "Sei Mencirim", // Diubah dari Sunggal
  examinerTitle: "Guru Tahfizh",
  fixedDate: "2026-12-19", // Default 19 Desember 2026
};

export function normalizeRaportHeader(value?: Partial<RaportHeader> | null): RaportHeader {
  return {
    ...DEFAULT_RAPORT_HEADER,
    ...(value && typeof value === "object" ? value : {}),
    city: value?.city?.trim() || DEFAULT_RAPORT_HEADER.city,
    fixedDate:
      value?.fixedDate !== undefined
        ? value.fixedDate
        : DEFAULT_RAPORT_HEADER.fixedDate,
  };
}

export async function loadGlobalRaportHeader(): Promise<RaportHeader> {
  const { data, error } = await supabase
    .from("app_settings")
    .select("value")
    .eq("id", RAPORT_SETTINGS_ID)
    .maybeSingle();

  if (error) throw error;

  return normalizeRaportHeader(
    (data?.value && typeof data.value === "object" ? data.value : null) as Partial<RaportHeader> | null
  );
}

export async function saveGlobalRaportHeader(header: RaportHeader) {
  const { data: userData } = await supabase.auth.getUser();
  const { error } = await supabase.from("app_settings").upsert({
    id: RAPORT_SETTINGS_ID,
    value: normalizeRaportHeader(header) as unknown as Json,
    updated_by: userData.user?.id || null,
  });

  if (error) throw error;
}
