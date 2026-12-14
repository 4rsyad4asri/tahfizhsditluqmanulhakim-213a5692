import { useState, useEffect } from "react";
import { ArrowLeft, Plus, Trash2, Info, Settings2, Calendar, Clock } from "lucide-react";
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

// 📖 Daftar Surat & Ayat Default untuk Baris #1 s.d. #5
// Anda dapat mengubah nama surat dan ayat di bawah ini kapan saja:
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

  // Ambil pengaturan default kelancaran sistem dari database
  useEffect(() => {
    let isMounted = true;
    async function loadDefaultKelancaran() {
      try {
        const { data, error } = await supabase
          .from("app_settings")
          .select("value")
          .eq("id", "tahsin-lanjutan-default-kelancaran")
          .maybeSingle();

        if (error) {
          console.error("Gagal membaca default kelancaran:", error);
          return;
        }

        if (data?.value) {
          const rawVal =
            (data.value as any)?.default_kelancaran ?? data.value;
          const numeric =
            typeof rawVal === "number" ? rawVal : parseInt(String(rawVal ?? ""), 10);
          const normalized = !Number.isNaN(numeric)
            ? Math.min(100, Math.max(60, Math.round(numeric)))
            : 100;

          if (isMounted) {
            setDefaultKelancaran(normalized);
            setAdminKelancaranInput(String(normalized));

            // Terapkan nilai default sistem ke butir baris di form
            setEntries((prev) =>
              prev.map((item) => ({
                ...item,
                kelancaran: normalized,
              }))
            );
          }
        }
      } catch (err) {
        console.error("Error loading default kelancaran:", err);
      }
    }

    loadDefaultKelancaran();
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

  const updateEntry = (
    index: number,
    field: keyof TahsinLanjutanEntry,
    value: any
  ) => {
    const updated = [...entries];
    updated[index] = {
      ...updated[index],
      [field]: value,
    };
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

  const waqafPassed = Object.values(waqafTest).filter(Boolean).length >= 3;

  const handleSubmit = () => {
    onSubmit({
      entries,
      config,
      penaltiWaqaf,
      waqafTest,
      catatan_guru: catatanGuru,
      ...result,
      tanggal,
      waktu,
    });
  };

  return (
    <div className="bg-card rounded-lg border border-border p-5 max-sm:p-3 shadow-card animate-scale-in space-y-4 max-sm:space-y-3">
      <button
        type="button"
        onClick={onCancel}
        className="inline-flex items-center gap-2 rounded-xl border border-input bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali
      </button>

      <h4 className="font-semibold text-foreground">Ujian Tahsin Lanjutan</h4>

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
            onClick={() => setShowConfig(!showConfig)}
            className="flex items-center gap-1 text-xs text-primary hover:underline"
          >
            <Settings2 className="w-3.5 h-3.5" />
            {showConfig ? "Tutup Pengaturan" : "Edit Nilai Penalti"}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 max-sm:grid-cols-1 gap-3">
          <div className="p-3 rounded-md bg-destructive/5 border border-destructive/20">
            <p className="text-xs font-semibold text-foreground mb-1">
              Lahn Jali
            </p>
            <p className="text-[10px] text-muted-foreground">
              Salah huruf, harakat, tasydid
            </p>
            <p className="text-xs font-bold text-destructive mt-1">
              Penalti: -{config.penalti_lahn_jali} poin / kesalahan
            </p>
          </div>

          <div className="p-3 rounded-md bg-warning/5 border border-warning/20">
            <p className="text-xs font-semibold text-foreground mb-1">
              Lahn Khofi
            </p>
            <p className="text-[10px] text-muted-foreground">
              Mad, qalqalah, tajwid
            </p>
            <p className="text-xs font-bold text-orange-600 mt-1">
              Penalti: -{config.penalti_lahn_khofi} poin / kesalahan
            </p>
          </div>

          <div className="p-3 rounded-md bg-accent/50 border border-border">
            <p className="text-xs font-semibold text-foreground mb-1">
              Waqaf & Ibtida
            </p>
            <p className="text-[10px] text-muted-foreground">
              Kesalahan berhenti & memulai
            </p>
            <p className="text-xs font-bold text-foreground mt-1">
              Penalti: -{penaltiWaqaf} poin / kesalahan
            </p>
          </div>

          {/* Kartu Default Kelancaran Sistem */}
          <div className="p-3 rounded-md bg-primary/5 border border-primary/20 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs font-semibold text-foreground">
                  Default Kelancaran
                </p>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-bold">
                  {defaultKelancaran}
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground">
                Skor awal setiap baris (60-100)
              </p>
            </div>

            {isAdmin ? (
              <div className="mt-2 pt-2 border-t border-primary/20">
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-md bg-background border border-border">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Penalti Lahn Jali
              </label>
              <input
                type="number"
                min={0}
                max={10}
                value={config.penalti_lahn_jali}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    penalti_lahn_jali: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full px-3 py-2 rounded-md border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Penalti Lahn Khofi
              </label>
              <input
                type="number"
                min={0}
                max={10}
                value={config.penalti_lahn_khofi}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    penalti_lahn_khofi: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full px-3 py-2 rounded-md border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Penalti Waqaf
              </label>
              <input
                type="number"
                min={0}
                max={10}
                value={penaltiWaqaf}
                onChange={(e) =>
                  setPenaltiWaqaf(parseFloat(e.target.value) || 0)
                }
                className="w-full px-3 py-2 rounded-md border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>
        )}

        <div className="hidden sm:block p-3 rounded-md bg-accent/50 border border-border space-y-1">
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
                    onChange={(e) => updateEntry(index, "surah", e.target.value)}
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

      <div className="p-4 rounded-lg border-2 border-violet-500/30 bg-violet-500/5 space-y-3">
        <div className="flex items-center justify-between">
          <h5 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            Tes Pemahaman Simbol Waqaf
            <TooltipProvider delayDuration={200}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="w-3.5 h-3.5 text-muted-foreground/60 hover:text-violet-600 cursor-help transition-colors" />
                </TooltipTrigger>
                <TooltipContent
                  side="top"
                  className="max-w-[280px] whitespace-pre-line text-xs"
                >
                  Centang simbol waqaf yang berhasil dijawab dengan benar oleh
                  siswa.
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </h5>

          <span
            className={`text-xs font-bold px-2 py-0.5 rounded-full ${
              waqafPassed
                ? "bg-success/20 text-success"
                : "bg-destructive/20 text-destructive"
            }`}
          >
            {waqafPassed ? "Lolos" : "Belum Lolos"}
          </span>
        </div>

        <p className="text-[11px] text-muted-foreground">
          Centang simbol yang berhasil dijawab dengan benar dan lancar:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {WAQAF_SYMBOLS.map((sym) => (
            <label
              key={sym.key}
              className={`flex items-center gap-2 p-2.5 rounded-md border cursor-pointer transition-colors ${
                (waqafTest as any)[sym.key]
                  ? "border-success/50 bg-success/10"
                  : "border-border bg-background hover:bg-muted/50"
              }`}
            >
              <input
                type="checkbox"
                checked={(waqafTest as any)[sym.key]}
                onChange={(e) =>
                  setWaqafTest({
                    ...waqafTest,
                    [sym.key]: e.target.checked,
                  })
                }
                className="rounded border-input"
              />
              <div>
                <p className="text-xs font-medium text-foreground">
                  {sym.label}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {sym.desc}
                </p>
              </div>
            </label>
          ))}
        </div>

        {!waqafPassed && (
          <p className="text-xs text-destructive font-medium">
            Minimal 3 simbol waqaf harus dijawab benar agar lulus ujian.
          </p>
        )}
      </div>

      <div className="pt-2 border-t border-border">
        <h5 className="text-sm font-semibold text-foreground mb-1">
          Catatan Guru
        </h5>
        <textarea
          value={catatanGuru}
          onChange={(e) => setCatatanGuru(e.target.value)}
          placeholder="Catatan tambahan untuk siswa..."
          className="w-full min-h-[60px] px-3 py-2 rounded-md border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-y"
        />
      </div>

      <div
        className={`p-4 rounded-md ${
          result.status === "Lulus" ? "bg-success/10" : "bg-destructive/10"
        }`}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">Nilai Akhir</p>
            <p className="text-3xl font-bold text-foreground">
              {result.nilaiAkhir}
            </p>
          </div>

          <div className="text-right">
            <p
              className={`text-xl font-bold ${
                result.status === "Lulus" ? "text-success" : "text-destructive"
              }`}
            >
              {result.predikat}
            </p>
            <p className="text-sm font-medium">
              {result.status === "Lulus" ? "LULUS" : "BELUM LULUS"}
            </p>
            {!waqafPassed && (
              <p className="text-[10px] text-destructive">
                Gagal tes simbol waqaf
              </p>
            )}
            <p className="text-xs text-muted-foreground">Grade {result.grade}</p>
          </div>
        </div>
      </div>

      <div className="flex gap-2 justify-end">
        <button
          onClick={onCancel}
          className="px-4 py-2 rounded-md text-sm font-medium bg-muted text-muted-foreground hover:bg-muted/80 transition-colors"
        >
          Batal
        </button>
        <button
          onClick={handleSubmit}
          disabled={isPending}
          className="px-4 py-2 rounded-md text-sm font-medium gradient-islamic text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {isPending ? "Menyimpan..." : "Simpan Hasil Ujian Tahsin Lanjutan"}
        </button>
      </div>
    </div>
  );
}
