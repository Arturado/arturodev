import { validateConfigUpdate } from './config-contract';

const pair = (es = 'Texto', en = 'Text') => ({ es, en });
const cta = { label: pair('', ''), href: '' };
const service = {
  id: 'commerce',
  order: 0,
  visible: true,
  icon: 'commerce',
  title: pair(),
  description: pair(),
  detail: pair('', ''),
  cta,
};
const services = {
  version: 1,
  heading: { eyebrow: pair(), title: pair(), description: pair() },
  items: [service],
};
const collaboration = {
  version: 1,
  heading: { eyebrow: pair(), title: pair(), description: pair('', '') },
  modes: [
    {
      id: 'project',
      order: 0,
      visible: true,
      title: pair(),
      description: pair(),
    },
  ],
  method: {
    title: pair(),
    steps: [{ id: 'diagnosis', order: 0, visible: true, text: pair() }],
  },
  cta,
};
const update = (key: string, value: unknown) =>
  validateConfigUpdate({ [key]: JSON.stringify(value) });

describe('editorial Config documents', () => {
  it('accepts versioned documents and intentional empty lists', () => {
    expect(
      update('services_editorial_v1', services).services_editorial_v1,
    ).toBeTruthy();
    expect(
      update('collaboration_editorial_v1', collaboration)
        .collaboration_editorial_v1,
    ).toBeTruthy();
    expect(
      update('services_editorial_v1', { ...services, items: [] }),
    ).toBeTruthy();
    expect(
      update('collaboration_editorial_v1', {
        ...collaboration,
        modes: [],
        method: { ...collaboration.method, steps: [] },
      }),
    ).toBeTruthy();
    expect(
      validateConfigUpdate({
        services_editorial_v1: '',
        collaboration_editorial_v1: '',
      }),
    ).toBeTruthy();
  });
  it.each([
    ['services_editorial_v1', { ...services, version: 2 }],
    [
      'services_editorial_v1',
      { ...services, items: [service, { ...service, order: 1 }] },
    ],
    [
      'services_editorial_v1',
      { ...services, items: [{ ...service, icon: 'html' }] },
    ],
    [
      'services_editorial_v1',
      {
        ...services,
        items: [{ ...service, title: pair('<b>Bad</b>', 'Bad') }],
      },
    ],
    [
      'services_editorial_v1',
      {
        ...services,
        items: [
          { ...service, cta: { label: pair(), href: 'javascript:alert(1)' } },
        ],
      },
    ],
    [
      'collaboration_editorial_v1',
      {
        ...collaboration,
        modes: [{ ...collaboration.modes[0], visible: 'yes' }],
      },
    ],
    [
      'collaboration_editorial_v1',
      {
        ...collaboration,
        method: {
          ...collaboration.method,
          steps: [{ ...collaboration.method.steps[0], order: -1 }],
        },
      },
    ],
  ])('rejects invalid %s document', (key, document) => {
    expect(() => update(key, document)).toThrow();
  });
});
