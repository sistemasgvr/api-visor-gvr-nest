import type { AuthorizationScope } from '../../ports/authorization.port';
import type { AsistenciaPeriodo } from '../../../domain/entities/asistencia.entity';
import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';
import type { ImagenesReportePort } from '../../ports/imagenes-reporte.port';
import { adjuntarImagenesAsistencia } from '../../helpers/adjuntar-imagenes-asistencia.util';

export class ListarAsistenciaEquipoUseCase {
  constructor(
    private readonly repository: IAsistenciaRepository,
    private readonly imagenes: ImagenesReportePort,
  ) {}

  /**
   * Registro por turnos de todo el equipo visible (mismo alcance que el tablero:
   * asistencia.registro.ver)
   */
  async execute(
    idUsuario: number,
    alcances: readonly AuthorizationScope[],
    desde: string,
    hasta: string,
    incluirImagenes = false,
  ): Promise<AsistenciaPeriodo[]> {
    if (!alcances.length) return [];
    const trabajadores = await this.repository.listarTrabajadores(
      idUsuario,
      alcances,
    );
    const periodos: AsistenciaPeriodo[] = [];
    for (const t of trabajadores) {
      periodos.push(
        await this.repository.listarPeriodo(
          idUsuario,
          t.idtrabajador,
          desde,
          hasta,
        ),
      );
    }
    return incluirImagenes
      ? adjuntarImagenesAsistencia(periodos, this.imagenes)
      : periodos;
  }
}
