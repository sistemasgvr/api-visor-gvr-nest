import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';

export class ListarAsistenciaPeriodoUseCase {
  constructor(private readonly repository: IAsistenciaRepository) {}

  /**
   * idTrabajador null = el propio colaborador. Ver a otra persona se autoriza antes, en el borde HTTP.
   * El rango (inclusivo, máximo 31 días) lo valida SQL.
   */
  execute(
    idUsuario: number,
    idTrabajador: number | null,
    desde: string,
    hasta: string,
  ) {
    return this.repository.listarPeriodo(idUsuario, idTrabajador, desde, hasta);
  }
}
