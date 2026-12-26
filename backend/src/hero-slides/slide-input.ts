import { BadRequestException } from '@nestjs/common';

const color = /^#[0-9a-fA-F]{6}$/;
const external = /^https:\/\/[^\s/]+(?:\/[^\s]*)?$/i;

export function safeSlideUrl(value: unknown, target: unknown): string {
  if (typeof value !== 'string' || value.length > 2048)
    throw new BadRequestException('URL inválida');
  const url = value.trim();
  if (!url) return '';
  if (target === 'external') {
    if (!external.test(url))
      throw new BadRequestException('El enlace externo debe usar HTTPS');
    const parsed = new URL(url);
    if (parsed.username || parsed.password)
      throw new BadRequestException('URL inválida');
    return url;
  }
  if (
    !(
      (url.startsWith('/') && !url.startsWith('//')) ||
      /^#[a-zA-Z][\w-]*$/.test(url)
    )
  ) {
    throw new BadRequestException('El enlace interno debe comenzar con / o #');
  }
  if (/[\\\s]/.test(url)) throw new BadRequestException('URL inválida');
  return url;
}

export function slideInput(input: Record<string, unknown>) {
  const text = (key: string, required = false, limit = 2000) => {
    const value = input[key];
    if (value == null && !required) return undefined;
    if (
      typeof value !== 'string' ||
      value.trim().length > limit ||
      (required && !value.trim())
    ) {
      throw new BadRequestException(`${key} inválido`);
    }
    return value.trim();
  };
  const linkTarget = input.linkTarget ?? 'internal';
  const secondaryLinkTarget = input.secondaryLinkTarget ?? 'internal';
  if (
    typeof linkTarget !== 'string' ||
    typeof secondaryLinkTarget !== 'string' ||
    !['internal', 'external'].includes(linkTarget) ||
    !['internal', 'external'].includes(secondaryLinkTarget)
  ) {
    throw new BadRequestException('Tipo de enlace inválido');
  }
  const backgroundColor = text('backgroundColor') ?? '#F7F6F2';
  const textColor = text('textColor') ?? '#191919';
  if (!color.test(backgroundColor) || !color.test(textColor))
    throw new BadRequestException('Color inválido');
  if (typeof input.isActive !== 'boolean')
    throw new BadRequestException('Estado inválido');
  const imageUrl = text('imageUrl', false, 2048) ?? '';
  if (
    imageUrl &&
    !/^https:\/\/res\.cloudinary\.com\//.test(imageUrl) &&
    !(
      imageUrl.startsWith('/') &&
      !imageUrl.startsWith('//') &&
      !/[\\\s]/.test(imageUrl)
    )
  )
    throw new BadRequestException('Imagen inválida');
  const ctaUrl = safeSlideUrl(input.ctaUrl, linkTarget);
  const secondaryCtaText = text('secondaryCtaText', false, 100);
  const secondaryCtaUrl = safeSlideUrl(
    input.secondaryCtaUrl ?? '',
    secondaryLinkTarget,
  );
  if (!ctaUrl || (secondaryCtaText && !secondaryCtaUrl))
    throw new BadRequestException('Destino de botón inválido');
  return {
    title: text('title', true, 180)!,
    titleEn: text('titleEn', false, 180),
    subtitle: text('subtitle', false, 180) ?? '',
    subtitleEn: text('subtitleEn', false, 180),
    description: text('description', true, 1200)!,
    descriptionEn: text('descriptionEn', false, 1200),
    ctaText: text('ctaText', true, 100)!,
    ctaTextEn: text('ctaTextEn', false, 100),
    ctaUrl,
    secondaryCtaText,
    secondaryCtaTextEn: text('secondaryCtaTextEn', false, 100),
    secondaryCtaUrl,
    linkTarget,
    secondaryLinkTarget,
    backgroundColor,
    textColor,
    imageUrl,
    isActive: input.isActive,
  };
}
