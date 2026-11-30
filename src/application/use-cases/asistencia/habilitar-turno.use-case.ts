import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';
import { textoOpcional } from './texto-opcional.util';

export class HabilitarTurnoUseCase {
  constructor(private readonly repository: IAsistenciaRepository) {}

  /**
   * Un supervisor re-habilita el turno de hoy de otro colaborador con la hora de ingreso que
   * indica (sin ella, la hora actual).
   */
  execute(
    idUsuario: number,
    idTrabajador: number,
    orden: number,
    motivo?: string | null,
    horaIngreso?: string | null,
  ) {
    return this.repository.habilitarTurno(
      idUsuario,
      idTrabajador,
      orden,
      textoOpcional(motivo),
      horaIngreso || null,
    );
  }
}
