import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';

describe('AuthService', () => {
  let service: AuthService;
  const findUnique = jest.fn();
  const sign = jest.fn((payload: { sub: string; sv: string }) => {
    void payload;
    return 'signed-token';
  });
  const previousSecret = process.env.JWT_SECRET;

  beforeAll(() => {
    process.env.JWT_SECRET = 'jwt-auth-fixture-only';
  });
  afterAll(() => {
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: { user: { findUnique } } },
        { provide: JwtService, useValue: { sign } },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('signs a bounded session without email in the token', async () => {
    const password = await bcrypt.hash('fixture-password', 4);
    findUnique.mockResolvedValueOnce({
      id: 'admin',
      email: 'fixture@example.invalid',
      password,
    });
    expect(
      await service.login('fixture@example.invalid', 'fixture-password'),
    ).toEqual({ access_token: 'signed-token' });
    const payload = sign.mock.calls[0]?.[0];
    expect(payload?.sub).toBe('admin');
    expect(payload?.sv).toMatch(/^[0-9a-f]{64}$/);
  });
});
