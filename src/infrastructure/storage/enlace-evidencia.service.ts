import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';

const LONGITUD_MINIMA_CLAVE = 32;

/** Enlaces permanentes de lectura para una única evidencia de actividad. */
@Injectable()
export class EnlaceEvidenciaService {
  private readonly clave: string;
  private readonly baseUrl: string;

  constructor(config: ConfigService) {
    this.clave = config.get<string>('EVIDENCIAS_LINK_SECRET')?.trim() ?? '';
    this.baseUrl = (
      config.get<string>('BACKEND_PUBLIC_URL')?.trim() ||
      'http://localhost:4001'
    ).replace(/\/+$/, '');
    if (this.clave.length < LONGITUD_MINIMA_CLAVE)
      throw new Error(
        `EVIDENCIAS_LINK_SECRET debe tener al menos ${LONGITUD_MINIMA_CLAVE} caracteres`,
      );
  }

  crearUrl(idEvidencia: number): string {
    return `${this.baseUrl}/api/evidencias/${idEvidencia}/${this.firmar(idEvidencia)}`;
  }

  esValida(idEvidencia: number, firma: string): boolean {
    const esperada = Buffer.from(this.firmar(idEvidencia));
    const recibida = Buffer.from(firma ?? '');
    return (
      esperada.length === recibida.length && timingSafeEqual(esperada, recibida)
    );
  }

  private firmar(idEvidencia: number): string {
    return createHmac('sha256', this.clave)
      .update(`evidencia-actividad:v1:${idEvidencia}`)
      .digest('base64url');
  }
}
