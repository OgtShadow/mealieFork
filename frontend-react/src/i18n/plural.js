/**
 * Chooses a plural form for Polish.
 *
 * Our own messages have four forms: zero | one | few | many. Mealie's messages have two or three and
 * follow the default order (zero | one | other), so they keep the default rule.
 */
export function pluralIndex(count, forms) {
  const n = Math.abs(count);
  if (forms !== 4) {
    return forms === 2 ? (n === 1 ? 0 : 1) : Math.min(n, 2);
  }
  if (n === 0) return 0;
  if (n === 1) return 1;
  const few = n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14);
  return few ? 2 : 3;
}
