import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';
import type { ImagenesReportePort } from '../../ports/imagenes-reporte.port';
import { adjuntarImagenesAsistencia } from '../../helpers/adjuntar-imagenes-asistencia.util';

export class ListarAsistenciaPeriodoUseCase {
  constructor(
    private readonly repository: IAsistenciaRepository,
    private readonly imagenes: ImagenesReportePort,
  ) {}

  /**
   * idTrabajador null = el propio colaborador. Ver a otra persona se autoriza antes, en el borde HTTP.
   * El rango (inclusivo, máximo 31 días) lo valida SQL. Con incluirImagenes agrega el logo de la
   * empresa y la firma del colaborador en PNG (para el Excel).
   */
  async execute(
    idUsuario: number,
    idTrabajador: number | null,
    desde: string,
    hasta: string,
    incluirImagenes = false,
  ) {
    const periodo = await this.repository.listarPeriodo(
      idUsuario,
      idTrabajador,
      desde,
      hasta,
    );
    if (incluirImagenes) await adjuntarImagenesAsistencia([periodo], this.imagenes);
    return periodo;
  }
}
