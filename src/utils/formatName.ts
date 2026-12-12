export function formatStudentName(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("id-ID")
    .replace(/(^|[\s-])(['’]?)(\p{L})/gu, (_, separator: string, apostrophe: string, letter: string) =>
      `${separator}${apostrophe}${letter.toLocaleUpperCase("id-ID")}`,
    )
    .replace(/(^|[\s-])al(['’])asyi(?=$|[\s-])/giu, (_, separator: string, apostrophe: string) =>
      `${separator}Al${apostrophe}Asyi`,
    );
}
