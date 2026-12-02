import type {
  IControlOperativoRepository,
  ResumenValidacionMasivaItem,
} from '../../../domain/repositories/control-operativo.repository.interface';

export interface ListarResumenValidacionMasivaInput {
  /** Usuario autenticado; su trabajador es el revisor. */
  idUsuario: number;
  /** Filtro opcional de proyecto. */
  idProyecto?: number | null;
}

/**
 * Vista «Masivo (Gerencia)» de Validación: colaboradores con actividades «Por aprobar»
 * asignadas al usuario autenticado (con_ResumenValidacionMasiva).
 * El permiso `control_operativo.validacion.aprobar_masivo` lo exige el controlador.
 */
export class ListarResumenValidacionMasivaUseCase {
  constructor(
    private readonly controlOperativoRepository: IControlOperativoRepository,
  ) {}

  async execute(
    input: ListarResumenValidacionMasivaInput,
  ): Promise<ResumenValidacionMasivaItem[]> {
    const idRevisor =
      await this.controlOperativoRepository.obtenerIdTrabajadorPorIdUsuario(
        input.idUsuario,
      );
    // Sin trabajador activo no hay actividades asignadas.
    if (idRevisor == null) return [];
    return this.controlOperativoRepository.listarResumenValidacionMasiva(
      idRevisor,
      input.idProyecto ?? null,
    );
  }
}
