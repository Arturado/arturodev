import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const DEFAULTS: Record<string, string> = {
  site_name: 'Arturo Vasquez',
  site_title: 'full-stack dev',
  site_description:
    'Senior Full-Stack Developer con más de 10 años de experiencia en desarrollo web.',
  site_email: 'hola@arturodev.info',
  site_location: 'Santiago, Chile',
  site_available: 'true',
  social_github: '',
  social_linkedin: '',
  social_twitter: '',
  primary_color: '#7c3aed',
  show_blog: 'true',
  show_experience: 'true',
  show_portfolio: 'true',
  footer_copyright: '',
  footer_links_v1: '',
  services_editorial_v1: '',
  collaboration_editorial_v1: '',
  featured_projects_v1: '',
  appearance_palette: 'editorial',
  appearance_typography: 'current',
  analytics_v1: '{"version":1,"enabled":true,"gtmId":"GTM-MWH2HPZ6"}',
  footer_link_1_label_es: '',
  footer_link_1_label_en: '',
  footer_link_1_href: '',
  footer_link_2_label_es: '',
  footer_link_2_label_en: '',
  footer_link_2_href: '',
  footer_link_3_label_es: '',
  footer_link_3_label_en: '',
  footer_link_3_href: '',
};

@Injectable()
export class ConfigService {
  constructor(private prisma: PrismaService) {}

  async getAll(): Promise<Record<string, string>> {
    const items = await this.prisma.config.findMany();
    const result = { ...DEFAULTS };
    items.forEach((item) => {
      result[item.key] = item.value;
    });
    return result;
  }

  async get(key: string): Promise<string> {
    const item = await this.prisma.config.findUnique({ where: { key } });
    return item?.value ?? DEFAULTS[key] ?? '';
  }

  async set(key: string, value: string) {
    return this.prisma.config.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }

  async setMany(data: Record<string, string>) {
    const updates = Object.entries(data).map(([key, value]) =>
      this.prisma.config.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      }),
    );
    return Promise.all(updates);
  }
}
