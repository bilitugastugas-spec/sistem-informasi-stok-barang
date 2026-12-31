const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

/**
 * Escapes a single CSV field using RFC 4180 quoting and formula-injection neutralization.
 */
function sanitizeAndQuoteCell(value) {
  let str = value === null || value === undefined ? '' : String(value);
  if (FORMULA_PREFIX_REGEX.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replaceAll('"', '""')}"`;
}

/**
 * Builds a UTF-8 BOM CSV string from headers and row arrays.
 */
export function buildCsvDocument(headers, rows) {
  const lines = [headers, ...rows].map((row) =>
    row.map((cell) => sanitizeAndQuoteCell(cell)).join(',')
  );
  return `\ufeff${lines.join('\n')}`;
}
