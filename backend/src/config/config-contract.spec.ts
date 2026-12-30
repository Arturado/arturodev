import { validateConfigUpdate } from './config-contract';

describe('config update contract', () => {
  it('accepts existing settings and bounded footer fields', () => {
    expect(
      validateConfigUpdate({
        site_name: 'Estudio Ejemplo',
        show_blog: 'false',
        primary_color: '#7c3aed',
        footer_link_1_href: '/#contacto',
      }),
    ).toEqual({
      site_name: 'Estudio Ejemplo',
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
  it('accepts configured identity and rejects unsafe public origins', () => {
    expect(
      validateConfigUpdate({
        site_domain: 'https://example.com',
        admin_display_name: 'Editora',
        admin_panel_name: 'Panel',
      }),
    ).toEqual({
      site_domain: 'https://example.com',
      admin_display_name: 'Editora',
      admin_panel_name: 'Panel',
    });
    for (const site_domain of [
      'javascript:alert(1)',
      'https://example.com/path',
      'https://user:pass@example.com',
      'http://example.com',
    ]) {
      expect(() => validateConfigUpdate({ site_domain })).toThrow();
    }
  });
  it('accepts a versioned ordered list of eight complete links', () => {
    const links = Array.from({ length: 8 }, (_, index) => ({
      labelEs: `Enlace ${index}`,
      labelEn: `Link ${index}`,
      href: `/portfolio/project-${index}`,
    }));
    expect(
      validateConfigUpdate({
        footer_links_v1: JSON.stringify({ version: 1, links }),
      }).footer_links_v1,
    ).toBeTruthy();
  });
  it('allows an empty versioned key in legacy GET/PUT round trips', () => {
    expect(validateConfigUpdate({ footer_links_v1: '' })).toEqual({
      footer_links_v1: '',
    });
  });
  it('accepts only a bounded versioned GTM configuration', () => {
    for (const enabled of [true, false]) {
      const analytics_v1 = JSON.stringify({
        version: 1,
        enabled,
        gtmId: 'GTM-MWH2HPZ6',
      });
      expect(validateConfigUpdate({ analytics_v1 })).toEqual({ analytics_v1 });
    }
    for (const value of [
      '',
      'invalid',
      JSON.stringify({ version: 2, enabled: true, gtmId: 'GTM-MWH2HPZ6' }),
      JSON.stringify({ version: 1, enabled: 'true', gtmId: 'GTM-MWH2HPZ6' }),
      JSON.stringify({ version: 1, enabled: true, gtmId: 'G-ABCD1234' }),
      JSON.stringify({
        version: 1,
        enabled: true,
        gtmId: 'GTM-MWH2HPZ6',
        extra: 'x',
      }),
      JSON.stringify({
        version: 1,
        enabled: true,
        gtmId: 'GTM-' + 'A'.repeat(100),
      }),
    ])
      expect(() => validateConfigUpdate({ analytics_v1: value })).toThrow();
  });
  it('accepts only the closed appearance presets', () => {
    for (const appearance_palette of ['editorial', 'neutral', 'warm']) {
      for (const appearance_typography of ['current', 'alternative']) {
        expect(
          validateConfigUpdate({ appearance_palette, appearance_typography }),
        ).toEqual({ appearance_palette, appearance_typography });
      }
    }
    for (const value of ['#315C50', 'custom', '', '<style>'])
      expect(() =>
        validateConfigUpdate({ appearance_palette: value }),
      ).toThrow();
    for (const value of ['serif', '', '<style>'])
      expect(() =>
        validateConfigUpdate({ appearance_typography: value }),
      ).toThrow();
  });
  it.each([
    { version: 2, links: [] },
    {
      version: 1,
      links: Array.from({ length: 9 }, (_, index) => ({
        labelEs: 'ES',
        labelEn: 'EN',
        href: `/portfolio/p-${index}`,
      })),
    },
    { version: 1, links: [{ labelEs: '', labelEn: 'EN', href: '/blog' }] },
    {
      version: 1,
      links: [{ labelEs: 'ES', labelEn: 'EN', href: 'http://example.com' }],
    },
    {
      version: 1,
      links: [
        { labelEs: 'ES', labelEn: 'EN', href: '/blog' },
        { labelEs: 'Otro', labelEn: 'Other', href: '/blog' },
      ],
    },
  ])('rejects malformed or duplicate versioned links %p', (value) => {
    expect(() =>
      validateConfigUpdate({ footer_links_v1: JSON.stringify(value) }),
    ).toThrow();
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
