import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';

export interface RegistrarTurnoHabilitadoEntrada {
  fecha: string;
  orden: number;
  horaIngreso: string;
  horaSalida?: string | null;
}

export class RegistrarTurnoHabilitadoUseCase {
  constructor(private readonly repository: IAsistenciaRepository) {}

  execute(idUsuario: number, entrada: RegistrarTurnoHabilitadoEntrada) {
    return this.repository.registrarTurnoHabilitado(
      idUsuario,
      entrada.fecha,
      entrada.orden,
      entrada.horaIngreso,
      entrada.horaSalida || null,
    );
  }
}
