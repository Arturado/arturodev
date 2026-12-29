import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ProjectsService } from './projects.service';
import { sanitizeProjectHtml } from './sanitize-project-html';

describe('ProjectsService', () => {
  const project = {
    findMany: jest.fn().mockResolvedValue([]),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };
  const service = new ProjectsService({ project } as unknown as PrismaService);

  it('filters at the database for public reads and keeps admin ordering', async () => {
    await service.findAll();
    expect(project.findMany).toHaveBeenLastCalledWith({
      where: { published: true },
      orderBy: { order: 'asc' },
    });
    await service.findAllAdmin();
    expect(project.findMany).toHaveBeenLastCalledWith({
      orderBy: { order: 'asc' },
    });
    project.findUnique.mockResolvedValue(null);
    await expect(service.findOne('draft')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(project.findUnique).toHaveBeenCalledWith({
      where: { slug: 'draft', published: true },
    });
  });

  it('sanitizes both languages when writing and reading projects', async () => {
    const input = {
      slug: 'test',
      name: 'Test',
      description: 'Desc',
      year: '2026',
      longDescription:
        '<p onclick="alert(1)">Texto <strong>válido</strong></p><script>alert(2)</script>',
      longDescriptionEn:
        '<a href="javascript:alert(3)">Link</a><img src="https://example.com/a.png" onerror="alert(4)">',
    };
    const cleanDescription = sanitizeProjectHtml(input.longDescription);
    const cleanDescriptionEn = sanitizeProjectHtml(input.longDescriptionEn);
    expect(cleanDescription).toContain('<strong>válido</strong>');
    expect(cleanDescription).not.toMatch(/onclick|<script|alert/i);
    expect(cleanDescriptionEn).not.toMatch(/javascript:|onerror/i);
    expect(cleanDescriptionEn).toContain('https://example.com/a.png');

    project.create.mockResolvedValueOnce(input);
    await service.create(input);
    expect(project.create).toHaveBeenCalledWith({
      data: {
        ...input,
        longDescription: cleanDescription,
        longDescriptionEn: cleanDescriptionEn,
      },
    });

    project.update.mockResolvedValueOnce(input);
    await service.update('id', {
      longDescription: input.longDescription,
      longDescriptionEn: input.longDescriptionEn,
    });
    expect(project.update).toHaveBeenCalledWith({
      where: { id: 'id' },
      data: {
        longDescription: cleanDescription,
        longDescriptionEn: cleanDescriptionEn,
      },
    });

    project.findMany.mockResolvedValueOnce([{ ...input, id: 'legacy' }]);
    const [legacy] = await service.findAllAdmin();
    expect(legacy.longDescription).toBe(cleanDescription);
    expect(legacy.longDescriptionEn).toBe(cleanDescriptionEn);
  });
});
