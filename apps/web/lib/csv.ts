export function downloadCsv(
  filename: string,
  rows: Record<string, string | number>[],
  options: { isSampleData?: boolean } = {},
): void {
  if (rows.length === 0) return;

  const normalizedRows = options.isSampleData
    ? rows.map((row) => ({ ...row, data_source: 'sample_preview' }))
    : rows;

  const headers = Object.keys(normalizedRows[0] ?? {});
  const lines = [headers.join(',')];
  normalizedRows.forEach((row) => {
    lines.push(headers.map((header) => `"${String(row[header] ?? '').replace(/"/g, '""')}"`).join(','));
  });

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
