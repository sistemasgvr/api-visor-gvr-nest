import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';
import { textoOpcional } from './texto-opcional.util';

export class HabilitarTurnoUseCase {
  constructor(private readonly repository: IAsistenciaRepository) {}

  /**
   * Un supervisor re-habilita el turno de hoy de otro colaborador. El permiso y su alcance se
   * validan en el borde HTTP; SQL rechaza actuar sobre el propio turno.
   */
  execute(
    idUsuario: number,
    idTrabajador: number,
    orden: number,
    motivo?: string | null,
  ) {
    return this.repository.habilitarTurno(
      idUsuario,
      idTrabajador,
      orden,
      textoOpcional(motivo),
    );
  }
}
