/**
 * Generates a unique tombstone suffix for soft-deleted records so admins
 * can reuse slugs, SKUs, coupon codes, or shortlink codes without needing
 * raw SQL partial unique indexes under `prisma db push`.
 */
export function buildDeletedUniqueValue(
  value: string | null | undefined,
  maxLength = 120,
  timestamp: number = Date.now()
): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const suffix = `--del-${timestamp}`;
  const available = Math.max(1, maxLength - suffix.length);
  return `${trimmed.slice(0, available)}${suffix}`;
}

