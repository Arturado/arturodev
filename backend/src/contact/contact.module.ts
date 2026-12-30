import { Module } from '@nestjs/common';
import { ContactService } from './contact.service';
import { ContactController } from './contact.controller';
import { ContactRequestService } from './contact-request.service';
import { ContactNotificationRepository } from './contact-notification.repository';
import { ContactNotificationController } from './contact-notification.controller';
import { ContactNotificationProcessor } from './contact-notification.processor';
import {
  R4_NOTIFICATION_SENDER,
  ResendNotificationAdapter,
} from './contact-notification.adapter';

@Module({
  providers: [
    ContactService,
    ContactRequestService,
    ContactNotificationRepository,
    ContactNotificationProcessor,
    {
      provide: R4_NOTIFICATION_SENDER,
      useFactory: () =>
        new ResendNotificationAdapter(
          () => ({
            apiKey: process.env.RESEND_API_KEY,
            recipient: process.env.CONTACT_EMAIL?.trim(),
            sender:
              process.env.CONTACT_FROM_EMAIL?.trim() ||
              process.env.CONTACT_EMAIL?.trim(),
          }),
          (...args: Parameters<typeof fetch>) => globalThis.fetch(...args),
        ),
    },
  ],
  controllers: [ContactController, ContactNotificationController],
})
export class ContactModule {}
