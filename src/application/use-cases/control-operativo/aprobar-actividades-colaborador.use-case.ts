import { ID_ESTADO_ACTIVIDAD_APROBADO } from '../../../domain/constants/estado-actividad.constants';
import type {
  ActividadOmitidaAprobacionMasiva,
  IControlOperativoRepository,
} from '../../../domain/repositories/control-operativo.repository.interface';
import { ForbiddenError } from '../../errors/application.error';
import { BroadcastPort } from '../../ports/broadcast.port';
import { ApplicationLogger, LoggerFactoryPort } from '../../ports/runtime.port';

export interface AprobarActividadesColaboradorInput {
  /** Usuario autenticado; su trabajador es el revisor. */
  idUsuario: number;
  /** Colaborador cuyas actividades se aprueban. */
  idTrabajador: number;
  /** Si se indica, solo las actividades de ese proyecto (mismo filtro que el resumen). */
  idProyecto?: number | null;
  /** Total «Por aprobar» que vio y confirmó el usuario. */
  totalEsperado: number;
}

export interface AprobarActividadesColaboradorOutput {
  aprobadas: number;
  omitidas: number;
  detalleOmitidas: ActividadOmitidaAprobacionMasiva[];
}

/**
 * Aprobación masiva (vista «Masivo (Gerencia)»): aprueba todas las actividades «Por aprobar»
 * de un colaborador asignadas al usuario autenticado. Cada actividad pasa por
 * con_ValidarActividadV2, con las mismas reglas que la aprobación individual.
 * Avisa al colaborador con una sola notificación (no una por actividad).
 */
export class AprobarActividadesColaboradorUseCase {
  private readonly logger: ApplicationLogger;

  constructor(
    private readonly controlOperativoRepository: IControlOperativoRepository,
    private readonly broadcastService: BroadcastPort,
    private readonly loggerFactory: LoggerFactoryPort,
  ) {
    this.logger = this.loggerFactory.create(
      AprobarActividadesColaboradorUseCase.name,
    );
  }

  async execute(
    input: AprobarActividadesColaboradorInput,
  ): Promise<AprobarActividadesColaboradorOutput> {
    const idRevisor =
      await this.controlOperativoRepository.obtenerIdTrabajadorPorIdUsuario(
        input.idUsuario,
      );
    if (idRevisor == null) {
      throw new ForbiddenError(
        'Su usuario no tiene un trabajador activo para validar actividades',
      );
    }

    const resultado =
      await this.controlOperativoRepository.aprobarActividadesColaborador({
        idUsuario: input.idUsuario,
        idRevisor,
        idTrabajador: input.idTrabajador,
        idProyecto: input.idProyecto ?? null,
        totalEsperado: input.totalEsperado,
      });

    if (resultado.aprobadas > 0 && resultado.referencia) {
      await this.notificarColaborador(
        idRevisor,
        input.idTrabajador,
        resultado.aprobadas,
        resultado.referencia,
      );
    }

    return {
      aprobadas: resultado.aprobadas,
      omitidas: resultado.omitidas,
      detalleOmitidas: resultado.detalleOmitidas,
    };
  }

  /**
   * Una sola notificación «actividad_aprobada» (tipo que el frontend ya muestra), con la
   * última actividad aprobada como contexto de navegación. Un fallo aquí no revierte la aprobación.
   */
  private async notificarColaborador(
    idRevisor: number,
    idTrabajador: number,
    aprobadas: number,
    referencia: { idActividad: number; idJornada: number; idProyecto: number },
  ): Promise<void> {
    try {
      const idUsuarioTrabajador =
        await this.controlOperativoRepository.obtenerIdUsuarioPorIdTrabajador(
          idTrabajador,
        );
      if (idUsuarioTrabajador == null) return;
      const nombreRevisor =
        await this.controlOperativoRepository.obtenerNombreTrabajadorPorId(
          idRevisor,
        );
      this.logger.log(
        `[NOTIF] AprobarActividadesColaborador: aprobadas=${aprobadas} idUsuarioTrabajador=${idUsuarioTrabajador}`,
      );
      await this.broadcastService.emitNotificationToUser(idUsuarioTrabajador, {
        type: 'actividad_aprobada',
        title: 'Actividades aprobadas',
        message:
          aprobadas === 1
            ? 'ha aprobado 1 de tus actividades.'
            : `ha aprobado ${aprobadas} de tus actividades.`,
        reviewedBy: {
          id: idRevisor,
          name: nombreRevisor?.trim() || 'El responsable',
          fotoPerfil: null as string | null,
        },
        idActividad: referencia.idActividad,
        idJornada: referencia.idJornada,
        idProyecto: referencia.idProyecto,
        idTrabajador,
        idEstadoActividad: ID_ESTADO_ACTIVIDAD_APROBADO,
        comentarioValidacion: null,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      this.logger.error(
        'Error al emitir notificación de aprobación masiva:',
        error,
      );
    }
  }
}
