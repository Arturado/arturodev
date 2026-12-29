import { INestApplication } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';
import { PrismaService } from '../prisma/prisma.service';
import { sessionFingerprint } from './session-fingerprint';

describe('AuthController upload token verification (HTTP)', () => {
  let app: INestApplication<App>;
  let jwt: JwtService;
  const secret = 'jwt-auth-fixture-only';
  const previousSecret = process.env.JWT_SECRET;
  const authService = {
    login: jest.fn(() => ({ access_token: 'fixture-token' })),
  };
  const user = {
    id: 'admin',
    email: 'fixture@example.invalid',
    password: 'fixture-hash',
  };
  const findUnique = jest.fn<Promise<typeof user | null>, []>(() =>
    Promise.resolve(user),
  );

  beforeAll(async () => {
    process.env.JWT_SECRET = secret;
    const module = await Test.createTestingModule({
      imports: [PassportModule, JwtModule.register({ secret })],
      controllers: [AuthController],
      providers: [
        JwtStrategy,
        { provide: AuthService, useValue: authService },
        { provide: PrismaService, useValue: { user: { findUnique } } },
      ],
    }).compile();
    app = module.createNestApplication({ logger: false });
    await app.init();
    jwt = module.get(JwtService);
  });

  afterAll(async () => {
    await app.close();
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });

  const http = () => request(app.getHttpServer());
  const token = () =>
    jwt.sign({ sub: 'admin', sv: sessionFingerprint(user.password) });

  it('requires the admin JWT and returns a non-cacheable empty success', async () => {
    await http().get('/auth/verify').expect(401);
    await http()
      .get('/auth/verify')
      .set('x-api-key', 'blog-fixture-only')
      .expect(401);
    await http()
      .get('/auth/verify')
      .set('Authorization', 'Bearer invalid')
      .expect(401);
    const expired = jwt.sign(
      { sub: 'admin', sv: sessionFingerprint(user.password) },
      { expiresIn: -1 },
    );
    await http()
      .get('/auth/verify')
      .set('Authorization', `Bearer ${expired}`)
      .expect(401);
    const valid = token();
    await http()
      .get('/auth/verify')
      .set('Authorization', `Bearer ${valid}`)
      .expect('Cache-Control', 'private, no-store')
      .expect(204, '');
  });

  it('rejects tampering and invalid session fingerprints without exposing user data', async () => {
    const valid = token();
    const [header, payload, signature] = valid.split('.');
    const tampered = `${header}.${payload}.${signature.startsWith('a') ? 'b' : 'a'}${signature.slice(1)}`;
    for (const value of [
      tampered,
      jwt.sign({ sub: 'admin', sv: '0'.repeat(64) }),
    ]) {
      const response = await http()
        .get('/auth/verify')
        .set('Authorization', `Bearer ${value}`)
        .expect(401);
      expect(JSON.stringify(response.body)).not.toContain(user.email);
      expect(JSON.stringify(response.body)).not.toContain(user.password);
    }
  });

  it('rejects a deleted user and a changed password, then accepts a fresh token', async () => {
    const valid = token();
    findUnique.mockResolvedValueOnce(null);
    await http()
      .get('/auth/verify')
      .set('Authorization', `Bearer ${valid}`)
      .expect(401);
    user.password = 'changed-hash';
    await http()
      .get('/auth/verify')
      .set('Authorization', `Bearer ${valid}`)
      .expect(401);
    await http()
      .get('/auth/verify')
      .set('Authorization', `Bearer ${token()}`)
      .expect(204);
  });

  it('preserves the login response contract', async () => {
    const login = {
      email: 'fixture@example.invalid',
      password: 'fixture-only',
    };
    await http()
      .post('/auth/login')
      .send(login)
      .expect(201, { access_token: 'fixture-token' });
    expect(authService.login).toHaveBeenCalledWith(login.email, login.password);
  });
});
