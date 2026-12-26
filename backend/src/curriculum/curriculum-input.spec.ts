import { validateCurriculum } from './curriculum-input';

const locale = {
  pageTitle: 'CV',
  headline: 'Developer',
  downloadEs: 'ES',
  downloadEn: 'EN',
  labels: {
    profile: 'Profile',
    skills: 'Skills',
    experience: 'Experience',
    earlier: 'Earlier',
    education: 'Education',
    languages: 'Languages',
  },
  profile: 'Text',
  skills: [{ label: 'Frontend', detail: 'React' }],
  experience: [
    { company: 'Acme', role: 'Engineer', period: '2020', points: ['Built'] },
  ],
  earlier: [],
  education: 'School',
  languages: 'Spanish',
};
const valid = {
  contact: {
    name: 'Arturo',
    location: 'Chile',
    phone: '+56 9 1234 5678',
    email: 'a@example.com',
    website: 'site',
    websiteHref: 'https://example.com',
    github: 'github',
    githubHref: 'https://github.com/a',
    linkedin: 'linkedin',
    linkedinHref: 'https://linkedin.com/in/a',
  },
  es: locale,
  en: locale,
  pdfEs: '/Arturo-Vasquez-CV-R2-ES.pdf',
  pdfEn: '/Arturo-Vasquez-CV-R2-EN.pdf',
};

describe('validateCurriculum', () => {
  it('accepts the public CV shape without generating new content', () => {
    expect(validateCurriculum(valid)).toMatchObject({
      es: { skills: [{ label: 'Frontend' }] },
    });
  });
  it('rejects active HTML, unsafe links and arbitrary PDF paths', () => {
    expect(() =>
      validateCurriculum({ ...valid, es: { ...locale, profile: '<script>' } }),
    ).toThrow();
    expect(() =>
      validateCurriculum({
        ...valid,
        contact: { ...valid.contact, websiteHref: 'javascript:alert(1)' },
      }),
    ).toThrow();
    expect(() =>
      validateCurriculum({ ...valid, pdfEn: '/private.pdf' }),
    ).toThrow();
  });
  it('allows local fixture PDFs only outside production', () => {
    const localPdf = '/api/local-cv/es-11111111-1111-4111-8111-111111111111.pdf';
    expect(validateCurriculum({ ...valid, pdfEs: localPdf }).pdfEs).toBe(localPdf);
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      expect(() => validateCurriculum({ ...valid, pdfEs: localPdf })).toThrow();
    } finally {
      process.env.NODE_ENV = previous;
    }
  });
});
