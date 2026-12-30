import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { inflateRawSync } from 'node:zlib';
import sharp from 'sharp';
import type {
  ActividadInformeServicioLinea,
  DatosReporteActividadesRow,
} from '../../domain/repositories/control-operativo.repository.interface';
import { buildReporteActividadesPrimeraPaginaBuffer } from './reporte-actividades-docx';

/** Lee una entrada del .docx a partir del directorio central del ZIP. */
function leerEntrada(zip: Buffer, nombre: string): string {
  let pos = zip.readUInt32LE(zip.lastIndexOf('PK\x05\x06') + 16);
  while (zip.readUInt32LE(pos) === 0x02014b50) {
    const largoNombre = zip.readUInt16LE(pos + 28);
    const actual = zip.toString('utf8', pos + 46, pos + 46 + largoNombre);
    if (actual === nombre) {
      const local = zip.readUInt32LE(pos + 42);
      const inicio =
        local +
        30 +
        zip.readUInt16LE(local + 26) +
        zip.readUInt16LE(local + 28);
      const datos = zip.subarray(inicio, inicio + zip.readUInt32LE(pos + 20));
      return zip.readUInt16LE(pos + 10) === 0
        ? datos.toString('utf8')
        : inflateRawSync(datos).toString('utf8');
    }
    pos +=
      46 +
      largoNombre +
      zip.readUInt16LE(pos + 30) +
      zip.readUInt16LE(pos + 32);
  }
  throw new Error(`No existe ${nombre}`);
}

describe('buildReporteActividadesPrimeraPaginaBuffer', () => {
  let servidor: Server;
  let base: string;
  let simultaneas = 0;
  let maximo = 0;
  const peticiones: string[] = [];

  beforeAll(async () => {
    const imagen = await sharp({
      create: { width: 20, height: 10, channels: 3, background: 'red' },
    })
      .webp()
      .toBuffer();
    servidor = createServer((req, res) => {
      const ruta = req.url ?? '';
      const previas = peticiones.filter((p) => p === ruta).length;
      peticiones.push(ruta);
      maximo = Math.max(maximo, ++simultaneas);
      const espera = 10 + (Number(/\d+/.exec(ruta)?.[0] ?? 0) % 3) * 15;
      setTimeout(() => {
        simultaneas -= 1;
        if (ruta.includes('saturada') && previas === 0)
          res.writeHead(503).end();
        else if (ruta.includes('ausente')) res.writeHead(404).end();
        else res.writeHead(200, { 'content-type': 'image/webp' }).end(imagen);
      }, espera);
    });
    await new Promise<void>((listo) =>
      servidor.listen(0, '127.0.0.1', () => listo()),
    );
    base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await new Promise((listo) => servidor.close(listo));
  });

  it('descarga en paralelo con límite, conserva el orden y reintenta los fallos temporales', async () => {
    const nombres = Array.from({ length: 20 }, (_, i) => `foto-${i}`);
    nombres[4] = 'ausente-4';
    nombres[7] = 'saturada-7';
    const actividades = [0, 10].map((desde, i) => ({
      diajornada: `2026-11-0${i + 2}`,
      nombreactividad: `Actividad ${i}`,
      evidencias: nombres.slice(desde, desde + 10).map((n) => ({
        nombreOriginal: n,
        url: `${base}/${n}`,
      })),
    })) as unknown as ActividadInformeServicioLinea[];

    const docx = await buildReporteActividadesPrimeraPaginaBuffer({
      row: {} as DatosReporteActividadesRow,
      fechaInicioYmd: '2026-11-01',
      fechaFinYmd: '2026-11-30',
      fechaEmisionYmd: '2026-11-30',
      actividadesDetalle: actividades,
    });
    const xml = leerEntrada(docx, 'word/document.xml');

    const orden = [...xml.matchAll(/(?:foto|ausente|saturada)-\d+/g)].map(
      ([nombre]) => nombre,
    );
    expect([...new Set(orden)]).toEqual(nombres);
    expect(xml.match(/<w:drawing>/g)).toHaveLength(19);
    expect(maximo).toBeGreaterThan(1);
    expect(maximo).toBeLessThanOrEqual(6);
    expect(peticiones.filter((p) => p.includes('saturada'))).toHaveLength(2);
    expect(peticiones.filter((p) => p.includes('ausente'))).toHaveLength(1);
  });
});
