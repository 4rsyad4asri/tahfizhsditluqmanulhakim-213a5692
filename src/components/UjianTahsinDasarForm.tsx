import { useEffect, useState } from "react";
import { ArrowLeft, Settings2, Calendar, Clock, Loader2, Plus, Minus, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MobileErrorCounter } from "@/components/MobileErrorCounter";
import { useAuthContext } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  TahsinDasarEntry,
  TahsinPenaltyConfig,
  DEFAULT_TAHSIN_DASAR_CONFIG,
  DEFAULT_TAHSIN_DASAR_KELANCARAN,
  MIN_TAHSIN_DASAR_KELANCARAN,
  MAX_TAHSIN_DASAR_KELANCARAN,
  createEmptyTahsinDasarEntry,
  calculateNilaiTahsinDasar,
  calculateTahsinDasarCappedResult,
  getTahsinDasarEbtaNames,
  getTahsinDasarCap,
  normalizeTahsinDasarDefaultKelancaran,
} from "@/data/tahsinScoring";

const KELANCARAN_OPTIONS = [
  { value: 100, label: "Sangat Lancar (100)" },
  { value: 90, label: "Lancar (90)" },
  { value: 80, label: "Cukup Lancar (80)" },
  { value: 70, label: "Kurang Lancar (70)" },
  { value: 60, label: "Tidak Lancar (60)" },
];

const DEFAULT_KELANCARAN_SETTING_ID = "tahsin-dasar-default-kelancaran";

interface Props {
  classGrade: number | null;
  onSubmit: (data: {
    entries: TahsinDasarEntry[];
    config: TahsinPenaltyConfig;
    kelas: number;
    iqraLevel: number;
    rataRataSkorMentah: number;
    ambangBatas: number;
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
  classGrade,
  onSubmit,
  onCancel,
  isPending,
}: Props) {
  const { isAdmin, user } = useAuthContext();
  const [entries, setEntries] = useState<TahsinDasarEntry[]>(
    getTahsinDasarEbtaNames(1).map((name) => createEmptyTahsinDasarEntry(name))
  );

  const [config, setConfig] = useState<TahsinPenaltyConfig>({
    ...DEFAULT_TAHSIN_DASAR_CONFIG,
  });

  const [showConfig, setShowConfig] = useState(false);
  const [catatanGuru, setCatatanGuru] = useState("");
  const [iqraLevel, setIqraLevel] = useState(1);
  const [defaultKelancaran, setDefaultKelancaran] = useState(DEFAULT_TAHSIN_DASAR_KELANCARAN);
  const [formDefaultKelancaran, setFormDefaultKelancaran] = useState(DEFAULT_TAHSIN_DASAR_KELANCARAN);
  const [pendingDefaultKelancaran, setPendingDefaultKelancaran] = useState(DEFAULT_TAHSIN_DASAR_KELANCARAN);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsLoadError, setSettingsLoadError] = useState(false);
  const [settingsAttempt, setSettingsAttempt] = useState(0);
  const [savingDefaultKelancaran, setSavingDefaultKelancaran] = useState(false);

  useEffect(() => {
    let active = true;

    const loadDefaultKelancaran = async () => {
      setSettingsLoading(true);
      setSettingsLoadError(false);
      const { data, error } = await supabase
        .from("app_settings")
        .select("value")
        .eq("id", DEFAULT_KELANCARAN_SETTING_ID)
        .maybeSingle();

      if (!active) return;
      if (error) {
        setSettingsLoadError(true);
        setSettingsLoading(false);
        return;
      }

      const savedDefault = normalizeTahsinDasarDefaultKelancaran(data?.value);
      setDefaultKelancaran(savedDefault);
      setFormDefaultKelancaran(savedDefault);
      setPendingDefaultKelancaran(savedDefault);
      setEntries((current) => current.map((entry) => ({ ...entry, kelancaran: savedDefault })));
      setSettingsLoading(false);
    };

    void loadDefaultKelancaran();
    return () => {
      active = false;
    };
  }, [settingsAttempt]);

  const now = new Date();
  const [tanggal, setTanggal] = useState(now.toISOString().split("T")[0]);
  const [waktu, setWaktu] = useState(now.toTimeString().slice(0, 5));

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

  const handleIqraLevelChange = (level: number) => {
    setIqraLevel(level);
    setEntries((current) => {
      const existingEntries = new Map(current.map((entry) => [entry.nama_ebta, entry]));
      return getTahsinDasarEbtaNames(level).map(
        (name) => existingEntries.get(name) ?? createEmptyTahsinDasarEntry(name, formDefaultKelancaran)
      );
    });
  };

  const toggleCurrentIqraEbta = () => {
    if (iqraLevel <= 1) return;
    const latestEbtaName = `EBTA ${iqraLevel}`;
    setEntries((current) => {
      const includeLatest = !current.some((entry) => entry.nama_ebta === latestEbtaName);
      const existingEntries = new Map(current.map((entry) => [entry.nama_ebta, entry]));
      return getTahsinDasarEbtaNames(iqraLevel, includeLatest).map(
        (name) => existingEntries.get(name) ?? createEmptyTahsinDasarEntry(name, formDefaultKelancaran)
      );
    });
  };

  const saveDefaultKelancaran = async () => {
    if (
      !isAdmin ||
      !user?.id ||
      !Number.isInteger(pendingDefaultKelancaran) ||
      pendingDefaultKelancaran < MIN_TAHSIN_DASAR_KELANCARAN ||
      pendingDefaultKelancaran > MAX_TAHSIN_DASAR_KELANCARAN
    ) return;
    setSavingDefaultKelancaran(true);
    const { error } = await supabase.from("app_settings").upsert({
      id: DEFAULT_KELANCARAN_SETTING_ID,
      value: pendingDefaultKelancaran,
      updated_by: user.id,
    });
    setSavingDefaultKelancaran(false);

    if (error) {
      toast.error("Default kelancaran belum berhasil disimpan.");
      return;
    }

    setDefaultKelancaran(pendingDefaultKelancaran);
    toast.success("Default kelancaran untuk form baru berhasil disimpan.");
  };

  const hasClassGrade = typeof classGrade === "number" && Number.isInteger(classGrade) && classGrade >= 1 && classGrade <= 6;
  const scoringClassGrade = hasClassGrade ? classGrade : 1;
  const result = calculateTahsinDasarCappedResult(
    entries,
    config,
    scoringClassGrade,
    iqraLevel
  );
  const formattedScore = (value: number) =>
    new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(value);

  const handleSubmit = () => {
    if (!hasClassGrade) return;
    onSubmit({
      entries,
      config,
      kelas: scoringClassGrade,
      iqraLevel,
      rataRataSkorMentah: result.rataRataSkorMentah,
      ambangBatas: result.ambangBatas,
      catatan_guru: catatanGuru,
      nilaiAkhir: result.nilaiAkhir,
      status: result.status,
      grade: result.grade,
      predikat: result.predikat,
      tanggal,
      waktu,
    });
  };

  if (settingsLoading) {
    return (
      <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-lg border border-border bg-card p-6 text-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Memuat nilai awal kelancaran…</p>
      </div>
    );
  }

  if (settingsLoadError) {
    return (
      <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-lg border border-border bg-card p-6 text-center">
        <p className="text-sm text-foreground">Nilai awal kelancaran belum dapat dimuat.</p>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>Kembali</Button>
          <Button type="button" onClick={() => setSettingsAttempt((attempt) => attempt + 1)}>Coba lagi</Button>
        </div>
      </div>
    );
  }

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

      <div className="p-4 max-sm:p-3 rounded-lg border border-border bg-muted/40">
        <h5 className="text-sm font-semibold text-foreground mb-3">
          Tingkat Kelas & Jilid Iqra
        </h5>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Tingkat kelas siswa
            </label>
            <div className="w-full min-h-10 flex items-center px-3 py-2 rounded-md border border-input bg-background text-foreground text-sm">
              {hasClassGrade ? `Kelas ${classGrade}` : "Kelas belum ditetapkan"}
            </div>
          </div>
          <div>
            <label htmlFor="tahsin-dasar-iqra-level" className="block text-xs font-medium text-muted-foreground mb-1">
              Jilid Iqra terakhir
            </label>
            <select
              id="tahsin-dasar-iqra-level"
              value={iqraLevel}
              onChange={(event) => handleIqraLevelChange(Number(event.target.value))}
              className="w-full min-h-10 px-3 py-2 rounded-md border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {Array.from({ length: 6 }, (_, index) => index + 1).map((level) => (
                <option key={level} value={level}>Iqra {level}</option>
              ))}
            </select>
          </div>
          <div className="rounded-md border border-primary/20 bg-primary/5 px-3 py-2">
            <p className="text-xs font-medium text-muted-foreground">Ambang batas maksimal</p>
            <p className="mt-1 text-lg font-bold text-primary">
              {formattedScore(getTahsinDasarCap(scoringClassGrade, iqraLevel))}
            </p>
          </div>
        </div>
        {!hasClassGrade && (
          <p className="mt-2 text-xs text-destructive">
            Kelas siswa belum tersedia. Tetapkan kelas siswa sebelum menyimpan hasil ujian.
          </p>
        )}
      </div>

      <div className="p-4 max-sm:p-3 rounded-lg border border-border bg-muted/40 space-y-3">
        <div className="flex items-center justify-between">
          <h5 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            Rumus Nilai & Penalti
          </h5>
          <button
            onClick={() => setShowConfig(!showConfig)}
            className="flex items-center gap-1 text-xs text-primary hover:underline"
          >
            <Settings2 className="w-3.5 h-3.5" />
            {showConfig ? "Tutup Pengaturan" : "Edit Penalti & Bobot"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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

          <div className="p-3 rounded-md bg-primary/5 border border-primary/20">
            <p className="text-xs font-semibold text-foreground mb-1">
              Kelancaran
            </p>
            <p className="text-[10px] text-muted-foreground">Skor 60-100</p>
            <p className="text-xs font-bold text-primary mt-1">Menjadi skor mentah EBTA</p>
          </div>
        </div>

        {showConfig && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-md bg-background border border-border">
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

            {isAdmin && (
              <div className="sm:col-span-2 rounded-md border border-primary/20 bg-primary/5 p-3">
                <label htmlFor="tahsin-dasar-default-kelancaran" className="mb-1 block text-xs font-semibold text-foreground">
                  Default Kelancaran untuk form baru
                </label>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    type="number"
                    id="tahsin-dasar-default-kelancaran"
                    min={MIN_TAHSIN_DASAR_KELANCARAN}
                    max={MAX_TAHSIN_DASAR_KELANCARAN}
                    step={1}
                    value={pendingDefaultKelancaran}
                    onChange={(event) => setPendingDefaultKelancaran(Number(event.target.value))}
                    className="min-h-10 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => void saveDefaultKelancaran()}
                    disabled={
                      savingDefaultKelancaran ||
                      !Number.isInteger(pendingDefaultKelancaran) ||
                      pendingDefaultKelancaran < MIN_TAHSIN_DASAR_KELANCARAN ||
                      pendingDefaultKelancaran > MAX_TAHSIN_DASAR_KELANCARAN ||
                      pendingDefaultKelancaran === defaultKelancaran
                    }
                  >
                    {savingDefaultKelancaran ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    Simpan default
                  </Button>
                </div>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Masukkan nilai bulat {MIN_TAHSIN_DASAR_KELANCARAN}–{MAX_TAHSIN_DASAR_KELANCARAN}. Berlaku untuk form baru; nilai tiap butir tetap dapat disesuaikan.
                </p>
              </div>
            )}

          </div>
        )}

        <div className="hidden sm:block p-3 rounded-md bg-accent/50 border border-border space-y-1">
          <p className="text-xs font-semibold text-foreground">
            Rumus Nilai Per EBTA (Tahsin Dasar):
          </p>
          <p className="text-xs text-muted-foreground font-mono bg-background/80 px-2 py-1 rounded">
            Skor mentah = Kelancaran - (Lahn Jali x {config.penalti_lahn_jali}) -
            (Lahn Khofi x {config.penalti_lahn_khofi})
          </p>
          <p className="text-xs font-semibold text-primary font-mono bg-background/80 px-2 py-1 rounded">
            Nilai akhir = Ambang batas x Rata-rata skor mentah / 100
          </p>
        </div>
        <details className="sm:hidden rounded-md bg-accent/50 border border-border p-3">
          <summary className="cursor-pointer text-xs font-semibold text-foreground">
            Lihat rumus nilai per EBTA
          </summary>
          <div className="mt-2 space-y-1">
            <p className="text-xs text-muted-foreground font-mono bg-background/80 px-2 py-1 rounded">
              Skor mentah = Kelancaran - (Lahn Jali x {config.penalti_lahn_jali}) -
              (Lahn Khofi x {config.penalti_lahn_khofi})
            </p>
            <p className="text-xs font-semibold text-primary font-mono bg-background/80 px-2 py-1 rounded">
              Nilai akhir = Ambang batas x Rata-rata skor mentah / 100
            </p>
          </div>
        </details>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-foreground">Butir EBTA yang diuji</p>
          {iqraLevel > 1 && (
            <Button type="button" variant="outline" size="sm" onClick={toggleCurrentIqraEbta}>
              {entries.some((entry) => entry.nama_ebta === `EBTA ${iqraLevel}`) ? (
                <><Minus className="mr-1 h-4 w-4" /> Hapus EBTA {iqraLevel}</>
              ) : (
                <><Plus className="mr-1 h-4 w-4" /> Tambah EBTA {iqraLevel}</>
              )}
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {iqraLevel === 1
            ? "Iqra 1 menggunakan EBTA 1."
            : `EBTA 1–${iqraLevel - 1} tampil sebagai soal dasar; EBTA ${iqraLevel} dapat ditambahkan untuk jilid yang sedang dipelajari.`}
        </p>
        {entries.map((entry, index) => (
          <div
            key={index}
            className="p-4 max-sm:p-3 rounded-lg border border-border bg-muted/30 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h5 className="text-sm font-semibold text-foreground">
                {entry.nama_ebta}
              </h5>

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
                {!KELANCARAN_OPTIONS.some((option) => option.value === entry.kelancaran) && (
                  <option value={entry.kelancaran}>Default Admin ({entry.kelancaran})</option>
                )}
                {KELANCARAN_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-muted-foreground mt-1">
                Nilai awal {formDefaultKelancaran} - dapat diubah oleh penguji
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
        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 border-t border-current/10 pt-3 text-xs">
          <span className="text-muted-foreground">Rata-rata skor mentah</span>
          <span className="text-right font-semibold">{formattedScore(result.rataRataSkorMentah)}</span>
          <span className="text-muted-foreground">Ambang batas (Iqra {iqraLevel})</span>
          <span className="text-right font-semibold">{formattedScore(result.ambangBatas)}</span>
          <span className="text-muted-foreground">KKM lulus</span>
          <span className="text-right font-semibold">60</span>
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          {formattedScore(result.ambangBatas)} × {formattedScore(result.rataRataSkorMentah)} ÷ 100 = {result.nilaiAkhir}
        </p>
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
          disabled={isPending || !hasClassGrade}
          className="px-4 py-2 rounded-md text-sm font-medium gradient-islamic text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {isPending ? "Menyimpan..." : "Simpan Hasil Ujian Tahsin Dasar"}
        </button>
      </div>
    </div>
  );
}
