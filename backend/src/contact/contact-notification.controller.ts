import {
  Controller,
  Headers,
  HttpCode,
  Post,
  Req,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import { ContactNotificationProcessor } from './contact-notification.processor';

function authorized(
  header: string | undefined,
  secret: string | undefined,
): boolean {
  if (!secret || secret.length < 16 || !header?.startsWith('Bearer '))
    return false;
  const actual = createHash('sha256').update(header.slice(7)).digest();
  const expected = createHash('sha256').update(secret).digest();
  return timingSafeEqual(actual, expected);
}

@Controller('contact/internal')
export class ContactNotificationController {
  constructor(private readonly processor: ContactNotificationProcessor) {}

  @Post('process')
  @HttpCode(200)
  run(
    @Headers('authorization') authorization: string | undefined,
    @Req() request: Request,
  ) {
    if (!authorized(authorization, process.env.CRON_SECRET)) {
      throw new UnauthorizedException();
    }
    const body: unknown = request.body;
    if (
      body !== undefined &&
      (body === null ||
        typeof body !== 'object' ||
        Array.isArray(body) ||
        Object.keys(body).length > 0)
    ) {
      throw new BadRequestException('Expected empty body');
    }
    return this.processor.run();
  }
}
