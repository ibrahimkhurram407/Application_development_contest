import { describe, it, expect } from 'vitest';
import { toCsv, csvCell } from '../lib/csv.js';

describe('csv', () => {
  it('quotes commas, quotes and newlines', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('two\nlines')).toBe('"two\nlines"');
    expect(csvCell(null)).toBe('');
    expect(csvCell(-5)).toBe('-5');
  });
  it('neutralises spreadsheet formulas', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('@cmd')).toBe("'@cmd");
  });
  it('builds rows from keys and functions', () => {
    expect(toCsv([['a', 'A'], [(r) => r.b * 2, 'B']], [{ a: 'x', b: 2 }])).toBe('A,B\r\nx,4\r\n');
  });
});
