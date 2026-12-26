import { slideInput } from './slide-input';

const valid = {
  title: 'Hola',
  description: 'Texto',
  ctaText: 'Ver',
  ctaUrl: '/#work',
  isActive: false,
};
describe('slideInput', () => {
  it('keeps existing fields and safe defaults', () => {
    expect(slideInput(valid)).toMatchObject({
      title: 'Hola',
      isActive: false,
      backgroundColor: '#F7F6F2',
    });
  });
  it('rejects script links and invalid external destinations', () => {
    expect(() =>
      slideInput({ ...valid, ctaUrl: 'javascript:alert(1)' }),
    ).toThrow();
    expect(() =>
      slideInput({
        ...valid,
        ctaUrl: 'http://example.com',
        linkTarget: 'external',
      }),
    ).toThrow();
  });
  it('rejects arbitrary image hosts and incomplete secondary buttons', () => {
    expect(() =>
      slideInput({ ...valid, imageUrl: 'https://example.com/a.png' }),
    ).toThrow();
    expect(() => slideInput({ ...valid, secondaryCtaText: 'Más' })).toThrow();
    expect(() => slideInput({ ...valid, backgroundColor: '#fff' })).toThrow();
  });
});
