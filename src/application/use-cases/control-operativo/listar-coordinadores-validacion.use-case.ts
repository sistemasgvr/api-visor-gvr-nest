import type {
  CoordinadorValidacion,
  IControlOperativoRepository,
} from '../../../domain/repositories/control-operativo.repository.interface';

export class ListarCoordinadoresValidacionUseCase {
  constructor(
    private readonly controlOperativoRepository: IControlOperativoRepository,
  ) {}

  async execute(idUsuario: number): Promise<CoordinadorValidacion[]> {
    const idTrabajadorSesion =
      await this.controlOperativoRepository.obtenerIdTrabajadorPorIdUsuario(
        idUsuario,
      );
    if (idTrabajadorSesion == null) return [];
    return this.controlOperativoRepository.listarCoordinadoresValidacion(
      idTrabajadorSesion,
    );
  }
}
