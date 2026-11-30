import type { AuthorizationScope } from '../../ports/authorization.port';
import type { AsistenciaPeriodo } from '../../../domain/entities/asistencia.entity';
import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';

export class ListarAsistenciaEquipoUseCase {
  constructor(private readonly repository: IAsistenciaRepository) {}

  /**
   * Registro por turnos de todo el equipo visible (mismo alcance que el tablero:
   * asistencia.registro.ver)
   */
  async execute(
    idUsuario: number,
    alcances: readonly AuthorizationScope[],
    desde: string,
    hasta: string,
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
    return periodos;
  }
}
