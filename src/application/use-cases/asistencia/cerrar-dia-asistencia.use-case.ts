import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';

export class CerrarDiaAsistenciaUseCase {
  constructor(private readonly repository: IAsistenciaRepository) {}

  /**
   * Cron de cierre: marca como incompletos los turnos abiertos de un día pasado.
   * fecha null = día anterior en hora de Lima; SQL rechaza hoy y fechas futuras.
   */
  execute(fecha: string | null) {
    return this.repository.cerrarDia(fecha);
  }
}
