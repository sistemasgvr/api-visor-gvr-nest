import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';

export class ListarPendientesRegistroUseCase {
  constructor(private readonly repository: IAsistenciaRepository) {}

  execute(idUsuario: number) {
    return this.repository.listarPendientesRegistro(idUsuario);
  }
}
