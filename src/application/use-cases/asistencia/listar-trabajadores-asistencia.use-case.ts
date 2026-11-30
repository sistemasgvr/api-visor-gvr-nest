import type { AuthorizationScope } from '../../ports/authorization.port';
import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';

export class ListarTrabajadoresAsistenciaUseCase {
  constructor(private readonly repository: IAsistenciaRepository) {}

  /** `alcances`: los concedidos de `asistencia.registro.ver`; sin alcances no se lista a nadie. */
  async execute(idUsuario: number, alcances: readonly AuthorizationScope[]) {
    if (!alcances.length) return [];
    return this.repository.listarTrabajadores(idUsuario, alcances);
  }
}
