import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import type { Server } from 'http';
import { Readable } from 'stream';
import request from 'supertest';
import { DatabaseFunctionService } from '../../infrastructure/database/database-function.service';
import { EnlaceEvidenciaService } from '../../infrastructure/storage/enlace-evidencia.service';
import { MinioStorageService } from '../../infrastructure/storage/minio-storage.service';
import { EvidenciaPublicaController } from '../controllers/evidencia-publica.controller';

describe('GET /evidencias/:id/:firma', () => {
  let app: INestApplication<Server>;
  const executeQuery = jest.fn();
  const leerEvidencia = jest.fn();
  const enlaces = new EnlaceEvidenciaService({
    get: () => 'x'.repeat(32),
  } as never);
  const firma = enlaces.crearUrl(7).split('/').pop()!;

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      controllers: [EvidenciaPublicaController],
      providers: [
        { provide: EnlaceEvidenciaService, useValue: enlaces },
        { provide: DatabaseFunctionService, useValue: { executeQuery } },
        { provide: MinioStorageService, useValue: { leerEvidencia } },
      ],
    }).compile();
    app = modulo.createNestApplication();
    await app.init();
  });
  afterAll(() => app.close());
  beforeEach(() => {
    executeQuery.mockReset().mockResolvedValue([]);
    leerEvidencia.mockReset().mockImplementation(() =>
      Promise.resolve({
        contenido: Readable.from([Buffer.from('img')]),
        tamano: 3,
      }),
    );
  });

  it('entrega la imagen sin sesión y aislada', async () => {
    executeQuery.mockResolvedValue([{ url: 'u', tipomime: 'image/svg+xml' }]);
    const r = await request(app.getHttpServer()).get(`/evidencias/7/${firma}`);
    expect(r.status).toBe(200);
    expect(r.headers['content-type']).toBe('image/svg+xml');
    expect(r.headers['content-security-policy']).toContain('sandbox');
    expect(r.headers['x-content-type-options']).toBe('nosniff');
  });

  it('descarga los tipos que no son imagen', async () => {
    executeQuery.mockResolvedValue([{ url: 'u', tipomime: 'text/html' }]);
    const r = await request(app.getHttpServer()).get(`/evidencias/7/${firma}`);
    expect(r.headers['content-type']).toBe('application/octet-stream');
    expect(r.headers['content-disposition']).toContain('attachment');
  });

  it('no consulta la base si la firma no corresponde a la evidencia', async () => {
    const r = await request(app.getHttpServer()).get(`/evidencias/8/${firma}`);
    expect(r.status).toBe(404);
    expect(executeQuery).not.toHaveBeenCalled();
  });

  it('responde 404 si la evidencia fue eliminada o falta el archivo', async () => {
    const server = app.getHttpServer();
    expect((await request(server).get(`/evidencias/7/${firma}`)).status).toBe(
      404,
    );
    executeQuery.mockResolvedValue([{ url: 'u', tipomime: 'image/webp' }]);
    leerEvidencia.mockResolvedValue(null);
    expect((await request(server).get(`/evidencias/7/${firma}`)).status).toBe(
      404,
    );
  });
});
