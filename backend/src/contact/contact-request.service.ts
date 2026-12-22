import {
  BadRequestException,
  ConflictException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Prisma, Contact } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { verifyRecaptcha } from '../common/verify-recaptcha';
import { CreateContactRequestDto } from './dto/create-contact-request.dto';
import { normalizeRequest, requestHash } from './contact-request.contract';

type Receipt = { accepted: true; requestId: string };

@Injectable()
export class ContactRequestService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateContactRequestDto): Promise<Receipt> {
    const normalized = normalizeRequest(input);
    if (
      !(await verifyRecaptcha(
        input.recaptchaToken,
        input.kind === 'project' ? 'contact_project' : 'contact_call',
        0.7,
      ))
    ) {
      throw new BadRequestException('Invalid verification');
    }
    const contentHash = requestHash(normalized);
    const message =
      normalized.kind === 'project'
        ? String(normalized.payload.description)
        : [
            normalized.payload.reason,
            normalized.payload.availability,
            normalized.payload.message,
          ]
            .filter(Boolean)
            .join('\n');
    try {
      const saved = await this.prisma.contact.create({
        data: {
          name: normalized.contact.name,
          email: normalized.contact.email,
          message,
          kind: normalized.kind,
          schemaVersion: 1,
          categoryId:
            normalized.kind === 'project'
              ? String(normalized.payload.categoryId)
              : null,
          locale: normalized.locale,
          clientRequestId: input.clientRequestId.toLowerCase(),
          contentHash,
          requestData: {
            ...normalized.payload,
            ...(normalized.contact.country || normalized.contact.phone
              ? {
                  contact: {
                    ...(normalized.contact.country
                      ? { country: normalized.contact.country }
                      : {}),
                    ...(normalized.contact.phone
                      ? { phone: normalized.contact.phone }
                      : {}),
                  },
                }
              : {}),
          },
          consentVersion: 'r4-v1',
          consentAcceptedAt: new Date(),
          notificationStatus: 'pending',
          notificationNextAt: new Date(),
        },
        select: { id: true },
      });
      return { accepted: true, requestId: saved.id };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return this.replay(input.clientRequestId.toLowerCase(), contentHash);
      }
      throw new ServiceUnavailableException('Contact requests unavailable');
    }
  }

  private async replay(
    clientRequestId: string,
    contentHash: string,
  ): Promise<Receipt> {
    let existing: Pick<Contact, 'id' | 'contentHash'> | null;
    try {
      existing = await this.prisma.contact.findUnique({
        where: { clientRequestId },
        select: { id: true, contentHash: true },
      });
    } catch {
      throw new ServiceUnavailableException('Contact requests unavailable');
    }
    if (!existing)
      throw new ServiceUnavailableException('Contact requests unavailable');
    if (existing.contentHash !== contentHash)
      throw new ConflictException('Request identifier already used');
    return { accepted: true, requestId: existing.id };
  }
}
