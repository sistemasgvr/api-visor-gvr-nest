import type { AuthorizationScope } from '../../ports/authorization.port';
import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';
import type { ReporteAsistenciaPdfPort } from '../../ports/reporte-asistencia-pdf.port';
import { ListarAsistenciaEquipoUseCase } from './listar-asistencia-equipo.use-case';

export class ExportarAsistenciaEquipoPdfUseCase {
  private readonly listarEquipo: ListarAsistenciaEquipoUseCase;

  constructor(
    repository: IAsistenciaRepository,
    private readonly reporte: ReporteAsistenciaPdfPort,
  ) {
    this.listarEquipo = new ListarAsistenciaEquipoUseCase(repository);
  }

  async execute(
    idUsuario: number,
    alcances: readonly AuthorizationScope[],
    desde: string,
    hasta: string,
  ) {
    const periodos = await this.listarEquipo.execute(
      idUsuario,
      alcances,
      desde,
      hasta,
    );
    return this.reporte.generarEquipo(periodos, desde, hasta);
  }
}
