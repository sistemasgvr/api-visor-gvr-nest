import {
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { ContextualAuthorization } from '../../infrastructure/auth/granular-permission.guard';
import { DatabaseFunctionService } from '../../infrastructure/database/database-function.service';
import { EnlaceEvidenciaService } from '../../infrastructure/storage/enlace-evidencia.service';
import { MinioStorageService } from '../../infrastructure/storage/minio-storage.service';

const TIPOS_VISIBLES = new Set([
  'image/webp',
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/svg+xml',
]);

@ApiTags('control-operativo')
@Controller('evidencias')
export class EvidenciaPublicaController {
  constructor(
    private readonly enlaces: EnlaceEvidenciaService,
    private readonly database: DatabaseFunctionService,
    private readonly storage: MinioStorageService,
  ) {}

  @ApiOperation({
    summary: 'Ver evidencia desde un enlace permanente',
    description:
      'Enlace firmado incluido en el Excel del reporte general. Solo da lectura a esa evidencia.',
    security: [],
  })
  @Get(':id/:firma')
  @ContextualAuthorization(
    'Firma HMAC permanente de una única evidencia, emitida en el reporte general',
  )
  async ver(
    @Param('id', ParseIntPipe) id: number,
    @Param('firma') firma: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    // Misma respuesta para firma inválida o evidencia inexistente.
    if (!this.enlaces.esValida(id, firma)) throw this.noDisponible();
    const [archivo] = await this.database.executeQuery<{
      url: string;
      tipomime: string | null;
    }>(
      `SELECT ga.url, ga.tipomime
       FROM public.conactividadevidencia cae
       INNER JOIN public.genarchivo ga ON ga.id = cae.idarchivo AND ga.estado = 1
       WHERE cae.id = $1 AND cae.estado = 1`,
      [id],
    );
    const objeto = archivo
      ? await this.storage.leerEvidencia(archivo.url)
      : null;
    if (!objeto) throw this.noDisponible();

    const tipo = (archivo.tipomime ?? '').toLowerCase();
    const visible = TIPOS_VISIBLES.has(tipo);
    res.set({
      'Cache-Control': 'private, no-cache',
      // Los SVG pueden contener scripts: se muestran aislados y sin ejecutar nada.
      'Content-Security-Policy':
        "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox",
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow',
      'Referrer-Policy': 'no-referrer',
    });
    return new StreamableFile(objeto.contenido, {
      type: visible ? tipo : 'application/octet-stream',
      disposition: visible ? 'inline' : 'attachment',
      length: objeto.tamano,
    });
  }

  private noDisponible() {
    return new NotFoundException('La evidencia no está disponible');
  }
}
