import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export type DashboardStats = {
  posts: { published: number; drafts: number };
  projects: { published: number; drafts: number };
  messages: { received: number; unread: number };
};

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats(): Promise<DashboardStats> {
    const [
      publishedPosts,
      draftPosts,
      publishedProjects,
      draftProjects,
      receivedMessages,
      unreadMessages,
    ] = await Promise.all([
      this.prisma.post.count({ where: { published: true } }),
      this.prisma.post.count({ where: { published: false } }),
      this.prisma.project.count({ where: { published: true } }),
      this.prisma.project.count({ where: { published: false } }),
      this.prisma.contact.count({ where: { deletedAt: null } }),
      this.prisma.contact.count({ where: { deletedAt: null, read: false } }),
    ]);

    return {
      posts: { published: publishedPosts, drafts: draftPosts },
      projects: { published: publishedProjects, drafts: draftProjects },
      messages: { received: receivedMessages, unread: unreadMessages },
    };
  }
}
