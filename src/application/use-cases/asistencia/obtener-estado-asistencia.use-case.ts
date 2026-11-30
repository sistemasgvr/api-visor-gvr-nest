import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';

export class ObtenerEstadoAsistenciaUseCase {
  constructor(private readonly repository: IAsistenciaRepository) {}

  execute(idUsuario: number) {
    return this.repository.obtenerEstado(idUsuario);
  }
}
