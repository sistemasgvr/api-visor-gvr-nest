import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { ForbiddenException, type INestApplication } from '@nestjs/common';
import { createServer, get, type Server } from 'http';
import type { AddressInfo } from 'net';
import request from 'supertest';
import { DocumentAccessService } from '../../application/services/document-access.service';
import { DescargarItemUseCase } from '../../application/use-cases/data-management/items/descargar-item.use-case';
import { JwtAuthGuard } from '../../infrastructure/auth/jwt-auth.guard';
import { HttpClientService } from '../../infrastructure/http/http-client.service';
import { AutodeskApiService } from '../../infrastructure/services/autodesk-api.service';
import { DataManagementItemsController } from '../controllers/data-management-items.controller';

const NOMBRE = 'Diseño "final" €.rar';

describe('Descarga de items', () => {
  let app: INestApplication<Server>;
  let autodesk: Server;
  let origen: string;
  let firmada: URL | undefined;
  let enviarArchivo: Parameters<typeof createServer>[1];
  const assertItem = jest.fn();
  const registrarAccion = jest.fn();

  beforeAll(async () => {
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
    autodesk = createServer((req, res) => {
      const url = new URL(req.url!, origen);
      if (url.pathname === '/archivo') return enviarArchivo!(req, res);
      const version = {
        type: 'versions',
        id: 'v2',
        attributes: { displayName: NOMBRE },
        relationships: {
          storage: { data: { id: 'urn:adsk.objects:os.object:wip/abc.rar' } },
        },
      };
      let cuerpo: unknown;
      if (url.pathname.endsWith('/signeds3download')) {
        firmada = url;
        cuerpo = { url: `${origen}/archivo` };
      } else if (url.pathname.includes('/versions/')) {
        cuerpo = { data: version };
      } else {
        cuerpo = {
          data: {
            attributes: { displayName: NOMBRE },
            relationships: { tip: { data: { id: 'v2' } } },
          },
          included: [version],
        };
      }
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(cuerpo));
    });
    await new Promise<void>((ok) => autodesk.listen(0, '127.0.0.1', ok));
    origen = `http://127.0.0.1:${(autodesk.address() as AddressInfo).port}`;

    const api = new AutodeskApiService(
      new HttpClientService(),
      new ConfigService({ AUTODESK_API_BASE_URL: origen }),
    );
    const modulo = await Test.createTestingModule({
      controllers: [DataManagementItemsController],
      providers: [
        { provide: DocumentAccessService, useValue: { assertItem } },
        {
          provide: DescargarItemUseCase,
          useValue: new DescargarItemUseCase(
            api,
            {
              obtenerToken3LeggedPorUsuario: () =>
                Promise.resolve({
                  tokenAcceso: 't',
                  expiraEn: new Date(Date.now() + 3_600_000),
                }),
            } as never,
            { registrarAccion } as never,
          ),
        },
      ],
    })
      .useMocker(() => ({}))
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();
    app = modulo.createNestApplication();
    app.use((req: { user?: unknown }, _res: unknown, next: () => void) => {
      req.user = { sub: 1, roles: [{ nombre: 'Admin' }] };
      next();
    });
    await app.listen(0, '127.0.0.1');
  });
  afterAll(async () => {
    await app.close();
    autodesk.closeAllConnections();
    await new Promise((ok) => autodesk.close(ok));
    jest.restoreAllMocks();
  });
  beforeEach(() => {
    assertItem.mockReset().mockResolvedValue(undefined);
    registrarAccion.mockReset().mockResolvedValue(undefined);
    firmada = undefined;
    enviarArchivo = (_req, res) => {
      res.setHeader('Content-Length', 7);
      res.end('binario');
    };
  });

  const ruta = '/data-management/items/b.p/i/download';

  it('entrega el archivo íntegro con su tamaño y su nombre', async () => {
    const r = await request(app.getHttpServer()).get(ruta).buffer(true);
    expect(r.status).toBe(200);
    expect(r.headers['content-length']).toBe('7');
    expect((r.body as Buffer).toString()).toBe('binario');
    expect(r.headers['content-disposition']).toBe(
      `attachment; filename="Diseno _final_ _.rar"; filename*=UTF-8''Dise%C3%B1o%20%22final%22%20%E2%82%AC.rar`,
    );
    expect(registrarAccion).toHaveBeenCalledTimes(1);
  });

  it('empieza a enviar antes de que Autodesk termine y corta el origen al cancelar', async () => {
    const origenCerrado = new Promise<void>((ok) => {
      enviarArchivo = (_req, res) => {
        res.once('close', ok);
        res.write('primer fragmento');
      };
    });
    const { port } = app.getHttpServer().address() as AddressInfo;
    await new Promise<void>((ok, fallo) => {
      const cliente = get({ host: '127.0.0.1', port, path: ruta }, (res) => {
        res.once('data', () => {
          cliente.destroy();
          ok();
        });
        res.on('error', () => undefined);
      });
      cliente.on('error', fallo);
    });
    await origenCerrado;
  });

  it('corta la respuesta si Autodesk falla a mitad de la descarga', async () => {
    enviarArchivo = (_req, res) => {
      res.setHeader('Content-Length', 100);
      res.write('parcial', () => res.destroy());
    };
    await expect(
      request(app.getHttpServer()).get(ruta).buffer(true),
    ).rejects.toThrow();
  });

  it('entrega la URL directa de la versión pedida sin descargar el archivo', async () => {
    const descargar = jest.fn();
    enviarArchivo = descargar;
    const r = await request(app.getHttpServer()).get(
      `${ruta}-url?versionId=v2`,
    );
    expect(r.status).toBe(200);
    expect((r.body as { data: unknown }).data).toEqual({
      url: `${origen}/archivo`,
      fileName: NOMBRE,
    });
    expect(firmada?.searchParams.get('response-content-disposition')).toContain(
      'attachment;',
    );
    expect(descargar).not.toHaveBeenCalled();
    expect(registrarAccion).toHaveBeenCalledTimes(1);
  });

  it.each([ruta, `${ruta}-url`])(
    'exige permiso de descarga en %s',
    async (r) => {
      assertItem.mockRejectedValue(new ForbiddenException());
      await request(app.getHttpServer()).get(r).expect(403);
      expect(assertItem).toHaveBeenCalledWith(
        expect.anything(),
        'b.p',
        'i',
        'download',
      );
      expect(firmada).toBeUndefined();
    },
  );
});
