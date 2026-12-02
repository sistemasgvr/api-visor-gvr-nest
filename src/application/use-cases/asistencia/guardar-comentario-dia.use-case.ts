import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';

export class GuardarComentarioDiaUseCase {
  constructor(private readonly repository: IAsistenciaRepository) {}

  execute(idUsuario: number, idTrabajador: number, fecha: string, texto: string) {
    return this.repository.guardarComentarioDia(
      idUsuario,
      idTrabajador,
      fecha,
      (texto ?? '').trim(),
    );
  }
}
