import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  PayloadTooLargeException,
  Post,
  Put,
  Req,
  UnsupportedMediaTypeException,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ContactService } from './contact.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { CreateContactRequestDto } from './dto/create-contact-request.dto';
import { ContactRequestService } from './contact-request.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { Request } from 'express';

function hasOnlyKeys(value: unknown, keys: readonly string[]): boolean {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).every((key) => keys.includes(key))
  );
}
@Controller('contact')
export class ContactController {
  constructor(
    private readonly contactService: ContactService,
    private readonly contactRequestService: ContactRequestService,
  ) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  findAll() {
    return this.contactService.findAll();
  }

  @Post()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  create(
    @Body(
      new ValidationPipe({
        expectedType: CreateContactDto,
        whitelist: true,
        forbidNonWhitelisted: true,
        forbidUnknownValues: true,
        transform: true,
      }),
    )
    body: unknown,
  ) {
    return this.contactService.create(body as CreateContactDto);
  }

  @Post('requests')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  createRequest(
    @Headers('content-type') contentType: string | undefined,
    @Req() request: Request,
    @Body(
      new ValidationPipe({
        expectedType: CreateContactRequestDto,
        whitelist: true,
        forbidNonWhitelisted: true,
        forbidUnknownValues: true,
        transform: true,
        exceptionFactory: () =>
          new BadRequestException('Invalid contact request'),
      }),
    )
    body: CreateContactRequestDto,
  ) {
    if (
      contentType?.split(';', 1)[0].trim().toLowerCase() !== 'application/json'
    ) {
      throw new UnsupportedMediaTypeException('Expected JSON');
    }
    if (Buffer.byteLength(JSON.stringify(request.body), 'utf8') > 16_384) {
      throw new PayloadTooLargeException('Contact request too large');
    }
    const raw: unknown = request.body;
    if (
      !hasOnlyKeys(raw, [
        'schemaVersion',
        'kind',
        'clientRequestId',
        'locale',
        'contact',
        'consent',
        'recaptchaToken',
        'payload',
      ]) ||
      !hasOnlyKeys((raw as Record<string, unknown>).contact, [
        'name',
        'email',
        'country',
        'phone',
      ]) ||
      !hasOnlyKeys((raw as Record<string, unknown>).consent, [
        'accepted',
        'version',
      ])
    ) {
      throw new BadRequestException('Invalid contact request');
    }
    return this.contactRequestService.create(body);
  }

  @Put(':id/read')
  @UseGuards(JwtAuthGuard)
  markAsRead(@Param('id') id: string) {
    return this.contactService.markAsRead(id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  remove(@Param('id') id: string) {
    return this.contactService.remove(id);
  }
}
