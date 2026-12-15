import { useEffect, useState } from "react";
import { ArrowLeft, Settings2, Trash2, Calendar, Clock, Save, Plus } from "lucide-react";
import { MobileErrorCounter } from "@/components/MobileErrorCounter";
import { useAuthContext } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  TahsinDasarEntry,
  TahsinPenaltyConfig,
  DEFAULT_TAHSIN_DASAR_CONFIG,
  DEFAULT_TAHSIN_DASAR_KELANCARAN,
  normalizeTahsinDasarDefaultKelancaran,
  EBTA_ITEMS,
  createEmptyTahsinDasarEntry,
  calculateNilaiTahsinDasar,
  calculateTahsinDasarResult,
} from "@/data/tahsinScoring";

const KELANCARAN_OPTIONS = [
  { value: 100, label: "Sangat Lancar (100)" },
  { value: 90, label: "Lancar (90)" },
  { value: 80, label: "Cukup Lancar (80)" },
  { value: 70, label: "Kurang Lancar (70)" },
  { value: 60, label: "Tidak Lancar (60)" },
];

interface Props {
  onSubmit: (data: {
    entries: TahsinDasarEntry[];
    config: TahsinPenaltyConfig;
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

export default function UjianTahsinDasarForm({
  onSubmit,
  onCancel,
  isPending,
}: Props) {
  const { isAdmin } = useAuthContext();

  const [defaultKelancaran, setDefaultKelancaran] = useState<number>(
    DEFAULT_TAHSIN_DASAR_KELANCARAN
  );
  const [adminKelancaranInput, setAdminKelancaranInput] = useState<string>(
    String(DEFAULT_TAHSIN_DASAR_KELANCARAN)
  );
  const [isSavingDefault, setIsSavingDefault] = useState(false);

  const [entries, setEntries] = useState<TahsinDasarEntry[]>(
    EBTA_ITEMS.map((name) => createEmptyTahsinDasarEntry(name, DEFAULT_TAHSIN_DASAR_KELANCARAN))
  );

  const [config, setConfig] = useState<TahsinPenaltyConfig>({
    ...DEFAULT_TAHSIN_DASAR_CONFIG,
  });

  const [showConfig, setShowConfig] = useState(false);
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
          .eq("id", "tahsin-dasar-default-kelancaran")
          .maybeSingle();

        if (error) {
          console.error("Gagal membaca default kelancaran:", error);
          return;
        }

        if (data?.value) {
          const rawVal =
            (data.value as any)?.default_kelancaran ?? data.value;
          const normalized = normalizeTahsinDasarDefaultKelancaran(rawVal);

          if (isMounted) {
            setDefaultKelancaran(normalized);
            setAdminKelancaranInput(String(normalized));

            // Terapkan nilai default sistem ke butir EBTA di form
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
      toast.error("Nilai kelancaran harus berupa angka antara 60 sampai 100");
      return;
    }

    setIsSavingDefault(true);
    try {
      const { error } = await supabase.from("app_settings").upsert({
        id: "tahsin-dasar-default-kelancaran",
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
      toast.error("Gagal menyimpan default kelancaran: " + (err.message || "Error"));
    } finally {
      setIsSavingDefault(false);
    }
  };

  const updateEntry = (
    index: number,
    field: keyof TahsinDasarEntry,
    value: any
  ) => {
    const updated = [...entries];
    updated[index] = {
      ...updated[index],
      [field]: value,
    };
    setEntries(updated);
  };

  const removeEntry = (index: number) => {
    if (entries.length <= 1) return;
    setEntries(entries.filter((_, i) => i !== index));
  };

      const addEntry = () => {
    setEntries((prev) => [
      ...prev,
      createEmptyTahsinDasarEntry(`EBTA ${prev.length + 1}`, defaultKelancaran),
    ]);
  };

  const result = calculateTahsinDasarResult(entries, config);

  const handleSubmit = () => {
    onSubmit({
      entries,
      config,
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

      <h4 className="font-semibold text-foreground">
        Ujian Tahsin Dasar - EBTA Iqra 1-6
      </h4>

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

        <div className="grid grid-cols-1 md:grid-cols-3 max-sm:grid-cols-1 gap-3">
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
              Mad, qalqalah, tajwid, waqaf
            </p>
            <p className="text-xs font-bold text-orange-600 mt-1">
              Penalti: -{config.penalti_lahn_khofi} poin / kesalahan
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
                Skor awal setiap butir EBTA (60-100)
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
                    className="flex-1 h-7 px-2 text-[11px] font-medium rounded bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors flex items-center justify-center gap-1"
                  >
                    <Save className="w-3 h-3" />
                    {isSavingDefault ? "Menyimpan..." : "Simpan Default"}
                  </button>
                </div>
                <p className="text-[9px] text-muted-foreground mt-1">
                  *Khusus Admin: Tersimpan untuk semua akun guru
                </p>
              </div>
            ) : (
              <p className="text-[10px] font-medium text-primary mt-2">
                Otomatis terisi {defaultKelancaran} per butir
              </p>
            )}
          </div>
        </div>

        {showConfig && (
          <div className="grid grid-cols-2 max-sm:grid-cols-1 gap-3 p-3 rounded-md bg-background border border-border">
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
          </div>
        )}

        <div className="hidden sm:block p-3 rounded-md bg-accent/50 border border-border space-y-1">
          <p className="text-xs font-semibold text-foreground">
            Rumus Nilai Per EBTA (Tahsin Dasar):
          </p>
          <p className="text-xs font-semibold text-primary font-mono bg-background/80 px-2 py-1 rounded">
            Nilai akhir = Kelancaran - ({config.penalti_lahn_jali} x Lahn Jali)
            - ({config.penalti_lahn_khofi} x Lahn Khofi)
          </p>
        </div>
        <details className="sm:hidden rounded-md bg-accent/50 border border-border p-3">
          <summary className="cursor-pointer text-xs font-semibold text-foreground">
            Lihat rumus nilai per EBTA
          </summary>
          <div className="mt-2 space-y-1">
            <p className="text-xs font-semibold text-primary font-mono bg-background/80 px-2 py-1 rounded">
              Nilai akhir = Kelancaran - ({config.penalti_lahn_jali} x Lahn Jali)
              - ({config.penalti_lahn_khofi} x Lahn Khofi)
            </p>
          </div>
        </details>
      </div>

           <div className="space-y-4">
        {entries.map((entry, index) => (
          <div
            key={index}
            className="p-4 max-sm:p-3 rounded-lg border border-border bg-muted/30 space-y-3"
          >
            {/* Header Judul EBTA yang Bisa Diedit */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <span className="text-xs font-bold text-muted-foreground bg-muted px-2 py-1 rounded shrink-0">
                  #{index + 1}
                </span>
                <input
                  type="text"
                  value={entry.nama_ebta}
                  onChange={(e) => updateEntry(index, "nama_ebta", e.target.value)}
                  placeholder="Nama Butir / Halaman EBTA..."
                  className="w-full font-semibold text-sm px-2.5 py-1.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              {entries.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeEntry(index)}
                  className="p-1.5 text-destructive hover:bg-destructive/10 rounded-md transition-colors shrink-0"
                  title="Hapus Butir Ini"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* 1. Kelancaran */}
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
                {KELANCARAN_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-muted-foreground mt-1">
                Default sistem: {defaultKelancaran} (dapat disesuaikan jika siswa tidak lancar)
              </p>
            </div>

            {/* 2. Lahn Jali */}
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
                      label={`${f.label} EBTA ${entry.nama_ebta}`}
                      value={(entry as any)[f.key] ?? 0}
                      max={50}
                      onChange={(value) =>
                        updateEntry(index, f.key as keyof TahsinDasarEntry, value)
                      }
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Lahn Khofi */}
            <div className="p-3 max-sm:p-2 rounded-md bg-warning/5 border border-warning/20">
              <h6 className="text-xs font-semibold text-foreground mb-2">
                3. Lahn Khofi (-{config.penalti_lahn_khofi}/kesalahan)
              </h6>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {[
                  { key: "kesalahan_mad", label: "Mad" },
                  { key: "kesalahan_qalqalah", label: "Qalqalah" },
                  { key: "kesalahan_tajwid", label: "Tajwid" },
                  { key: "kesalahan_waqaf", label: "Waqaf" },
                ].map((f) => (
                  <div key={f.key} className="min-w-0">
                    <span className="mb-1 block min-h-7 text-[11px] leading-tight text-muted-foreground sm:min-h-0">
                      {f.label}
                    </span>
                    <MobileErrorCounter
                      label={`${f.label} EBTA ${entry.nama_ebta}`}
                      value={(entry as any)[f.key] ?? 0}
                      max={50}
                      onChange={(value) =>
                        updateEntry(index, f.key as keyof TahsinDasarEntry, value)
                      }
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Nilai Per Butir */}
            <div className="p-2 rounded-md bg-muted text-center">
              <p className="text-xs text-muted-foreground">
                Nilai {entry.nama_ebta}:
              </p>
              <p className="text-xl font-bold text-primary">
                {calculateNilaiTahsinDasar(entry, config)}
              </p>
            </div>
          </div>
        ))}

        {/* Tombol Tambah Butir Soal */}
        <button
          type="button"
          onClick={addEntry}
          className="w-full py-2.5 px-4 border-2 border-dashed border-primary/30 rounded-lg text-sm font-semibold text-primary hover:bg-primary/5 transition-colors flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" /> Tambah Butir Soal
        </button>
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
                {KELANCARAN_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-muted-foreground mt-1">
                Default sistem: {defaultKelancaran} (dapat disesuaikan jika siswa tidak lancar)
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
                      label={`${f.label} EBTA ${entry.nama_ebta}`}
                      value={(entry as any)[f.key] ?? 0}
                      max={50}
                      onChange={(value) =>
                        updateEntry(index, f.key as keyof TahsinDasarEntry, value)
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
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {[
                  { key: "kesalahan_mad", label: "Mad" },
                  { key: "kesalahan_qalqalah", label: "Qalqalah" },
                  { key: "kesalahan_tajwid", label: "Tajwid" },
                  { key: "kesalahan_waqaf", label: "Waqaf" },
                ].map((f) => (
                  <div key={f.key} className="min-w-0">
                    <span className="mb-1 block min-h-7 text-[11px] leading-tight text-muted-foreground sm:min-h-0">
                      {f.label}
                    </span>
                    <MobileErrorCounter
                      label={`${f.label} EBTA ${entry.nama_ebta}`}
                      value={(entry as any)[f.key] ?? 0}
                      max={50}
                      onChange={(value) =>
                        updateEntry(index, f.key as keyof TahsinDasarEntry, value)
                      }
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="p-2 rounded-md bg-muted text-center">
              <p className="text-xs text-muted-foreground">
                Nilai {entry.nama_ebta}:
              </p>
              <p className="text-xl font-bold text-primary">
                {calculateNilaiTahsinDasar(entry, config)}
              </p>
            </div>
          </div>
        ))}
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
          {isPending ? "Menyimpan..." : "Simpan Hasil Ujian Tahsin Dasar"}
        </button>
      </div>
    </div>
  );
}
