/**
 * Shared helpers for normalizing, sorting, and formatting Solved PYQ exam years.
 * Supports both multi-year arrays (`years: ['2024', '2022']`) and legacy
 * single or comma-separated strings (`year: '2024'` or `'2024, 2022'`).
 */

export const parseYearTokens = (value) => {
  if (Array.isArray(value)) {
    return value.flatMap((entry) => parseYearTokens(entry));
  }
  return String(value ?? '')
    .split(/[,;]+/)
    .map((part) => part.trim())
    .filter(Boolean);
};

export const sortYearsDescending = (years) =>
  [...new Set(years.map((item) => String(item || '').trim()).filter(Boolean))].sort((a, b) => {
    const numA = Number(a);
    const numB = Number(b);
    if (Number.isFinite(numA) && Number.isFinite(numB) && numA !== numB) {
      return numB - numA;
    }
    return b.localeCompare(a);
  });

export const extractSolvedPyqYears = (pyqOrInput) => {
  if (!pyqOrInput) return [];
  if (Array.isArray(pyqOrInput) || typeof pyqOrInput !== 'object') {
    return sortYearsDescending(parseYearTokens(pyqOrInput));
  }
  if (Array.isArray(pyqOrInput.years)) {
    return sortYearsDescending(parseYearTokens(pyqOrInput.years));
  }
  return sortYearsDescending(parseYearTokens(pyqOrInput.year));
};

export const formatSolvedPyqYears = (pyqOrInput) =>
  extractSolvedPyqYears(pyqOrInput).join(', ');
