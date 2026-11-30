import { Injectable, Logger } from '@nestjs/common';
import sharp from 'sharp';
import type { ImagenesReportePort } from '../../application/ports/imagenes-reporte.port';
import { MinioStorageService } from '../storage/minio-storage.service';

const MAX_BYTES = 5 * 1024 * 1024;
const TIEMPO_MAXIMO_MS = 8000;

@Injectable()
export class ImagenesReporteService implements ImagenesReportePort {
  private readonly logger = new Logger(ImagenesReporteService.name);

  constructor(private readonly minio: MinioStorageService) {}

  async comoPng(urls: readonly string[]): Promise<Map<string, string | null>> {
    const pares = await Promise.all(
      [...new Set(urls)].map(
        async (url) => [url, await this.leer(url)] as const,
      ),
    );
    return new Map(pares);
  }

  private async leer(guardada: string): Promise<string | null> {
    try {
      const url = await this.minio.resolveViewUrlForEvidenciaStoredUrl(guardada);
      const respuesta = await fetch(url, {
        signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
      });
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      const original = Buffer.from(await respuesta.arrayBuffer());
      if (original.length > MAX_BYTES) throw new Error('imagen demasiado grande');
      const png = await sharp(original)
        .resize({ width: 600, height: 300, fit: 'inside', withoutEnlargement: true })
        .png()
        .toBuffer();
      return `data:image/png;base64,${png.toString('base64')}`;
    } catch (error) {
      this.logger.warn(
        `No se pudo leer la imagen del reporte (${guardada}): ${(error as Error).message}`,
      );
      return null;
    }
  }
}
