import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';
import type { ReporteAsistenciaPdfPort } from '../../ports/reporte-asistencia-pdf.port';

export class ExportarAsistenciaPdfUseCase {
  constructor(
    private readonly repository: IAsistenciaRepository,
    private readonly reporte: ReporteAsistenciaPdfPort,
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
    return this.reporte.generar(asistencia);
  }
}
