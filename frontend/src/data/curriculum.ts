import { contact, curriculumContent, type CurriculumContent } from '@/components/curriculum/content';

export type CurriculumDocument = {
  contact: { name: string; location: string; phone: string; email: string; website: string; websiteHref: string; github: string; githubHref: string; linkedin: string; linkedinHref: string };
  es: CurriculumContent;
  en: CurriculumContent;
  pdfEs: string;
  pdfEn: string;
};

export const fallbackCurriculum: CurriculumDocument = {
  contact: { name: contact.name, location: contact.location, phone: contact.phone, email: contact.email,
    website: contact.website, websiteHref: contact.websiteHref, github: contact.github,
    githubHref: contact.githubHref, linkedin: contact.linkedin, linkedinHref: contact.linkedinHref },
  es: curriculumContent.es, en: curriculumContent.en,
  pdfEs: '/Arturo-Vasquez-CV-R2-ES.pdf', pdfEn: '/Arturo-Vasquez-CV-R2-EN.pdf',
};

export async function getCurriculum(): Promise<CurriculumDocument> {
  try {
    const base = process.env.API_URL || 'http://127.0.0.1:4000/api';
    const response = await fetch(`${base}/curriculum`, { cache: 'no-store' });
    if (!response.ok) return fallbackCurriculum;
    const data = await response.json();
    if (!data || !data.contact || !data.es || !data.en) return fallbackCurriculum;
    return data as CurriculumDocument;
  } catch { return fallbackCurriculum; }
}
