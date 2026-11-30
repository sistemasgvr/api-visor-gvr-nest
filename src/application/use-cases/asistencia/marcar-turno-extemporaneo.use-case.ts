import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';
import { textoOpcional } from './texto-opcional.util';

export interface MarcarTurnoExtemporaneoComando {
  idTrabajador: number;
  fecha: string;
  orden: number;
  horaIngreso: string;
  horaSalida: string;
  motivo?: string | null;
}

export class MarcarTurnoExtemporaneoUseCase {
  constructor(private readonly repository: IAsistenciaRepository) {}

  /** Corrección manual de un turno de un día pasado; SQL valida fechas, horas y solapamientos. */
  execute(idUsuario: number, comando: MarcarTurnoExtemporaneoComando) {
    return this.repository.marcarTurnoExtemporaneo({
      idUsuario,
      idTrabajador: comando.idTrabajador,
      fecha: comando.fecha,
      orden: comando.orden,
      horaIngreso: comando.horaIngreso,
      horaSalida: comando.horaSalida,
      motivo: textoOpcional(comando.motivo),
    });
  }
}
