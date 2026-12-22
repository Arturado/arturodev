import { Test, TestingModule } from '@nestjs/testing';
import { ContactService } from './contact.service';
import { PrismaService } from '../prisma/prisma.service';

describe('ContactService', () => {
  let service: ContactService;
  const findMany = jest.fn();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactService,
        { provide: PrismaService, useValue: { contact: { findMany } } },
      ],
    }).compile();

    service = module.get<ContactService>(ContactService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('adds readable R4 details while preserving the S2 message shape', async () => {
    findMany.mockResolvedValueOnce([
      {
        id: 's2',
        name: 'Legacy',
        email: 'legacy@example.invalid',
        message: 'Hello',
        read: false,
        createdAt: new Date(),
        kind: null,
        categoryId: null,
        requestData: null,
      },
      {
        id: 'r4',
        name: 'Visitor',
        email: 'visitor@example.invalid',
        message: 'Project description',
        read: false,
        createdAt: new Date(),
        kind: 'project',
        categoryId: 'online_store',
        requestData: {
          description: 'Project description',
          answers: { store_goal: 'create' },
        },
      },
    ]);
    const rows = await service.findAll();
    expect(rows[0]).toMatchObject({ id: 's2', message: 'Hello' });
    expect(rows[0]).not.toHaveProperty('r4');
    expect(rows[1].r4).toMatchObject({
      kindLabel: 'Solicitud de proyecto',
      categoryLabel: 'Una tienda online.',
    });
    expect(rows[1]).not.toHaveProperty('requestData');
  });
});
