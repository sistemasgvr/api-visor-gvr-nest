import {
  TIPOS_MARCA_ASISTENCIA,
  type TipoMarcaAsistencia,
} from '../../../domain/entities/asistencia.entity';
import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';
import { InvalidInputError } from '../../errors/application.error';
import { textoOpcional } from './texto-opcional.util';

export class MarcarAsistenciaUseCase {
  constructor(private readonly repository: IAsistenciaRepository) {}

  /** La hora la pone el servidor; el cliente solo indica el turno y la marca. */
  execute(
    idUsuario: number,
    orden: number,
    tipo: TipoMarcaAsistencia,
    motivo?: string | null,
  ) {
    if (!TIPOS_MARCA_ASISTENCIA.includes(tipo)) {
      throw new InvalidInputError({
        code: 'ASISTENCIA_DATOS_INVALIDOS',
        message: 'Tipo de marca no válido',
      });
    }
    return this.repository.marcar(
      idUsuario,
      orden,
      tipo,
      textoOpcional(motivo),
    );
  }
}
