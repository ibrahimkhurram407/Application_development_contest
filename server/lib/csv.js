/** RFC 4180 CSV. columns: [[keyOrFn, header], ...]. Also neutralises spreadsheet formula injection. */
export function csvCell(v) {
  if (v === null || v === undefined) return '';
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(columns, rows) {
  const head = columns.map(([, h]) => csvCell(h)).join(',');
  const body = rows.map((r) => columns.map(([k]) => csvCell(typeof k === 'function' ? k(r) : r[k])).join(','));
  return [head, ...body].join('\r\n') + '\r\n';
}
