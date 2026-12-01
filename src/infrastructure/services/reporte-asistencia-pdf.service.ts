import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { AsistenciaPeriodo } from '../../domain/entities/asistencia.entity';
import { formatLimaDate } from '../../domain/utils/lima-date.util';
import {
  HTML_PDF_GENERATOR,
  type IHtmlPdfGenerator,
} from '../../application/ports/html-pdf-generator.interface';
import type {
  ArchivoReporte,
  ReporteAsistenciaPdfPort,
} from '../../application/ports/reporte-asistencia-pdf.port';
import {
  mapAsistenciaReporte,
  nombreArchivoAsistencia,
} from '../pdf/mappers/asistencia-report.mapper';

@Injectable()
export class ReporteAsistenciaPdfService implements ReporteAsistenciaPdfPort {
  constructor(
    @Inject(HTML_PDF_GENERATOR)
    private readonly htmlPdf: IHtmlPdfGenerator,
  ) {}

  async generar(mes: AsistenciaPeriodo): Promise<ArchivoReporte> {
    const contenido = await this.renderizar([mes]);
    return { contenido, nombreArchivo: nombreArchivoAsistencia(mes, 'pdf') };
  }

  async generarEquipo(
    meses: AsistenciaPeriodo[],
    desde: string,
    hasta: string,
  ): Promise<ArchivoReporte> {
    const contenido = await this.renderizar(meses);
    return {
      contenido,
      nombreArchivo: `asistencia-equipo-${desde}-al-${hasta}.pdf`,
    };
  }

  private renderizar(meses: AsistenciaPeriodo[]): Promise<Buffer> {
    const generado = formatLimaDate(new Date(), 'es-PE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    const firmaEmpleador = this.firmaEmpleador();
    const reportes = meses.map((mes) => {
      const datos = mapAsistenciaReporte(mes, generado);
      return {
        ...datos,
        firmaEmpleador: datos.conFirmaEmpleador ? firmaEmpleador : null,
      };
    });
    return this.htmlPdf.renderPdfFromTemplate(
      'asistencia-report',
      {
        titulo: reportes[0]?.titulo ?? 'REGISTRO DE CONTROL DE ASISTENCIA',
        periodo: reportes[0]?.periodo ?? '',
        reportes,
      },
      {
        format: 'A4',
        landscape: true,
        margin: { top: '10mm', right: '10mm', bottom: '12mm', left: '10mm' },
      },
    );
  }

  private firmaEmpleadorCache: string | null | undefined;

  /** Firma de RR. HH. de GVR (templates/img), leída una vez como data URI. */
  private firmaEmpleador(): string | null {
    if (this.firmaEmpleadorCache !== undefined) return this.firmaEmpleadorCache;
    try {
      const archivo = join(__dirname, '../pdf/html/templates/img/firma-empleador-gvr.png');
      this.firmaEmpleadorCache = `data:image/png;base64,${readFileSync(archivo).toString('base64')}`;
    } catch (error) {
      new Logger(ReporteAsistenciaPdfService.name).warn(
        `Sin firma del empleador para el PDF: ${(error as Error).message}`,
      );
      this.firmaEmpleadorCache = null;
    }
    return this.firmaEmpleadorCache;
  }
}
