type ParsedEmail = {
  name?: string;
  email: string;
};

const parseEmail = (email: string): ParsedEmail => {
  // Use a simple string-based approach to avoid regex complexity issues
  const trimmedEmail = email.trim();

  // Check if email contains angle brackets indicating "Name <email>" format
  const lastOpenBracket = trimmedEmail.lastIndexOf('<');
  const lastCloseBracket = trimmedEmail.lastIndexOf('>');

  if (
    lastOpenBracket > -1 &&
    lastCloseBracket > lastOpenBracket &&
    lastCloseBracket === trimmedEmail.length - 1
  ) {
    // Format: "Name <email@domain.com>"
    let name = trimmedEmail.substring(0, lastOpenBracket).trim();
    if (name.length > 1 && name.startsWith('"') && name.endsWith('"')) {
      name = name.slice(1, -1).trim();
    }
    const emailAddr = trimmedEmail.substring(lastOpenBracket + 1, lastCloseBracket).trim();

    return {
      name: name || undefined,
      email: emailAddr,
    };
  }

  // Format: just "email@domain.com"
  return {
    name: undefined,
    email: trimmedEmail,
  };
};

/**
 * Splits a comma-separated address list. Commas inside quotes or angle
 * brackets (for example `"Doe, Jane" <jane@example.com>`) are kept.
 */
const splitAddressList = (value: string): string[] => {
  const parts: string[] = [];
  let current = '';
  let inQuotes = false;
  let inBrackets = false;

  for (const char of value) {
    if (char === '"') inQuotes = !inQuotes;
    else if (char === '<' && !inQuotes) inBrackets = true;
    else if (char === '>' && !inQuotes) inBrackets = false;

    if (char === ',' && !inQuotes && !inBrackets) {
      parts.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  parts.push(current);

  return parts.map((part) => part.trim()).filter(Boolean);
};

/**
 * Parses one address, a comma-separated list or an array of addresses.
 * Empty values give an empty list.
 */
const parseEmailList = (value?: string | string[] | null): ParsedEmail[] => {
  if (!value) return [];
  const items = Array.isArray(value) ? value : [value];

  return items
    .filter((item): item is string => typeof item === 'string')
    .flatMap(splitAddressList)
    .map(parseEmail)
    .filter((parsed) => parsed.email.length > 0);
};

export { parseEmail, parseEmailList };
export type { ParsedEmail };
