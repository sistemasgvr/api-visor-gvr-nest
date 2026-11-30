import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';
import type { ReporteAsistenciaPdfPort } from '../../ports/reporte-asistencia-pdf.port';
import type { ImagenesReportePort } from '../../ports/imagenes-reporte.port';
import { adjuntarImagenesAsistencia } from '../../helpers/adjuntar-imagenes-asistencia.util';

export class ExportarAsistenciaPdfUseCase {
  constructor(
    private readonly repository: IAsistenciaRepository,
    private readonly reporte: ReporteAsistenciaPdfPort,
    private readonly imagenes: ImagenesReportePort,
  ) {}

  async execute(
    idUsuario: number,
    idTrabajador: number | null,
    desde: string,
    hasta: string,
  ) {
    const asistencia = await this.repository.listarPeriodo(
      idUsuario,
      idTrabajador,
      desde,
      hasta,
    );
    await adjuntarImagenesAsistencia([asistencia], this.imagenes);
    return this.reporte.generar(asistencia);
  }
}
