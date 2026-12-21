import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { ContactNotificationController } from './contact-notification.controller';
import { ContactNotificationProcessor } from './contact-notification.processor';

const metrics = {
  claimed: 0,
  sent: 0,
  retry: 0,
  failed: 0,
  skipped: 0,
  stale: 0,
};
const processor = { run: jest.fn(() => Promise.resolve(metrics)) };

describe('R4 internal processor endpoint', () => {
  let app: INestApplication<App>;
  const original = process.env.CRON_SECRET;

  beforeAll(async () => {
    process.env.CRON_SECRET = 'fixture-machine-secret-only';
    const module = await Test.createTestingModule({
      controllers: [ContactNotificationController],
      providers: [
        { provide: ContactNotificationProcessor, useValue: processor },
      ],
    }).compile();
    app = module.createNestApplication({ logger: false });
    await app.init();
  });
  beforeEach(() => jest.clearAllMocks());
  afterAll(async () => {
    await app.close();
    if (original === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = original;
  });

  const post = () =>
    request(app.getHttpServer()).post('/contact/internal/process');

  it('rejects missing or incorrect machine authorization before processing', async () => {
    await post().expect(401);
    await post().set('Authorization', 'Bearer wrong-secret').expect(401);
    expect(processor.run).not.toHaveBeenCalled();
  });

  it('rejects identifiers and bodies even with authorization', async () => {
    await post()
      .set('Authorization', 'Bearer fixture-machine-secret-only')
      .send({ id: 'arbitrary' })
      .expect(400);
    expect(processor.run).not.toHaveBeenCalled();
  });

  it('returns aggregate metrics for an authenticated empty request', async () => {
    await post()
      .set('Authorization', 'Bearer fixture-machine-secret-only')
      .send({})
      .expect(200, metrics);
    expect(processor.run).toHaveBeenCalledTimes(1);
  });

  it('fails closed when the machine secret is not configured', async () => {
    delete process.env.CRON_SECRET;
    try {
      await post()
        .set('Authorization', 'Bearer fixture-machine-secret-only')
        .send({})
        .expect(401);
      expect(processor.run).not.toHaveBeenCalled();
    } finally {
      process.env.CRON_SECRET = 'fixture-machine-secret-only';
    }
  });
});
