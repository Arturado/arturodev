import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { verifyRecaptcha } from '../common/verify-recaptcha';
import { CreateContactDto } from './dto/create-contact.dto';
import { presentContact } from './contact-presentation';

@Injectable()
export class ContactService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    const contacts = await this.prisma.contact.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        message: true,
        read: true,
        createdAt: true,
        kind: true,
        categoryId: true,
        requestData: true,
      },
    });
    return contacts.map(({ kind, categoryId, requestData, ...legacy }) => {
      const r4 = presentContact({ kind, categoryId, requestData });
      return { ...legacy, ...(r4 ? { r4 } : {}) };
    });
  }

  async create(data: CreateContactDto) {
    if (!(await verifyRecaptcha(data.recaptchaToken, 'contact', 0.7))) {
      throw new BadRequestException('reCAPTCHA inválido');
    }
    let contact: { id: string };
    try {
      contact = await this.prisma.contact.create({
        data: {
          name: data.name.trim(),
          email: data.email,
          message: data.message.trim(),
        },
        select: { id: true },
      });
    } catch {
      // Prisma errors can contain query parameters, including visitor email.
      throw new ServiceUnavailableException('Contacto no disponible');
    }
    return { ok: true, id: contact.id };
  }

  markAsRead(id: string) {
    return this.prisma.contact.update({
      where: { id },
      data: { read: true },
    });
  }

  async remove(id: string) {
    const record = await this.prisma.contact.findUnique({
      where: { id },
      select: { kind: true },
    });
    if (!record?.kind) {
      return this.prisma.contact.delete({ where: { id } });
    }
    try {
      return await this.prisma.contact.update({
        where: { id },
        data: {
          deletedAt: new Date(),
          notificationStatus: 'cancelled',
          notificationNextAt: null,
          notificationLeaseId: null,
          notificationLeaseUntil: null,
        },
        select: {
          id: true,
          name: true,
          email: true,
          message: true,
          read: true,
          createdAt: true,
        },
      });
    } catch {
      throw new ServiceUnavailableException('Contacto no disponible');
    }
  }
}
