import { validateSeoDocument } from './seo-contract';

const entry = () => ({
  title: 'Estudio | Servicios',
  description: 'Descripción profesional',
  keywords: ['software', 'web'],
  image: '/opengraph-image',
  ogTitle: '',
  ogDescription: '',
  twitterTitle: '',
  twitterDescription: '',
});
const document = () => ({
  version: 1,
  pages: Object.fromEntries(
    ['home', 'blog', 'curriculum', 'privacy'].map((page) => [
      page,
      { es: entry(), en: entry() },
    ]),
  ),
});

describe('localized SEO contract', () => {
  it('accepts complete neutral or configured localized documents', () => {
    expect(() => validateSeoDocument(JSON.stringify(document()))).not.toThrow();
    const blank = document();
    blank.pages.home.es.title = '';
    blank.pages.home.es.keywords = [];
    blank.pages.home.es.image = '';
    expect(() => validateSeoDocument(JSON.stringify(blank))).not.toThrow();
  });

  it('rejects malformed, active, oversized and incomplete SEO data', () => {
    const badImage = document();
    badImage.pages.home.es.image = 'javascript:alert(1)';
    const markup = document();
    markup.pages.home.es.title = '<script>x</script>';
    const missingLocale = document();
    delete (missingLocale.pages.home as Record<string, unknown>).en;
    const extraKey = document();
    (extraKey.pages.home.es as Record<string, unknown>).unsafe = 'x';
    const tooLong = document();
    tooLong.pages.home.es.description = 'x'.repeat(601);
    for (const value of [
      '{',
      JSON.stringify(badImage),
      JSON.stringify(markup),
      JSON.stringify(missingLocale),
      JSON.stringify(extraKey),
      JSON.stringify(tooLong),
    ]) {
      expect(() => validateSeoDocument(value)).toThrow();
    }
  });
});
