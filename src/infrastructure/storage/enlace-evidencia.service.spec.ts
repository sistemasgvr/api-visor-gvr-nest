import type { ConfigService } from '@nestjs/config';
import { EnlaceEvidenciaService } from './enlace-evidencia.service';

const crear = (clave: string | undefined) =>
  new EnlaceEvidenciaService({
    get: (nombre: string) =>
      nombre === 'EVIDENCIAS_LINK_SECRET' ? clave : 'https://api.test/',
  } as unknown as ConfigService);

describe('EnlaceEvidenciaService', () => {
  const servicio = crear('a'.repeat(32));
  const firmaDe = (id: number) => servicio.crearUrl(id).split('/').pop()!;

  it('genera siempre el mismo enlace, sin vencimiento', () => {
    expect(servicio.crearUrl(15)).toBe(servicio.crearUrl(15));
    expect(servicio.crearUrl(15)).toMatch(
      /^https:\/\/api\.test\/api\/evidencias\/15\/[\w-]{43}$/,
    );
    expect(servicio.esValida(15, firmaDe(15))).toBe(true);
  });

  it('rechaza la firma de otra evidencia, alterada o de otra clave', () => {
    expect(servicio.esValida(16, firmaDe(15))).toBe(false);
    expect(servicio.esValida(15, `${firmaDe(15)}x`)).toBe(false);
    expect(servicio.esValida(15, '')).toBe(false);
    expect(crear('b'.repeat(32)).esValida(15, firmaDe(15))).toBe(false);
  });

  it('no arranca sin una clave suficientemente larga', () => {
    expect(() => crear(undefined)).toThrow('EVIDENCIAS_LINK_SECRET');
    expect(() => crear('corta')).toThrow('EVIDENCIAS_LINK_SECRET');
  });
});
