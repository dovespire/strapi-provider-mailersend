import { describe, expect, it } from 'vitest';
import { parseEmail, parseEmailList } from '../src/utils/parseEmail';

describe('parseEmail', () => {
  it('parses a bare address', () => {
    expect(parseEmail('jane@example.com')).toEqual({ name: undefined, email: 'jane@example.com' });
  });

  it('trims surrounding whitespace', () => {
    expect(parseEmail('  jane@example.com  ')).toEqual({
      name: undefined,
      email: 'jane@example.com',
    });
  });

  it('parses "Name <email>"', () => {
    expect(parseEmail('Jane Doe <jane@example.com>')).toEqual({
      name: 'Jane Doe',
      email: 'jane@example.com',
    });
  });

  it('strips quotes around the name', () => {
    expect(parseEmail('"Doe, Jane" <jane@example.com>')).toEqual({
      name: 'Doe, Jane',
      email: 'jane@example.com',
    });
  });

  it('trims spaces inside the angle brackets', () => {
    expect(parseEmail('Jane < jane@example.com >')).toEqual({
      name: 'Jane',
      email: 'jane@example.com',
    });
  });

  it('gives no name for "<email>"', () => {
    expect(parseEmail('<jane@example.com>')).toEqual({
      name: undefined,
      email: 'jane@example.com',
    });
  });

  it('treats text after the closing bracket as a bare address', () => {
    expect(parseEmail('Jane <jane@example.com> extra')).toEqual({
      name: undefined,
      email: 'Jane <jane@example.com> extra',
    });
  });
});

describe('parseEmailList', () => {
  it.each([undefined, null, '', []])('returns an empty list for %j', (value) => {
    expect(parseEmailList(value as string | string[] | null | undefined)).toEqual([]);
  });

  it('parses a single address', () => {
    expect(parseEmailList('jane@example.com')).toEqual([
      { name: undefined, email: 'jane@example.com' },
    ]);
  });

  it('splits a comma-separated list and drops empty entries', () => {
    expect(parseEmailList('jane@example.com, John <john@example.com>,, ')).toEqual([
      { name: undefined, email: 'jane@example.com' },
      { name: 'John', email: 'john@example.com' },
    ]);
  });

  it('keeps commas inside quotes', () => {
    expect(parseEmailList('"Doe, Jane" <jane@example.com>, john@example.com')).toEqual([
      { name: 'Doe, Jane', email: 'jane@example.com' },
      { name: undefined, email: 'john@example.com' },
    ]);
  });

  it('keeps commas inside angle brackets', () => {
    expect(parseEmailList('Jane <jane,doe@example.com>')).toEqual([
      { name: 'Jane', email: 'jane,doe@example.com' },
    ]);
  });

  it('accepts an array, and comma-separated lists inside it', () => {
    expect(
      parseEmailList(['Jane <jane@example.com>', 'john@example.com, amy@example.com'])
    ).toEqual([
      { name: 'Jane', email: 'jane@example.com' },
      { name: undefined, email: 'john@example.com' },
      { name: undefined, email: 'amy@example.com' },
    ]);
  });

  it('ignores non-string and empty array items', () => {
    expect(parseEmailList(['', '  ', 42, null, 'jane@example.com'] as unknown as string[])).toEqual(
      [{ name: undefined, email: 'jane@example.com' }]
    );
  });

  it('drops entries whose address is empty', () => {
    expect(parseEmailList('Jane <>, john@example.com')).toEqual([
      { name: undefined, email: 'john@example.com' },
    ]);
  });
});
