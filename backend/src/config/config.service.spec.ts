import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from './config.service';
import { PrismaService } from '../prisma/prisma.service';

describe('ConfigService', () => {
  let service: ConfigService;
  const findMany = jest.fn();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ConfigService,
        { provide: PrismaService, useValue: { config: { findMany } } },
      ],
    }).compile();

    service = module.get<ConfigService>(ConfigService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('starts with neutral identity and analytics disabled', async () => {
    findMany.mockResolvedValueOnce([]);
    const config = await service.getAll();
    expect(config.site_name).toBe('');
    expect(config.site_email).toBe('');
    expect(config.site_domain).toBe('');
    const analytics: unknown = JSON.parse(config.analytics_v1);
    expect(analytics).toMatchObject({ enabled: false });
  });

  it('preserves the existing installation identity stored in Config', async () => {
    const stored = [
      { key: 'site_name', value: 'Marca existente' },
      { key: 'site_email', value: 'contacto@example.com' },
      {
        key: 'analytics_v1',
        value: '{"version":1,"enabled":true,"gtmId":"GTM-ABC1234"}',
      },
    ];
    findMany.mockResolvedValueOnce(stored);
    const config = await service.getAll();
    for (const item of stored) expect(config[item.key]).toBe(item.value);
  });
});
