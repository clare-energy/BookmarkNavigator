import React from "react";
import { YearFilterOption, YearCount } from "@/types";

interface YearFilterProps {
  years: number[];
  selectedYear: YearFilterOption;
  onYearChange: (year: YearFilterOption) => void;
  yearCounts?: YearCount[];
}

export default function YearFilter({
  years,
  selectedYear,
  onYearChange,
  yearCounts = []
}: YearFilterProps) {
  // Create a map of years to counts for quick lookup
  const countMap = yearCounts.reduce<Record<number, number>>((acc, { year, count }) => {
    acc[year] = count;
    return acc;
  }, {});

  return (
    <div className="mb-4">
      <label htmlFor="year-filter" className="block text-sm font-medium text-gray-700 mb-1">
        Filter by Year
      </label>
      <select
        id="year-filter"
        className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
        value={selectedYear}
        onChange={(e) => onYearChange(e.target.value)}
      >
        <option value="all">All Years</option>
        {years.map((year) => (
          <option key={year} value={year.toString()}>
            {year}
            {countMap[year] ? ` (${countMap[year]})` : ""}
          </option>
        ))}
      </select>
    </div>
  );
}