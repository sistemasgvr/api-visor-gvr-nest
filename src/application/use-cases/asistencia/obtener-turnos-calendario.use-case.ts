import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';

export class ObtenerTurnosCalendarioUseCase {
  constructor(private readonly repository: IAsistenciaRepository) {}

  execute(idCalendario: number) {
    return this.repository.obtenerTurnosCalendario(idCalendario);
  }
}
