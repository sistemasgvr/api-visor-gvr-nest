import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';

export class GuardarComentarioDiaUseCase {
  constructor(private readonly repository: IAsistenciaRepository) {}

  /**
   * Un supervisor deja (o borra, con texto vacío) el comentario de un día de otro colaborador.
   * El permiso y su alcance se validan en el borde HTTP; SQL rechaza fechas futuras y la propia
   * asistencia.
   */
  execute(idUsuario: number, idTrabajador: number, fecha: string, texto: string) {
    return this.repository.guardarComentarioDia(
      idUsuario,
      idTrabajador,
      fecha,
      (texto ?? '').trim(),
    );
  }
}
