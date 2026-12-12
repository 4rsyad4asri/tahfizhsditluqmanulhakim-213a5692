export function formatStudentName(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("id-ID")
    .replace(/(^|[\s-])(['’]?)(\p{L})/gu, (_, separator: string, apostrophe: string, letter: string) =>
      `${separator}${apostrophe}${letter.toLocaleUpperCase("id-ID")}`,
    );
}
