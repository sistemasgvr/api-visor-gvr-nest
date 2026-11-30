import { Inject, Injectable } from '@nestjs/common';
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

/**
 * Registro de asistencia con la plantilla HTML asistencia-report (A4 horizontal). La plantilla
 * recorre `reportes`: uno para el registro individual, uno por colaborador para el del equipo.
 */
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
    const reportes = meses.map((mes) => mapAsistenciaReporte(mes, generado));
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
}
