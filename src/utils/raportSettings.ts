import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { RaportHeader } from "@/utils/raportPdf";

const RAPORT_SETTINGS_ID = "raport-identity";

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
