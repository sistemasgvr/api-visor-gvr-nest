import type { AuthorizationScope } from '../../ports/authorization.port';
import type { ResumenAsistencia } from '../../../domain/entities/asistencia.entity';
import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';

export interface ResumenAsistenciaEntrada {
  desde: string;
  hasta: string;
  limit: number;
  offset: number;
}

export class ResumenAsistenciaUseCase {
  constructor(private readonly repository: IAsistenciaRepository) {}

  /**
   * Tablero de supervisión: los colaboradores son los mismos que lista el selector
   * (alcance concedido de asistencia.registro.ver, solo quien registra asistencia).
   */
  async execute(
    idUsuario: number,
    alcances: readonly AuthorizationScope[],
    entrada: ResumenAsistenciaEntrada,
  ): Promise<ResumenAsistencia> {
    const trabajadores = alcances.length
      ? await this.repository.listarTrabajadores(idUsuario, alcances)
      : [];
    return this.repository.resumen(
      trabajadores.map((t) => t.idtrabajador),
      entrada.desde,
      entrada.hasta,
      entrada.limit,
      entrada.offset,
    );
  }
}
