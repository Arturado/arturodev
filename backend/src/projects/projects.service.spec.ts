import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ProjectsService } from './projects.service';

describe('ProjectsService', () => {
  const project = { findMany: jest.fn(), findUnique: jest.fn() };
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
});
