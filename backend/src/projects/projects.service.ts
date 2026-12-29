import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { sanitizeProjectHtml } from './sanitize-project-html';

function safeProject<
  T extends { longDescription: string; longDescriptionEn?: string | null },
>(project: T): T {
  if (typeof project.longDescription !== 'string') return project;
  return {
    ...project,
    longDescription: sanitizeProjectHtml(project.longDescription),
    longDescriptionEn:
      project.longDescriptionEn == null
        ? project.longDescriptionEn
        : sanitizeProjectHtml(project.longDescriptionEn),
  };
}

@Injectable()
export class ProjectsService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    const projects = await this.prisma.project.findMany({
      where: { published: true },
      orderBy: { order: 'asc' },
    });
    return projects.map(safeProject);
  }

  async findAllAdmin() {
    const projects = await this.prisma.project.findMany({
      orderBy: { order: 'asc' },
    });
    return projects.map(safeProject);
  }

  async findOne(slug: string) {
    const project = await this.prisma.project.findUnique({
      where: { slug, published: true },
    });
    if (!project) throw new NotFoundException('Proyecto no encontrado');
    return safeProject(project);
  }

  async create(data: CreateProjectDto) {
    const project = await this.prisma.project.create({
      data: {
        ...data,
        longDescription: sanitizeProjectHtml(data.longDescription),
        ...(data.longDescriptionEn === undefined
          ? {}
          : {
              longDescriptionEn: sanitizeProjectHtml(data.longDescriptionEn),
            }),
      },
    });
    return safeProject(project);
  }

  async update(id: string, data: UpdateProjectDto) {
    const project = await this.prisma.project.update({
      where: { id },
      data: {
        ...data,
        ...(data.longDescription === undefined
          ? {}
          : {
              longDescription: sanitizeProjectHtml(data.longDescription),
            }),
        ...(data.longDescriptionEn === undefined
          ? {}
          : {
              longDescriptionEn: sanitizeProjectHtml(data.longDescriptionEn),
            }),
      },
    });
    return safeProject(project);
  }

  remove(id: string) {
    return this.prisma.project.delete({
      where: { id },
    });
  }

  async reorder(ids: string[]) {
    const updates = ids.map((id, index) =>
      this.prisma.project.update({
        where: { id },
        data: { order: index },
      }),
    );
    return Promise.all(updates);
  }
}
