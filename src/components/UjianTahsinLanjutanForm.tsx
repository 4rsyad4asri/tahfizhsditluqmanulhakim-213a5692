import { useState, useEffect } from "react";
import { ArrowLeft, Plus, Trash2, Info, Settings2, Calendar, Clock, Save } from "lucide-react";
import { MobileErrorCounter } from "@/components/MobileErrorCounter";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  TahsinLanjutanEntry,
  TahsinPenaltyConfig,
  WaqafSymbolTest,
  DEFAULT_TAHSIN_LANJUTAN_CONFIG,
  WAQAF_SYMBOLS,
  createEmptyTahsinLanjutanEntry,
  createEmptyWaqafTest,
  calculateNilaiTahsinLanjutan,
  calculateTahsinLanjutanResult,
} from "@/data/tahsinScoring";
import { supabase } from "@/integrations/supabase/client";
import { useAuthContext } from "@/contexts/AuthContext";
import { toast } from "sonner";

const KELANCARAN_OPTIONS = [
  { value: 100, label: "Sangat Lancar (100)" },
  { value: 90, label: "Lancar (90)" },
  { value: 80, label: "Cukup Lancar (80)" },
  { value: 70, label: "Kurang Lancar (70)" },
  { value: 60, label: "Tidak Lancar (60)" },
];

// 📖 Cadangan Default (jika database belum pernah disimpan melalui tombol web):
export const DEFAULT_SOAL_LANJUTAN = [
  { surah: "QS Maryam", ayat: "59-64" },
  { surah: "QS Al-Kahfi", ayat: "35-38" },
  { surah: "QS Al-Mu'minun", ayat: "1-7" },
  { surah: "QS Asy-Syu'ara", ayat: "1-7" },
  { surah: "QS An-Naml", ayat: "27-32" },
];

interface Props {
  onSubmit: (data: {
    entries: TahsinLanjutanEntry[];
    config: TahsinPenaltyConfig;
    penaltiWaqaf: number;
    waqafTest: WaqafSymbolTest;
    catatan_guru: string;
    nilaiAkhir: number;
    status: "Lulus" | "Tidak Lulus";
    grade: string;
    predikat: string;
    tanggal: string;
    waktu: string;
  }) => void;
  onCancel: () => void;
  isPending: boolean;
}

export default function UjianTahsinLanjutanForm({
  onSubmit,
  onCancel,
  isPending,
}: Props) {
  const { isAdmin } = useAuthContext();

  const [defaultKelancaran, setDefaultKelancaran] = useState<number>(100);
  const [adminKelancaranInput, setAdminKelancaranInput] = useState<string>("100");
  const [isSavingDefault, setIsSavingDefault] = useState(false);
  const [isSavingSoal, setIsSavingSoal] = useState(false);

  const [entries, setEntries] = useState<TahsinLanjutanEntry[]>(
    DEFAULT_SOAL_LANJUTAN.map((soal) => ({
      ...createEmptyTahsinLanjutanEntry(),
      surah: soal.surah,
      ayat: soal.ayat,
      kelancaran: 100,
    }))
  );

  const [config, setConfig] = useState<TahsinPenaltyConfig>({
    ...DEFAULT_TAHSIN_LANJUTAN_CONFIG,
  });

  const [penaltiWaqaf, setPenaltiWaqaf] = useState(2);
  const [showConfig, setShowConfig] = useState(false);
  const [waqafTest, setWaqafTest] = useState<WaqafSymbolTest>(
    createEmptyWaqafTest()
  );
  const [catatanGuru, setCatatanGuru] = useState("");

  const now = new Date();
  const [tanggal, setTanggal] = useState(now.toISOString().split("T")[0]);
  const [waktu, setWaktu] = useState(now.toTimeString().slice(0, 5));

  // Ambil pengaturan sistem (Default Kelancaran & Default Soal) dari database
  useEffect(() => {
    let isMounted = true;
    async function loadSettings() {
      try {
        const { data, error } = await supabase
          .from("app_settings")
          .select("id, value")
          .in("id", [
            "tahsin-lanjutan-default-kelancaran",
            "tahsin-lanjutan-default-soal",
          ]);

        if (error) {
          console.error("Gagal membaca pengaturan sistem:", error);
          return;
        }

        if (data && isMounted) {
          // 1. Baca Default Kelancaran
          let normalizedKelancaran = 100;
          const kelancaranSetting = data.find(
            (s) => s.id === "tahsin-lanjutan-default-kelancaran"
          );
          if (kelancaranSetting?.value) {
            const rawVal =
              (kelancaranSetting.value as any)?.default_kelancaran ??
              kelancaranSetting.value;
            const numeric =
              typeof rawVal === "number"
                ? rawVal
                : parseInt(String(rawVal ?? ""), 10);
            normalizedKelancaran = !Number.isNaN(numeric)
              ? Math.min(100, Math.max(60, Math.round(numeric)))
              : 100;

            setDefaultKelancaran(normalizedKelancaran);
            setAdminKelancaranInput(String(normalizedKelancaran));
          }

          // 2. Baca Default Soal (Surat & Ayat)
          const soalSetting = data.find(
            (s) => s.id === "tahsin-lanjutan-default-soal"
          );
          const rawSoal = (soalSetting?.value as any)?.soal;
          const loadedSoal: { surah: string; ayat: string }[] =
            Array.isArray(rawSoal) && rawSoal.length > 0
              ? rawSoal
              : DEFAULT_SOAL_LANJUTAN;

          // Terapkan ke state form
          setEntries(
            loadedSoal.map((soal) => ({
              ...createEmptyTahsinLanjutanEntry(),
              surah: soal.surah,
              ayat: soal.ayat,
              kelancaran: normalizedKelancaran,
            }))
          );
        }
      } catch (err) {
        console.error("Error loading settings:", err);
      }
    }

    loadSettings();
    return () => {
      isMounted = false;
    };
  }, []);

  // Simpan nilai default kelancaran sistem (Khusus Admin)
  const handleSaveDefaultKelancaran = async () => {
    const parsed = parseInt(adminKelancaranInput, 10);
    if (isNaN(parsed) || parsed < 60 || parsed > 100) {
      toast.error("Nilai default kelancaran harus antara 60 dan 100");
      return;
    }

    setIsSavingDefault(true);
    try {
      const { error } = await supabase.from("app_settings").upsert({
        id: "tahsin-lanjutan-default-kelancaran",
        value: { default_kelancaran: parsed },
        updated_at: new Date().toISOString(),
      });

      if (error) throw error;

      setDefaultKelancaran(parsed);
      setEntries((prev) =>
        prev.map((item) => ({
          ...item,
          kelancaran: parsed,
        }))
      );
      toast.success(`Default kelancaran ${parsed} berhasil disimpan ke sistem`);
    } catch (err: any) {
      toast.error(
        "Gagal menyimpan default kelancaran: " + (err.message || "Error")
      );
    } finally {
      setIsSavingDefault(false);
    }
  };

  // Simpan daftar surat & ayat saat ini sebagai default sistem (Khusus Admin)
  const handleSaveDefaultSoal = async () => {
    setIsSavingSoal(true);
    try {
      const soalToSave = entries.map((item) => ({
        surah: item.surah.trim(),
        ayat: item.ayat.trim(),
      }));

      const { error } = await supabase.from("app_settings").upsert({
        id: "tahsin-lanjutan-default-soal",
        value: { soal: soalToSave },
        updated_at: new Date().toISOString(),
      });

      if (error) throw error;

      toast.success(
        `Berhasil menyimpan ${soalToSave.length} baris soal sebagai default sistem!`
      );
    } catch (err: any) {
      toast.error(
        "Gagal menyimpan default soal: " + (err.message || "Error")
      );
    } finally {
      setIsSavingSoal(false);
    }
  };

  const updateEntry = (
    index: number,
    field: keyof TahsinLanjutanEntry,
    value: any
  ) => {
    const updated = [...entries];
    updated[index] = { ...updated[index], [field]: value };
    setEntries(updated);
  };

  const addEntry = () => {
    setEntries([
      ...entries,
      {
        ...createEmptyTahsinLanjutanEntry(),
        kelancaran: defaultKelancaran,
      },
    ]);
  };

  const removeEntry = (index: number) => {
    if (entries.length <= 1) return;
    setEntries(entries.filter((_, i) => i !== index));
  };

  const result = calculateTahsinLanjutanResult(
    entries,
    config,
    penaltiWaqaf,
    waqafTest
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    onSubmit({
      entries,
      config,
      penaltiWaqaf,
      waqafTest,
      catatan_guru: catatanGuru,
      nilaiAkhir: result.nilaiAkhir,
      status: result.status,
      grade: result.grade,
      predikat: result.predikat,
      tanggal,
      waktu,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali
        </button>

        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary">
          Tahsin Lanjutan (Al-Qur'an)
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="flex items-center gap-1 text-xs font-medium text-muted-foreground mb-1">
            <Calendar className="w-3.5 h-3.5" /> Tanggal Ujian
          </label>
          <input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div>
          <label className="flex items-center gap-1 text-xs font-medium text-muted-foreground mb-1">
            <Clock className="w-3.5 h-3.5" /> Waktu Ujian
          </label>
          <input
            type="time"
            value={waktu}
            onChange={(e) => setWaktu(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </div>

      <div className="p-4 max-sm:p-3 rounded-lg border border-border bg-muted/40 space-y-3">
        <div className="flex items-center justify-between">
          <h5 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            Rumus & Penalti Penilaian
          </h5>
          <button
            type="button"
            onClick={() => setShowConfig(!showConfig)}
            className="text-xs text-primary hover:underline flex items-center gap-1"
          >
            <Settings2 className="w-3.5 h-3.5" />
            {showConfig ? "Tutup Pengaturan" : "Ubah Bobot Penalti"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="p-2.5 rounded-md bg-destructive/10 border border-destructive/20 text-xs">
            <span className="font-semibold text-destructive block mb-0.5">
              Lahn Jali
            </span>
            <span className="text-muted-foreground">
              -{config.penalti_lahn_jali} poin per kesalahan
            </span>
          </div>

          <div className="p-2.5 rounded-md bg-warning/10 border border-warning/20 text-xs">
            <span className="font-semibold text-warning block mb-0.5">
              Lahn Khofi
            </span>
            <span className="text-muted-foreground">
              -{config.penalti_lahn_khofi} poin per kesalahan
            </span>
          </div>

          <div className="p-2.5 rounded-md bg-primary/10 border border-primary/20 text-xs">
            <div className="flex items-center justify-between mb-0.5">
              <span className="font-semibold text-primary">Default Kelancaran</span>
              <span className="px-1.5 py-0.2 text-[10px] font-bold rounded bg-primary/20 text-primary">
                {defaultKelancaran}
              </span>
            </div>
            {isAdmin ? (
              <div className="mt-1">
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={60}
                    max={100}
                    value={adminKelancaranInput}
                    onChange={(e) => setAdminKelancaranInput(e.target.value)}
                    placeholder="100"
                    className="w-16 h-7 px-2 text-xs font-bold text-center rounded border border-input bg-background text-foreground focus:ring-1 focus:ring-primary"
                    title="Nilai default kelancaran untuk seluruh guru"
                  />
                  <button
                    type="button"
                    onClick={handleSaveDefaultKelancaran}
                    disabled={isSavingDefault}
                    className="flex-1 h-7 px-2 text-[11px] font-medium rounded bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
                  >
                    {isSavingDefault ? "..." : "Simpan Default"}
                  </button>
                </div>
                <p className="text-[9px] text-muted-foreground mt-1">
                  *Admin: tersimpan ke database & berlaku ke semua akun guru
                </p>
              </div>
            ) : (
              <p className="text-[10px] text-primary/80 mt-1 font-medium">
                Diatur oleh Admin: {defaultKelancaran}
              </p>
            )}
          </div>
        </div>

        {showConfig && (
          <div className="p-3 rounded-md bg-background border border-border space-y-3">
            <p className="text-xs font-medium text-foreground">
              Konfigurasi Penalti Ujian Ini:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Penalti Lahn Jali (poin)
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={config.penalti_lahn_jali}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      penalti_lahn_jali: parseInt(e.target.value) || 2,
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-md border border-input bg-background text-foreground text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Penalti Lahn Khofi (poin)
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={5}
                  step={0.5}
                  value={config.penalti_lahn_khofi}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      penalti_lahn_khofi: parseFloat(e.target.value) || 1,
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-md border border-input bg-background text-foreground text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Penalti Waqaf & Ibtida (poin)
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={penaltiWaqaf}
                  onChange={(e) =>
                    setPenaltiWaqaf(parseInt(e.target.value) || 2)
                  }
                  className="w-full px-3 py-1.5 rounded-md border border-input bg-background text-foreground text-sm"
                />
              </div>
            </div>
          </div>
        )}

        <div className="hidden sm:block rounded-md bg-accent/50 border border-border p-3 space-y-1">
          <p className="text-xs font-semibold text-foreground">
            Rumus Nilai Per Surat (Tahsin Lanjutan):
          </p>
          <p className="text-xs text-muted-foreground font-mono bg-background/80 px-2 py-1 rounded">
            Nilai per baris = Kelancaran - (LJ x {config.penalti_lahn_jali}) - (LK x{" "}
            {config.penalti_lahn_khofi}) - (Waqaf x {penaltiWaqaf})
          </p>
          <p className="text-xs font-semibold text-primary font-mono bg-background/80 px-2 py-1 rounded">
            Nilai akhir = Kelancaran - ({config.penalti_lahn_jali} x LJ) - ({config.penalti_lahn_khofi} x LK) - ({penaltiWaqaf} x Waqaf & Ibtida)
          </p>
        </div>
        <details className="sm:hidden rounded-md bg-accent/50 border border-border p-3">
          <summary className="cursor-pointer text-xs font-semibold text-foreground">
            Lihat rumus nilai per surat
          </summary>
          <div className="mt-2 space-y-1">
            <p className="text-xs text-muted-foreground font-mono bg-background/80 px-2 py-1 rounded">
              Nilai per baris = Kelancaran - (LJ x {config.penalti_lahn_jali}) - (LK x {" "}
              {config.penalti_lahn_khofi}) - (Waqaf x {penaltiWaqaf})
            </p>
            <p className="text-xs font-semibold text-primary font-mono bg-background/80 px-2 py-1 rounded">
              Nilai akhir = Kelancaran - ({config.penalti_lahn_jali} x LJ) - ({config.penalti_lahn_khofi} x LK) - ({penaltiWaqaf} x Waqaf & Ibtida)
            </p>
          </div>
        </details>
      </div>

      <div className="space-y-4">
        {/* Header Bagian Soal + Tombol Simpan Default untuk Admin */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-card border border-border">
          <div>
            <h5 className="text-sm font-semibold text-foreground">
              Daftar Baris Soal ({entries.length} Baris)
            </h5>
            <p className="text-xs text-muted-foreground">
              Materi surat dan ayat yang diujikan (tetap dapat diedit penguji per siswa)
            </p>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={handleSaveDefaultSoal}
              disabled={isSavingSoal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors shadow-sm"
              title="Simpan susunan surat & ayat saat ini ke database agar otomatis muncul untuk semua guru"
            >
              <Save className="w-3.5 h-3.5" />
              {isSavingSoal ? "Menyimpan..." : "Simpan Susunan Ini Jadi Default"}
            </button>
          )}
        </div>

        {entries.map((entry, index) => {
          const availableOptions = KELANCARAN_OPTIONS.some(
            (o) => o.value === entry.kelancaran
          )
            ? KELANCARAN_OPTIONS
            : [
                {
                  value: entry.kelancaran,
                  label: `Kustom (${entry.kelancaran})`,
                },
                ...KELANCARAN_OPTIONS,
              ].sort((a, b) => b.value - a.value);

          return (
            <div
              key={index}
              className="p-4 max-sm:p-3 rounded-lg border border-border bg-muted/30 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h5 className="text-sm font-semibold text-foreground">
                  Baris #{index + 1}
                </h5>

                {entries.length > 1 && (
                  <button
                    onClick={() => removeEntry(index)}
                    className="text-destructive hover:text-destructive/80"
                    title="Hapus baris"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Nama Surat
                  </label>
                  <input
                    type="text"
                    value={entry.surah}
                    onChange={(e) =>
                      updateEntry(index, "surah", e.target.value)
                    }
                    placeholder="Contoh: Al-Baqarah"
                    className="w-full px-3 py-2 rounded-md border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Ayat
                  </label>
                  <input
                    type="text"
                    value={entry.ayat}
                    onChange={(e) => updateEntry(index, "ayat", e.target.value)}
                    placeholder="Contoh: 1-5"
                    className="w-full px-3 py-2 rounded-md border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>

              <div className="p-3 max-sm:p-2 rounded-md bg-primary/10 border-2 border-primary/30">
                <h6 className="text-xs font-semibold text-foreground mb-2">
                  1. Kelancaran (Prioritas Utama)
                </h6>
                <select
                  value={entry.kelancaran}
                  onChange={(e) =>
                    updateEntry(index, "kelancaran", parseInt(e.target.value))
                  }
                  className="w-full max-sm:min-h-11 px-3 py-2 rounded-md border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {availableOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Default {defaultKelancaran} - dapat diubah oleh penguji jika diperlukan
                </p>
              </div>

              <div className="p-3 max-sm:p-2 rounded-md bg-destructive/5 border border-destructive/20">
                <h6 className="text-xs font-semibold text-foreground mb-2">
                  2. Lahn Jali (-{config.penalti_lahn_jali}/kesalahan)
                </h6>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { key: "salah_huruf", label: "Salah Huruf" },
                    { key: "salah_harakat", label: "Salah Harakat" },
                    { key: "salah_tasydid", label: "Salah Tasydid" },
                  ].map((f) => (
                    <div key={f.key} className="min-w-0 last:col-span-2 sm:last:col-span-1">
                      <span className="mb-1 block min-h-7 text-[11px] leading-tight text-muted-foreground sm:min-h-0">
                        {f.label}
                      </span>
                      <MobileErrorCounter
                        label={`${f.label} baris ${index + 1}`}
                        value={(entry as any)[f.key] ?? 0}
                        max={50}
                        onChange={(value) =>
                          updateEntry(
                            index,
                            f.key as keyof TahsinLanjutanEntry,
                            value
                          )
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 max-sm:p-2 rounded-md bg-warning/5 border border-warning/20">
                <h6 className="text-xs font-semibold text-foreground mb-2">
                  3. Lahn Khofi (-{config.penalti_lahn_khofi}/kesalahan)
                </h6>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { key: "kesalahan_mad", label: "Mad" },
                    { key: "kesalahan_qalqalah", label: "Qalqalah" },
                    { key: "kesalahan_tajwid", label: "Tajwid" },
                  ].map((f) => (
                    <div key={f.key} className="min-w-0 last:col-span-2 sm:last:col-span-1">
                      <span className="mb-1 block min-h-7 text-[11px] leading-tight text-muted-foreground sm:min-h-0">
                        {f.label}
                      </span>
                      <MobileErrorCounter
                        label={`${f.label} baris ${index + 1}`}
                        value={(entry as any)[f.key] ?? 0}
                        max={50}
                        onChange={(value) =>
                          updateEntry(
                            index,
                            f.key as keyof TahsinLanjutanEntry,
                            value
                          )
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-md bg-accent/50 border border-border">
                <h6 className="text-xs font-semibold text-foreground mb-2">
                  4. Waqaf & Ibtida (-{penaltiWaqaf}/kesalahan)
                </h6>
                <div className="min-w-0">
                  <span className="mb-1 block text-[11px] text-muted-foreground">
                    Jumlah Kesalahan
                  </span>
                  <MobileErrorCounter
                    label={`Kesalahan Waqaf dan Ibtida baris ${index + 1}`}
                    value={entry.waqaf_ibtida}
                    max={50}
                    onChange={(value) => updateEntry(index, "waqaf_ibtida", value)}
                  />
                </div>
              </div>

              <div className="p-2 rounded-md bg-muted text-center">
                <p className="text-xs text-muted-foreground">
                  Nilai Baris #{index + 1}:
                </p>
                <p className="text-xl font-bold text-primary">
                  {calculateNilaiTahsinLanjutan(entry, config, penaltiWaqaf)}
                </p>
              </div>
            </div>
          );
        })}

        <button
          onClick={addEntry}
          className="w-full py-2.5 rounded-md border-2 border-dashed border-border text-sm font-medium text-muted-foreground hover:border-primary hover:text-primary transition-colors"
        >
          <Plus className="w-4 h-4 inline mr-1" /> Tambah Baris
        </button>
      </div>

      {/* Uji Teori Tanda Waqaf (6 Simbol) */}
      <div className="p-4 rounded-lg border-2 border-violet-500/30 bg-violet-500/5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h5 className="text-sm font-semibold text-foreground">
              Uji Teori Tanda Waqaf (6 Simbol)
            </h5>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="w-4 h-4 text-muted-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="text-xs">
                    Siswa harus menjawab benar minimal 3 dari 6 simbol waqaf
                    untuk dapat dinyatakan LULUS.
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          {(() => {
            const waqafCount = Object.values(waqafTest).filter(Boolean).length;
            const waqafPassed = waqafCount >= 3;
            return (
              <span
                className={`text-xs font-semibold px-2 py-0.5 rounded ${
                  waqafPassed
                    ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                    : "bg-destructive/20 text-destructive"
                }`}
              >
                {waqafCount}/6 Benar ({waqafPassed ? "Lolos" : "Belum Lolos"})
              </span>
            );
          })()}
        </div>

        <p className="text-xs text-muted-foreground">
          Centang simbol yang berhasil dijawab dengan benar oleh siswa (Minimal 3 dari 6 simbol untuk lulus):
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {WAQAF_SYMBOLS.map((sym) => {
            const isCorrect = (waqafTest as any)[sym.key] ?? false;
            return (
              <label
                key={sym.key}
                className={`flex items-center gap-2.5 p-2.5 rounded-md border cursor-pointer transition-colors ${
                  isCorrect
                    ? "border-emerald-500/50 bg-emerald-500/10 text-foreground"
                    : "border-border bg-background hover:bg-muted/50"
                }`}
              >
                <input
                  type="checkbox"
                  checked={isCorrect}
                  onChange={(e) =>
                    setWaqafTest({
                      ...waqafTest,
                      [sym.key]: e.target.checked,
                    })
                  }
                  className="rounded border-input text-primary focus:ring-primary"
                />
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    {sym.label}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {sym.desc}
                  </p>
                </div>
              </label>
            );
          })}
        </div>

        {Object.values(waqafTest).filter(Boolean).length < 3 && (
          <p className="text-xs text-destructive font-medium">
            * Minimal 3 simbol waqaf harus dijawab benar agar siswa dapat dinyatakan lulus.
          </p>
        )}
      </div>
          <span
            className={`text-xs font-semibold px-2 py-0.5 rounded ${
              result.waqafPass
                ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                : "bg-destructive/20 text-destructive"
            }`}
          >
            {result.waqafCorrectCount}/5 Benar (
            {result.waqafPass ? "Memenuhi Syarat" : "Belum Memenuhi"})
          </span>
        </div>

        <p className="text-xs text-muted-foreground">
          Tandai simbol waqaf yang dijawab dengan benar oleh siswa (Minimal 3
          benar untuk lulus):
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
          {WAQAF_SYMBOLS.map((ws) => {
            const isCorrect = (waqafTest as any)[ws.key] ?? false;
            return (
              <label
                key={ws.key}
                className={`flex items-center gap-2 p-2 rounded-md border cursor-pointer transition-colors ${
                  isCorrect
                    ? "bg-primary/10 border-primary/40 text-foreground"
                    : "bg-background border-border text-muted-foreground hover:bg-muted/50"
                }`}
              >
                <input
                  type="checkbox"
                  checked={isCorrect}
                  onChange={(e) =>
                    setWaqafTest({
                      ...waqafTest,
                      [ws.key]: e.target.checked,
                    })
                  }
                  className="rounded border-input text-primary focus:ring-primary"
                />
                <span className="font-arabic text-lg font-bold text-primary">
                  {ws.symbol}
                </span>
                <span className="text-xs">
                  <strong className="text-foreground">{ws.name}</strong> -{" "}
                  {ws.meaning}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="p-4 rounded-lg border border-border bg-card">
        <label className="block text-xs font-medium text-foreground mb-1">
          Catatan Penguji (Opsional)
        </label>
        <textarea
          value={catatanGuru}
          onChange={(e) => setCatatanGuru(e.target.value)}
          placeholder="Tuliskan catatan khusus atau evaluasi bacaan siswa..."
          rows={3}
          className="w-full px-3 py-2 rounded-md border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <p className="text-[11px] text-muted-foreground mt-1">
          Jika dikosongkan, sistem akan otomatis membuat catatan evaluasi
          berdasarkan jenis kesalahan siswa.
        </p>
      </div>

      <div className="p-4 rounded-lg border-2 border-primary/30 bg-primary/5 space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Nilai Akhir</p>
            <p className="text-3xl font-extrabold text-primary">
              {result.nilaiAkhir}
            </p>
          </div>
          <div className="text-right">
            <span
              className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                result.status === "Lulus"
                  ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                  : "bg-destructive/20 text-destructive border border-destructive/30"
              }`}
            >
              {result.status.toUpperCase()}
            </span>
            <p className="text-xs text-muted-foreground mt-1">
              Grade {result.grade} · {result.predikat}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={isPending}
          className="px-4 py-2 rounded-md border border-input bg-background text-foreground text-sm font-medium hover:bg-accent disabled:opacity-50"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="px-6 py-2 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 shadow-sm"
        >
          {isPending ? "Menyimpan..." : "Simpan Hasil Ujian"}
        </button>
      </div>
    </form>
  );
}
