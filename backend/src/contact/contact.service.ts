import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { verifyRecaptcha } from '../common/verify-recaptcha';
import { CreateContactDto } from './dto/create-contact.dto';

@Injectable()
export class ContactService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.contact.findMany({
      orderBy: { createdAt: 'desc' },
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

  remove(id: string) {
    return this.prisma.contact.delete({
      where: { id },
    });
  }
}
