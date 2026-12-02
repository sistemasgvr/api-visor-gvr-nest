import type { AsistenciaPeriodo } from '../../domain/entities/asistencia.entity';

export const REPORTE_ASISTENCIA_PDF = Symbol('REPORTE_ASISTENCIA_PDF');

export interface ArchivoReporte {
  contenido: Buffer;
  nombreArchivo: string;
}

export interface ReporteAsistenciaPdfPort {
  generar(mes: AsistenciaPeriodo): Promise<ArchivoReporte>;
  generarEquipo(
    meses: AsistenciaPeriodo[],
    desde: string,
    hasta: string,
  ): Promise<ArchivoReporte>;
}
