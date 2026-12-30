import type {
  DiaValidacionProyecto,
  IControlOperativoRepository,
} from '../../../domain/repositories/control-operativo.repository.interface';

export class ListarDiasValidacionProyectoUseCase {
  constructor(
    private readonly controlOperativoRepository: IControlOperativoRepository,
  ) {}

  async execute(input: {
    idUsuario: number;
    idProyecto: number;
    /** `control_operativo.validacion.ver` con alcance “todos”. */
    accesoTotal: boolean;
  }): Promise<DiaValidacionProyecto[]> {
    const idTrabajadorSesion =
      await this.controlOperativoRepository.obtenerIdTrabajadorPorIdUsuario(
        input.idUsuario,
      );
    if (idTrabajadorSesion == null) return [];
    return this.controlOperativoRepository.listarDiasValidacionProyecto(
      idTrabajadorSesion,
      input.accesoTotal,
      input.idProyecto,
    );
  }
}
