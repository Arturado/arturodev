import { BadRequestException, Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { getCorsOrigins } from '../common/cors-origins';
import { CreateCommentDto } from './dto/create-comment.dto';

const publicCommentSelect = {
  id: true,
  postId: true,
  name: true,
  content: true,
  approved: true,
  createdAt: true,
} satisfies Prisma.CommentSelect;

function isAllowedHostname(hostname: string): boolean {
  return getCorsOrigins().some((origin) => {
    try {
      const url = new URL(origin);
      return (
        (url.protocol === 'https:' || url.protocol === 'http:') &&
        url.hostname === hostname.toLowerCase()
      );
    } catch {
      return false;
    }
  });
}

async function verifyRecaptcha(token: string): Promise<boolean> {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret || !token) return false;

  try {
    const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      redirect: 'error',
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return false;
    const data: unknown = await res.json();
    if (!data || typeof data !== 'object') return false;
    const { success, score, action, hostname } = data as Record<
      string,
      unknown
    >;
    return (
      success === true &&
      typeof score === 'number' &&
      Number.isFinite(score) &&
      score >= 0.5 &&
      score <= 1 &&
      action === 'comment' &&
      typeof hostname === 'string' &&
      isAllowedHostname(hostname)
    );
  } catch {
    return false;
  }
}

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
    if (!(await verifyRecaptcha(data.recaptchaToken))) {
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
