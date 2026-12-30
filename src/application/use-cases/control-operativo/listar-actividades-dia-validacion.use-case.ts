import type {
  ActividadDiaValidacion,
  IControlOperativoRepository,
} from '../../../domain/repositories/control-operativo.repository.interface';

export class ListarActividadesDiaValidacionUseCase {
  constructor(
    private readonly controlOperativoRepository: IControlOperativoRepository,
  ) {}

  async execute(input: {
    idUsuario: number;
    idActividad: number;
    /** `control_operativo.validacion.ver` con alcance “todos”. */
    accesoTotal: boolean;
  }): Promise<ActividadDiaValidacion[]> {
    const idTrabajadorSesion =
      await this.controlOperativoRepository.obtenerIdTrabajadorPorIdUsuario(
        input.idUsuario,
      );
    if (idTrabajadorSesion == null) return [];
    return this.controlOperativoRepository.listarActividadesDiaValidacion(
      idTrabajadorSesion,
      input.accesoTotal,
      input.idActividad,
    );
  }
}
