import { describe, expect, it } from "vitest";
import { formatStudentName } from "./formatName";

describe("formatStudentName", () => {
  it.each([
    ["AHMAD ZAIDAN", "Ahmad Zaidan"],
    ["ahmad zaidan", "Ahmad Zaidan"],
    ["aHmAd zAiDaN", "Ahmad Zaidan"],
    ["MUHAMMAD FAWWAZ AR-RASYID", "Muhammad Fawwaz Ar-Rasyid"],
    ["AQILA QURROTA 'AINI", "Aqila Qurrota 'Aini"],
    ["aqila qurrota ’aini", "Aqila Qurrota ’Aini"],
    ["Muthi'Ah Azzahra", "Muthi'ah Azzahra"],
    ["Sa'Ad Abdullah", "Sa'ad Abdullah"],
    ["Syakura Haura 'Ainin", "Syakura Haura 'Ainin"],
    ["Aqila Qurrota 'Aini", "Aqila Qurrota 'Aini"],
    ["MUHAMMAD MAHEER AL'ASYI", "Muhammad Maheer Al'Asyi"],
    ["  AHMAD   ZAIDAN  ", "Ahmad Zaidan"],
  ])("formats %j", (input, expected) => {
    expect(formatStudentName(input)).toBe(expected);
  });
});
