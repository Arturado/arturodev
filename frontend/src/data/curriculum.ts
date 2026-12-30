import type { CurriculumContent } from '@/components/curriculum/content';

export type CurriculumDocument = {
  contact: { name: string; location: string; phone: string; email: string; website: string; websiteHref: string; github: string; githubHref: string; linkedin: string; linkedinHref: string };
  es: CurriculumContent;
  en: CurriculumContent;
  pdfEs: string;
  pdfEn: string;
};

const emptyLocale = (english: boolean): CurriculumContent => ({
  pageTitle: english ? 'Resume' : 'Currículum',
  headline: '', downloadEs: 'Descargar PDF en español', downloadEn: 'Download PDF in English',
  labels: english
    ? { profile: 'Profile', skills: 'Skills', experience: 'Experience', earlier: 'Earlier experience', education: 'Education', languages: 'Languages' }
    : { profile: 'Perfil', skills: 'Competencias', experience: 'Experiencia', earlier: 'Experiencia anterior', education: 'Educación', languages: 'Idiomas' },
  profile: '', skills: [], experience: [], earlier: [], education: '', languages: '',
});

export const fallbackCurriculum: CurriculumDocument = {
  contact: { name: '', location: '', phone: '', email: '', website: '', websiteHref: '', github: '', githubHref: '', linkedin: '', linkedinHref: '' },
  es: emptyLocale(false), en: emptyLocale(true), pdfEs: '', pdfEn: '',
};

export async function getCurriculum(): Promise<CurriculumDocument | null> {
  try {
    const base = process.env.API_URL || 'http://127.0.0.1:4000/api';
    const response = await fetch(`${base}/curriculum`, { cache: 'no-store' });
    if (!response.ok) return null;
    const data = await response.json();
    if (!data || !data.contact || !data.es || !data.en) return null;
    return data as CurriculumDocument;
  } catch { return null; }
}
