import { validateConfigUpdate } from './config-contract';

describe('config update contract', () => {
  it('accepts existing settings and bounded footer fields', () => {
    expect(
      validateConfigUpdate({
        site_name: 'Arturo',
        show_blog: 'false',
        primary_color: '#7c3aed',
        footer_link_1_href: '/#contacto',
      }),
    ).toEqual({
      site_name: 'Arturo',
      show_blog: 'false',
      primary_color: '#7c3aed',
      footer_link_1_href: '/#contacto',
    });
  });
  it('keeps legacy multiline descriptions valid', () => {
    expect(
      validateConfigUpdate({ site_description: 'Una línea\nOtra línea' })
        .site_description,
    ).toBe('Una línea\nOtra línea');
  });
  it.each([
    { unknown: 'x' },
    { site_name: '<script>' },
    { site_email: 'invalid' },
    { show_blog: 'yes' },
    { primary_color: 'red' },
    { social_github: 'javascript:alert(1)' },
    { footer_link_1_href: '/admin' },
    { footer_link_1_label_es: 'a'.repeat(81) },
  ])('rejects invalid fields %p', (input) => {
    expect(() => validateConfigUpdate(input)).toThrow();
  });
});
