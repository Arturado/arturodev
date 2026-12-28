import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from './prisma/prisma.module';
import { ProjectsModule } from './projects/projects.module';
import { PostsModule } from './posts/posts.module';
import { ContactModule } from './contact/contact.module';
import { AuthModule } from './auth/auth.module';
import { ExperienceModule } from './experience/experience.module';
import { ConfigModule } from './config/config.module';
import { HeroSlidesModule } from './hero-slides/hero-slides.module';
import { AboutModule } from './about/about.module';
import { CategoriesModule } from './categories/categories.module';
import { CommentsModule } from './comments/comments.module';
import { CurriculumModule } from './curriculum/curriculum.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    NestConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    PrismaModule,
    AuthModule,
    ProjectsModule,
    PostsModule,
    ContactModule,
    ExperienceModule,
    ConfigModule,
    HeroSlidesModule,
    AboutModule,
    CategoriesModule,
    CommentsModule,
    CurriculumModule,
    DashboardModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
