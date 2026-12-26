import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BadRequestException } from '@nestjs/common';
import { slideInput } from './slide-input';

@Injectable()
export class HeroSlidesService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.heroSlide.findMany({
      where: { isActive: true },
      orderBy: { order: 'asc' },
    });
  }

  findAllAdmin() {
    return this.prisma.heroSlide.findMany({
      orderBy: { order: 'asc' },
    });
  }

  create(data: Record<string, unknown>) {
    return this.prisma.heroSlide.create({ data: slideInput(data) });
  }

  update(id: string, data: Record<string, unknown>) {
    return this.prisma.heroSlide.update({
      where: { id },
      data: slideInput(data),
    });
  }

  remove(id: string) {
    return this.prisma.heroSlide.delete({ where: { id } });
  }

  async reorder(ids: string[]) {
    if (
      !Array.isArray(ids) ||
      ids.length > 100 ||
      new Set(ids).size !== ids.length ||
      ids.some((id) => typeof id !== 'string')
    ) {
      throw new BadRequestException('Orden inválido');
    }
    const updates = ids.map((id, index) =>
      this.prisma.heroSlide.update({ where: { id }, data: { order: index } }),
    );
    return Promise.all(updates);
  }
}
