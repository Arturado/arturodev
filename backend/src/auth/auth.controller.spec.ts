import { INestApplication } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';

describe('AuthController upload token verification (HTTP)', () => {
  let app: INestApplication<App>;
  let jwt: JwtService;
  const secret = 'jwt-auth-fixture-only';
  const previousSecret = process.env.JWT_SECRET;
  const authService = {
    login: jest.fn(() => ({ access_token: 'fixture-token' })),
  };

  beforeAll(async () => {
    process.env.JWT_SECRET = secret;
    const module = await Test.createTestingModule({
      imports: [PassportModule, JwtModule.register({ secret })],
      controllers: [AuthController],
      providers: [JwtStrategy, { provide: AuthService, useValue: authService }],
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
    const expired = jwt.sign({ sub: 'admin' }, { expiresIn: -1 });
    await http()
      .get('/auth/verify')
      .set('Authorization', `Bearer ${expired}`)
      .expect(401);
    const valid = jwt.sign({ sub: 'admin' });
    await http()
      .get('/auth/verify')
      .set('Authorization', `Bearer ${valid}`)
      .expect('Cache-Control', 'private, no-store')
      .expect(204, '');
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
