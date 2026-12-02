import type { TurnoDiaEntrada } from '../../../domain/entities/asistencia.entity';
import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';

export class GuardarTurnosDiaUseCase {
  constructor(private readonly repository: IAsistenciaRepository) {}

  execute(
    idUsuario: number,
    idCalendario: number,
    diaSemana: number,
    turnos: TurnoDiaEntrada[],
  ) {
    return this.repository.guardarTurnosDia({
      idUsuario,
      idCalendario,
      diaSemana,
      turnos: turnos.map((turno) => ({
        nombre: turno.nombre.trim(),
        horaentrada: turno.horaentrada,
        horasalida: turno.horasalida,
        minutosrefrigerio: turno.minutosrefrigerio,
        minutostolerancia: turno.minutostolerancia,
      })),
    });
  }
}
