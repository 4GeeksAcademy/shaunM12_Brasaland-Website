"use client";

import { useEffect, useState } from "react";

import {
  buildDayOptions,
  buildMonthOptions,
  buildYearOptions,
  composeBirthDate,
  parseBirthDate,
  type BirthDateParts,
} from "@/lib/birth-date-picker";
import type { SupportedLanguage } from "@/lib/home-content";
import { registerContent } from "@/lib/register-content";

const EMPTY_PARTS: BirthDateParts = { month: "", day: "", year: "" };

interface BirthDatePickerProps {
  language: SupportedLanguage;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  errorMessage?: string;
}

export function BirthDatePicker({
  language,
  value,
  onChange,
  invalid = false,
  errorMessage,
}: BirthDatePickerProps): React.JSX.Element {
  const copy = registerContent[language];
  const [parts, setParts] = useState<BirthDateParts>(() =>
    value ? parseBirthDate(value) : EMPTY_PARTS,
  );
  const monthOptions = buildMonthOptions(language);
  const yearOptions = buildYearOptions();
  const dayOptions = buildDayOptions(parts.month, parts.year);

  useEffect(() => {
    if (value) {
      setParts(parseBirthDate(value));
      return;
    }

    setParts((current) => (composeBirthDate(current) ? EMPTY_PARTS : current));
  }, [value]);

  function updateParts(next: Partial<BirthDateParts>): void {
    const merged = { ...parts, ...next };
    if (merged.day && merged.month && merged.year) {
      const maxDay = daysInMonthSafe(merged.month, merged.year);
      if (Number(merged.day) > maxDay) {
        merged.day = String(maxDay).padStart(2, "0");
      }
    }

    setParts(merged);
    onChange(composeBirthDate(merged));
  }

  return (
    <div className="register-birth-date">
      <span>{copy.dobLabel}</span>
      <p className="register-field-help">{copy.dobHelp}</p>
      <div className="register-birth-date-grid">
        <label className="register-birth-date-field">
          <span className="register-birth-date-label">{copy.dobMonthLabel}</span>
          <select
            value={parts.month}
            onChange={(event) => updateParts({ month: event.target.value })}
            aria-invalid={invalid}
          >
            <option value="">{copy.dobMonthPlaceholder}</option>
            {monthOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="register-birth-date-field">
          <span className="register-birth-date-label">{copy.dobYearLabel}</span>
          <select
            value={parts.year}
            onChange={(event) => updateParts({ year: event.target.value })}
            aria-invalid={invalid}
          >
            <option value="">{copy.dobYearPlaceholder}</option>
            {yearOptions.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </label>

        <label className="register-birth-date-field">
          <span className="register-birth-date-label">{copy.dobDayLabel}</span>
          <select
            value={parts.day}
            onChange={(event) => updateParts({ day: event.target.value })}
            disabled={!parts.month || !parts.year}
            aria-invalid={invalid}
          >
            <option value="">{copy.dobDayPlaceholder}</option>
            {dayOptions.map((day) => (
              <option key={day} value={day}>
                {Number(day)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {errorMessage ? (
        <span className="register-field-error" role="alert">
          {errorMessage}
        </span>
      ) : null}
    </div>
  );
}

function daysInMonthSafe(month: string, year: string): number {
  const monthNumber = Number(month);
  const yearNumber = Number(year);
  if (!monthNumber || !yearNumber) {
    return 31;
  }

  return new Date(Date.UTC(yearNumber, monthNumber, 0)).getUTCDate();
}
