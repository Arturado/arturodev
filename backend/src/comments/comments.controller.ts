import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { CommentsService } from './comments.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  CommentPostQueryDto,
  CreateCommentDto,
} from './dto/create-comment.dto';

@Controller('comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Get('admin')
  @UseGuards(JwtAuthGuard)
  findAll() {
    return this.commentsService.findAll();
  }

  // Keep the metatype Object until the parameter pipe so the global whitelist
  // cannot strip fields before this route has a chance to reject them.
  @Get()
  findByPost(
    @Query(
      new ValidationPipe({
        expectedType: CommentPostQueryDto,
        whitelist: true,
        forbidNonWhitelisted: true,
        forbidUnknownValues: true,
        transform: true,
      }),
    )
    query: unknown,
  ) {
    return this.commentsService.findByPost(
      (query as CommentPostQueryDto).postId,
    );
  }

  @Post()
  create(
    @Body(
      new ValidationPipe({
        expectedType: CreateCommentDto,
        whitelist: true,
        forbidNonWhitelisted: true,
        forbidUnknownValues: true,
        transform: true,
      }),
    )
    body: unknown,
  ) {
    return this.commentsService.create(body as CreateCommentDto);
  }

  @Put(':id/approve')
  @UseGuards(JwtAuthGuard)
  approve(@Param('id') id: string) {
    return this.commentsService.approve(id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  remove(@Param('id') id: string) {
    return this.commentsService.remove(id);
  }
}
