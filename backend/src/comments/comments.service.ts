import { BadRequestException, Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { verifyRecaptcha } from '../common/verify-recaptcha';
import { CreateCommentDto } from './dto/create-comment.dto';

const publicCommentSelect = {
  id: true,
  postId: true,
  name: true,
  content: true,
  approved: true,
  createdAt: true,
} satisfies Prisma.CommentSelect;

@Injectable()
export class CommentsService {
  constructor(private prisma: PrismaService) {}

  findByPost(postId: string) {
    return this.prisma.comment.findMany({
      where: { postId, approved: true, post: { published: true } },
      orderBy: { createdAt: 'desc' },
      select: publicCommentSelect,
    });
  }

  findAll() {
    return this.prisma.comment.findMany({
      orderBy: { createdAt: 'desc' },
      include: { post: { select: { title: true, slug: true } } },
    });
  }

  async create(data: CreateCommentDto) {
    if (!(await verifyRecaptcha(data.recaptchaToken, 'comment'))) {
      throw new BadRequestException('reCAPTCHA inválido');
    }
    // The server constructs the only relation write. The additional state
    // condition must match at connect time; no visitor-supplied nested data.
    return this.prisma.comment.create({
      data: {
        post: { connect: { id: data.postId, published: true } },
        name: data.name.trim(),
        email: data.email,
        content: data.content.trim(),
        approved: false,
      },
      select: publicCommentSelect,
    });
  }

  approve(id: string) {
    return this.prisma.comment.update({
      where: { id },
      data: { approved: true },
    });
  }

  remove(id: string) {
    return this.prisma.comment.delete({
      where: { id },
    });
  }
}
