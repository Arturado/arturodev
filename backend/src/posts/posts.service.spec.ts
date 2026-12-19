import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PostsService } from './posts.service';

describe('PostsService', () => {
  const post = { findMany: jest.fn(), findUnique: jest.fn() };
  const service = new PostsService({ post } as unknown as PrismaService);

  it('filters at the database and preserves category data and ordering', async () => {
    await service.findAll('web');
    expect(post.findMany).toHaveBeenLastCalledWith({
      where: { published: true, category: { slug: 'web' } },
      orderBy: { createdAt: 'desc' },
      include: { category: true },
    });
    await service.findAllAdmin();
    expect(post.findMany).toHaveBeenLastCalledWith({
      orderBy: { createdAt: 'desc' },
      include: { category: true },
    });
    post.findUnique.mockResolvedValue(null);
    await expect(service.findOne('draft')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(post.findUnique).toHaveBeenCalledWith({
      where: { slug: 'draft', published: true },
      include: { category: true },
    });
  });
});
