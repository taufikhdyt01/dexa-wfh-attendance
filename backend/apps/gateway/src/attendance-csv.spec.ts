import { csvCell } from './attendance-csv';

describe('csvCell()', () => {
  it('quotes values and escapes embedded quotes', () => {
    expect(csvCell('Budi "B" Santoso')).toBe('"Budi ""B"" Santoso"');
    expect(csvCell(null)).toBe('""');
    expect(csvCell(42)).toBe('"42"');
  });

  it('neutralises spreadsheet formulas from user input', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('@SUM(A1)')).toBe(`"'@SUM(A1)"`);
  });
});
