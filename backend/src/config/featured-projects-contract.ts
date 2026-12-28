import { BadRequestException } from '@nestjs/common';

export function validateFeaturedProjectsJson(raw: string): void {
  if (raw.length > 512) throw new BadRequestException('Destacados inválidos');
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new BadRequestException('Destacados inválidos');
  }
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new BadRequestException('Destacados inválidos');
  const document = value as Record<string, unknown>;
  if (
    Object.keys(document).sort().join(',') !== 'ids,version' ||
    document.version !== 1 ||
    !Array.isArray(document.ids) ||
    document.ids.length > 5 ||
    !document.ids.every(
      (id: unknown) => typeof id === 'string' && /^[a-z0-9_-]{2,64}$/.test(id),
    ) ||
    new Set(document.ids).size !== document.ids.length
  )
    throw new BadRequestException('Destacados inválidos');
}
