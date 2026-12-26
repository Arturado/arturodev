import { CurriculumController } from './curriculum.controller';
import { PrismaService } from '../prisma/prisma.service';

describe('CurriculumController public access', () => {
  const findUnique = jest.fn();
  const controller = new CurriculumController({
    curriculumDocument: { findUnique },
  } as unknown as PrismaService);
  beforeEach(() => findUnique.mockReset());

  it('does not expose draft content', async () => {
    findUnique.mockResolvedValue({
      content: { privateDraft: true },
      published: false,
    });
    await expect(controller.publicDocument()).resolves.toBeNull();
  });

  it('returns published content only', async () => {
    const content = { es: { profile: 'Publicado' } };
    findUnique.mockResolvedValue({ content, published: true });
    await expect(controller.publicDocument()).resolves.toEqual(content);
  });
});
