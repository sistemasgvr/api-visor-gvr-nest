import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';
import { textoOpcional } from './texto-opcional.util';

export class AutorizarExtrasUseCase {
  constructor(private readonly repository: IAsistenciaRepository) {}

  /** Autoriza minutos de horas extras de un colaborador en una fecha; 0 revoca. */
  execute(
    idUsuario: number,
    idTrabajador: number,
    fecha: string,
    minutos: number,
    motivo?: string | null,
  ) {
    return this.repository.autorizarExtras({
      idUsuario,
      idTrabajador,
      fecha,
      minutos,
      motivo: textoOpcional(motivo),
    });
  }
}
