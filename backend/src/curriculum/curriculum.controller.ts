import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Put,
  UseGuards,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { validateCurriculum } from './curriculum-input';

@Controller('curriculum')
export class CurriculumController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async publicDocument() {
    const document = await this.prisma.curriculumDocument.findUnique({
      where: { id: 'primary' },
    });
    return document?.published ? document.content : null;
  }

  @Get('admin')
  @UseGuards(JwtAuthGuard)
  async adminDocument() {
    return this.prisma.curriculumDocument.findUnique({
      where: { id: 'primary' },
    });
  }

  @Put('admin')
  @UseGuards(JwtAuthGuard)
  async save(@Body() body: { content: unknown; published: boolean }) {
    const content = validateCurriculum(body.content);
    if (typeof body.published !== 'boolean')
      throw new BadRequestException('Estado inválido');
    if (
      body.published &&
      (!content.contact.name ||
        !content.es.headline ||
        !content.en.headline ||
        !content.es.profile ||
        !content.en.profile)
    ) {
      throw new BadRequestException(
        'Completa los datos principales en ambos idiomas antes de publicar',
      );
    }
    return this.prisma.curriculumDocument.upsert({
      where: { id: 'primary' },
      create: { id: 'primary', content, published: body.published },
      update: { content, published: body.published },
    });
  }
}
