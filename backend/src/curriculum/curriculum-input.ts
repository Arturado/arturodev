import { BadRequestException } from '@nestjs/common';

type Dict = Record<string, unknown>;
const object = (value: unknown): Dict => {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new BadRequestException('Documento inválido');
  return value as Dict;
};
const string = (value: unknown, max = 4000): string => {
  if (typeof value !== 'string' || value.length > max || /[<>]/.test(value))
    throw new BadRequestException('Texto inválido');
  return value.trim();
};
const list = (value: unknown, max = 50): unknown[] => {
  if (!Array.isArray(value) || value.length > max)
    throw new BadRequestException('Lista inválida');
  return value;
};
const web = (value: unknown): string => {
  const url = string(value, 2048);
  if (!url) return '';
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password)
      throw new Error();
  } catch {
    throw new BadRequestException('Enlace inválido');
  }
  return url;
};
const pdf = (value: unknown): string => {
  const url = string(value, 2048);
  if (/^\/Arturo-Vasquez-(CV-R2-(ES|EN)|Resume|CV)\.pdf$/.test(url)) return url;
  if (process.env.NODE_ENV !== 'production' && /^\/api\/local-cv\/(es|en)-[0-9a-f-]{36}\.pdf$/.test(url)) return url;
  if (
    /^https:\/\/res\.cloudinary\.com\/[^\s]+\/raw\/upload\/[^\s]+\.pdf$/i.test(
      url,
    )
  )
    return url;
  throw new BadRequestException('PDF inválido');
};

export function validateCurriculum(value: unknown) {
  if (JSON.stringify(value ?? '').length > 150_000)
    throw new BadRequestException('Documento demasiado grande');
  const root = object(value);
  const sourceContact = object(root.contact);
  const contact = {
    name: string(sourceContact.name, 160),
    location: string(sourceContact.location, 160),
    phone: string(sourceContact.phone, 80),
    email: string(sourceContact.email, 254),
    website: string(sourceContact.website, 160),
    websiteHref: web(sourceContact.websiteHref),
    github: string(sourceContact.github, 160),
    githubHref: web(sourceContact.githubHref),
    linkedin: string(sourceContact.linkedin, 160),
    linkedinHref: web(sourceContact.linkedinHref),
  };
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email) ||
    !/^\+?[\d ()-]{7,30}$/.test(contact.phone)
  ) {
    throw new BadRequestException('Contacto inválido');
  }
  const locale = (input: unknown) => {
    const data = object(input);
    const labelsSource = object(data.labels);
    const labels = Object.fromEntries(
      [
        'profile',
        'skills',
        'experience',
        'earlier',
        'education',
        'languages',
      ].map((key) => [key, string(labelsSource[key], 120)]),
    );
    return {
      pageTitle: string(data.pageTitle, 120),
      headline: string(data.headline, 240),
      downloadEs: string(data.downloadEs, 120),
      downloadEn: string(data.downloadEn, 120),
      labels,
      profile: string(data.profile, 8000),
      skills: list(data.skills).map((item) => {
        const row = object(item);
        return {
          label: string(row.label, 160),
          detail: string(row.detail, 2000),
        };
      }),
      experience: list(data.experience).map((item) => {
        const row = object(item);
        return {
          company: string(row.company, 200),
          role: string(row.role, 200),
          period: string(row.period, 160),
          points: list(row.points, 30).map((point) => string(point, 2000)),
          note: string(row.note ?? '', 2000),
        };
      }),
      earlier: list(data.earlier).map((item) => {
        const row = object(item);
        return {
          title: string(row.title, 200),
          detail: string(row.detail, 2000),
        };
      }),
      education: string(data.education, 4000),
      educationItems:
        data.educationItems == null
          ? []
          : list(data.educationItems).map((item) => {
              const row = object(item);
              return {
                institution: string(row.institution, 200),
                qualification: string(row.qualification, 200),
                period: string(row.period, 160),
                description: string(row.description, 2000),
              };
            }),
      languages: string(data.languages, 2000),
    };
  };
  return {
    contact,
    es: locale(root.es),
    en: locale(root.en),
    pdfEs: pdf(root.pdfEs),
    pdfEn: pdf(root.pdfEn),
  };
}
