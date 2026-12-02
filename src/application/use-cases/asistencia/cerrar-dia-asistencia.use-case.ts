import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';

export class CerrarDiaAsistenciaUseCase {
  constructor(private readonly repository: IAsistenciaRepository) {}

  execute(fecha: string | null) {
    return this.repository.cerrarDia(fecha);
  }
}
