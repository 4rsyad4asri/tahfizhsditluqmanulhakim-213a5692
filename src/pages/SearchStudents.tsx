import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Search, Users, Loader2, ArrowLeft, BookOpen, Award, X } from "lucide-react";
import { formatStudentName } from "@/utils/formatName";
import { DataTablePagination } from "@/components/DataTablePagination";

interface StudentWithClass {
  id: string;
  name: string;
  nis: string | null;
  nisn: string | null;
  level: string;
  status_sertifikasi: string;
  target_juz: number;
  class_name: string;
  grade: number;
  section: string;
}

// Helper untuk normalisasi teks agar pencarian tahan tanda petik, strip, dan ejaan
function normalizeText(text: string): string {
  return (text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // hapus aksen
    .replace(/['`’\s\-.]/g, ""); // abaikan tanda petik, strip, titik, dan spasi
}

const SearchStudents = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterLevel, setFilterLevel] = useState<string>("all");
  const [filterGrade, setFilterGrade] = useState<string>("all");

  // Query dengan cache 3 jam + background revalidation
  const { data: students, isLoading } = useQuery({
    queryKey: ["all-students-search"],
    queryFn: async (): Promise<StudentWithClass[]> => {
      const { data, error } = await supabase
        .from("students")
        .select(`
          id,
          name,
          nis,
          nisn,
          level,
          status_sertifikasi,
          target_juz,
          classes (
            id,
            name,
            grade,
            section
          )
        `)
        .order("name");

      if (error) throw error;

      return (data || []).map((s: any) => {
        const cls = s.classes;
        return {
          id: s.id,
          name: formatStudentName(s.name),
          nis: s.nis || null,
          nisn: s.nisn || null,
          level: s.level,
          status_sertifikasi: s.status_sertifikasi,
          target_juz: s.target_juz,
          class_name: cls?.name || "-",
          grade: cls?.grade || 0,
          section: cls?.section || "",
        };
      });
    },
    staleTime: 3 * 60 * 60 * 1000, // Bertahan segar selama 3 jam di memori
    gcTime: 3 * 60 * 60 * 1000,    // Tidak dibuang dari cache selama 3 jam
    refetchOnWindowFocus: false,     // Tidak memuat ulang setiap ganti tab
  });

  // Pencarian multi-kriteria cerdas
  const filtered = useMemo(() => {
    if (!students) return [];

    const rawQuery = searchQuery.trim();
    if (!rawQuery && filterLevel === "all" && filterGrade === "all") {
      return students;
    }

    const cleanQuery = normalizeText(rawQuery);
    const queryTokens = rawQuery.toLowerCase().split(/\s+/).filter(Boolean);

    return students.filter((s) => {
      // 1. Filter Level
      if (filterLevel !== "all" && s.level !== filterLevel) return false;

      // 2. Filter Kelas
      if (filterGrade !== "all" && s.grade !== Number(filterGrade)) return false;

      // 3. Pencarian Teks (Nama, NIS, NISN, Kelas)
      if (!rawQuery) return true;

      const cleanName = normalizeText(s.name);
      const cleanNis = normalizeText(s.nis || "");
      const cleanNisn = normalizeText(s.nisn || "");
      const cleanClass = normalizeText(s.class_name);

      // Cocok jika mengandung query normalisasi
      if (
        cleanName.includes(cleanQuery) ||
        cleanNis.includes(cleanQuery) ||
        cleanNisn.includes(cleanQuery) ||
        cleanClass.includes(cleanQuery)
      ) {
        return true;
      }

      // Cocok multi-kata (misal: "1A Farhan")
      const combinedText = `${s.name} ${s.class_name} ${s.nis || ""} ${s.nisn || ""}`.toLowerCase();
      return queryTokens.every((token) => combinedText.includes(token));
    });
  }, [students, searchQuery, filterLevel, filterGrade]);

  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 50;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterLevel, filterGrade]);

  const paginatedStudents = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filtered.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filtered, currentPage]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);

  const statusColor = (status: string) => {
    if (status === "Lulus") return "bg-green-100 text-green-800 border-green-200 dark:bg-green-950/40 dark:text-green-300";
    if (status === "Tidak Lulus") return "bg-red-100 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-300";
    return "bg-muted text-muted-foreground";
  };

  const levelColor = (level: string) => {
    if (level === "Tahfizh") return "bg-primary/10 text-primary border-primary/20";
    if (level === "Tahsin Lanjutan") return "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300";
    return "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300";
  };

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-8">
        {/* Tombol Kembali & Judul */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate("/")}
            className="p-2 rounded-lg bg-muted hover:bg-muted/80 transition-colors"
            title="Kembali ke Beranda"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div>
            <h2 className="text-xl font-bold text-foreground">🔍 Pencarian Siswa</h2>
            <p className="text-sm text-muted-foreground">Cari siswa cepat di seluruh kelas</p>
          </div>
        </div>

        {/* Input Pencarian & Filter */}
        <div className="bg-card rounded-lg border border-border p-4 mb-6 shadow-card">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Ketik nama, NIS (cth: 1497), NISN, atau kelas..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
                className="pl-9 pr-9"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 rounded-full hover:bg-muted transition-colors"
                  title="Hapus pencarian"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <Select value={filterLevel} onValueChange={setFilterLevel}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Level Bacaan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Level</SelectItem>
                <SelectItem value="Tahsin Dasar">Tahsin Dasar</SelectItem>
                <SelectItem value="Tahsin Lanjutan">Tahsin Lanjutan</SelectItem>
                <SelectItem value="Tahfizh">Tahfizh</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterGrade} onValueChange={setFilterGrade}>
              <SelectTrigger className="w-full md:w-[160px]">
                <SelectValue placeholder="Kelas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Kelas</SelectItem>
                {[1, 2, 3, 4, 5, 6].map((g) => (
                  <SelectItem key={g} value={String(g)}>
                    Kelas {g}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <p className="text-xs text-muted-foreground mt-2">
            {isLoading ? "Menyiapkan data..." : `${filtered.length} siswa ditemukan`}
          </p>
        </div>

        {/* Hasil Pencarian */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-40" />
            <p>Tidak ada siswa yang cocok dengan pencarian Anda</p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginatedStudents.map((s) => (
                <div
                  key={s.id}
                  onClick={() => navigate(`/siswa/${s.id}`)}
                  className="bg-card rounded-lg border border-border p-4 shadow-card hover:shadow-md hover:border-primary/40 transition-all cursor-pointer group"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-foreground text-sm truncate flex-1 group-hover:text-primary transition-colors">
                      {s.name}
                    </h3>
                    <Badge variant="outline" className={`text-xs ml-2 shrink-0 ${statusColor(s.status_sertifikasi)}`}>
                      {s.status_sertifikasi}
                    </Badge>
                  </div>

                  <p className="text-xs text-muted-foreground mb-3 flex items-center gap-2">
                    <span className="font-medium text-foreground">{s.class_name}</span>
                    {s.nis && <span>• NIS: {s.nis}</span>}
                  </p>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className={`text-xs ${levelColor(s.level)}`}>
                      <BookOpen className="w-3 h-3 mr-1" />
                      {s.level}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      <Award className="w-3 h-3 mr-1" />
                      Target Juz {s.target_juz}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>

            {filtered.length > 0 && (
              <div className="mt-4 bg-card rounded-lg border border-border p-4 shadow-card">
                <DataTablePagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default SearchStudents;
