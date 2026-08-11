export interface BirthDateParts {
  month: string;
  day: string;
  year: string;
}

export function composeBirthDate(parts: BirthDateParts): string {
  const { month, day, year } = parts;
  if (!month || !day || !year) {
    return "";
  }

  const monthNumber = Number(month);
  const dayNumber = Number(day);
  const yearNumber = Number(year);
  if (
    !Number.isInteger(monthNumber) ||
    !Number.isInteger(dayNumber) ||
    !Number.isInteger(yearNumber)
  ) {
    return "";
  }

  const candidate = new Date(Date.UTC(yearNumber, monthNumber - 1, dayNumber));
  if (
    candidate.getUTCFullYear() !== yearNumber ||
    candidate.getUTCMonth() !== monthNumber - 1 ||
    candidate.getUTCDate() !== dayNumber
  ) {
    return "";
  }

  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

export function parseBirthDate(value: string): BirthDateParts {
  if (!value) {
    return { month: "", day: "", year: "" };
  }

  const [year, month, day] = value.split("-");
  return {
    month: month ?? "",
    day: day ?? "",
    year: year ?? "",
  };
}

export function daysInMonth(month: string, year: string): number {
  const monthNumber = Number(month);
  const yearNumber = Number(year);
  if (!monthNumber || !yearNumber) {
    return 31;
  }

  return new Date(Date.UTC(yearNumber, monthNumber, 0)).getUTCDate();
}

export function buildYearOptions(maxAge = 100, minAge = 18): string[] {
  const currentYear = new Date().getUTCFullYear();
  const oldestYear = currentYear - maxAge;
  const youngestYear = currentYear - minAge;
  const years: string[] = [];

  for (let year = youngestYear; year >= oldestYear; year -= 1) {
    years.push(String(year));
  }

  return years;
}

const MONTH_LABELS: Record<"en" | "es", readonly string[]> = {
  en: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
  es: [
    "enero",
    "febrero",
    "marzo",
    "abril",
    "mayo",
    "junio",
    "julio",
    "agosto",
    "septiembre",
    "octubre",
    "noviembre",
    "diciembre",
  ],
};

export function buildMonthOptions(language: "en" | "es"): Array<{ value: string; label: string }> {
  return MONTH_LABELS[language].map((label, index) => ({
    value: String(index + 1).padStart(2, "0"),
    label,
  }));
}

export function buildDayOptions(month: string, year: string): string[] {
  const totalDays = daysInMonth(month, year);
  return Array.from({ length: totalDays }, (_, index) => String(index + 1).padStart(2, "0"));
}
