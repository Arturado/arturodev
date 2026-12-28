import { validateConfigUpdate } from './config-contract';

describe('featured projects config', () => {
  const update = (value: unknown) =>
    validateConfigUpdate({ featured_projects_v1: JSON.stringify(value) });

  it('accepts an empty legacy key and a versioned selection', () => {
    expect(validateConfigUpdate({ featured_projects_v1: '' })).toEqual({
      featured_projects_v1: '',
    });
    expect(
      update({ version: 1, ids: ['project-one', 'project-two'] })
        .featured_projects_v1,
    ).toBeTruthy();
    expect(update({ version: 1, ids: [] }).featured_projects_v1).toBeTruthy();
  });

  it.each([
    { version: 2, ids: ['project-one'] },
    { version: 1, ids: ['project-one', 'project-one'] },
    { version: 1, ids: ['<script>'] },
    {
      version: 1,
      ids: Array.from({ length: 6 }, (_, index) => `project-${index}`),
    },
    { version: 1, ids: ['project-one'], color: 'red' },
    { version: 1, ids: 'project-one' },
  ])('rejects invalid selection %p', (value) => {
    expect(() => update(value)).toThrow();
  });

  it('rejects malformed JSON and oversized input', () => {
    expect(() => validateConfigUpdate({ featured_projects_v1: '{' })).toThrow();
    expect(() =>
      validateConfigUpdate({ featured_projects_v1: 'x'.repeat(513) }),
    ).toThrow();
  });
});
