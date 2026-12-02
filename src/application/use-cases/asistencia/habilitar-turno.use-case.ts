import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';
import { textoOpcional } from './texto-opcional.util';

export class HabilitarTurnoUseCase {
  constructor(private readonly repository: IAsistenciaRepository) {}

  execute(
    idUsuario: number,
    idTrabajador: number,
    orden: number,
    motivo?: string | null,
    fecha?: string | null,
  ) {
    return this.repository.habilitarTurno(
      idUsuario,
      idTrabajador,
      orden,
      textoOpcional(motivo),
      fecha || null,
    );
  }
}
