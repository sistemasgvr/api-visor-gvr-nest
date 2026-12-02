import { Injectable } from '@nestjs/common';
import type {
  AsistenciaPeriodo,
  CierreDiaAsistencia,
  DiaAsistencia,
  PendienteRegistroAsistencia,
  EstadoAsistencia,
  ResumenAsistencia,
  TipoMarcaAsistencia,
  TrabajadorAsistencia,
  TurnosCalendario,
} from '../../domain/entities/asistencia.entity';
import type {
  AutorizarExtrasEntrada,
  GuardarTurnosDiaEntrada,
  IAsistenciaRepository,
  MarcarTurnoExtemporaneoEntrada,
} from '../../domain/repositories/asistencia.repository.interface';
import {
  ApplicationFailure,
  ConflictError,
  ForbiddenError,
  InternalError,
  InvalidInputError,
  NotFoundError,
} from '../../application/errors/application.error';
import { DatabaseFunctionService } from '../database/database-function.service';

const MENSAJES_PROPIOS = new Set(['22023', '55000', 'P0002']);

const MENSAJES_PROHIBIDO = new Set([
  'Tu perfil no tiene habilitado el registro de asistencia',
  'El perfil del colaborador no tiene habilitado el registro de asistencia',
  'No puedes re-habilitar tu propio turno',
  'No puedes corregir tu propia asistencia',
  'No puedes autorizar tus propias horas extras',
]);

@Injectable()
export class AsistenciaRepository implements IAsistenciaRepository {
  constructor(private readonly database: DatabaseFunctionService) {}

  obtenerEstado(idUsuario: number) {
    return this.call<EstadoAsistencia>('asis_EstadoAsistencia', [idUsuario]);
  }

  async marcar(
    idUsuario: number,
    orden: number,
    tipo: TipoMarcaAsistencia,
    motivo: string | null,
  ) {
    const dia = await this.call<DiaAsistencia>('asis_MarcarAsistencia', [
      idUsuario,
      orden,
      tipo,
      motivo,
    ]);
    return { ...dia, aviso: dia.aviso ?? null };
  }

  habilitarTurno(
    idUsuario: number,
    idTrabajador: number,
    orden: number,
    motivo: string | null,
    fecha: string | null = null,
  ) {
    return this.call<DiaAsistencia>('asis_HabilitarTurno', [
      idUsuario,
      idTrabajador,
      orden,
      motivo,
      fecha,
    ]);
  }

  registrarTurnoHabilitado(
    idUsuario: number,
    fecha: string,
    orden: number,
    horaIngreso: string,
    horaSalida: string | null,
  ) {
    return this.call<DiaAsistencia>('asis_RegistrarTurnoHabilitado', [
      idUsuario,
      fecha,
      orden,
      horaIngreso,
      horaSalida,
    ]);
  }

  listarPendientesRegistro(idUsuario: number) {
    return this.callLista<PendienteRegistroAsistencia>('asis_ListarPendientesRegistro', [
      idUsuario,
    ]);
  }

  marcarTurnoExtemporaneo(entrada: MarcarTurnoExtemporaneoEntrada) {
    return this.call<DiaAsistencia>('asis_MarcarTurnoExtemporaneo', [
      entrada.idUsuario,
      entrada.idTrabajador,
      entrada.fecha,
      entrada.orden,
      entrada.horaIngreso,
      entrada.horaSalida,
      entrada.motivo,
    ]);
  }

  autorizarExtras(entrada: AutorizarExtrasEntrada) {
    return this.call<DiaAsistencia>('asis_AutorizarExtras', [
      entrada.idUsuario,
      entrada.idTrabajador,
      entrada.fecha,
      entrada.minutos,
      entrada.motivo,
    ]);
  }

  obtenerTurnosCalendario(idCalendario: number) {
    return this.call<TurnosCalendario>('asis_ObtenerTurnosCalendario', [
      idCalendario,
    ]);
  }

  guardarTurnosDia(entrada: GuardarTurnosDiaEntrada) {
    return this.call<TurnosCalendario>('asis_GuardarTurnosDia', [
      entrada.idUsuario,
      entrada.idCalendario,
      entrada.diaSemana,
      JSON.stringify(entrada.turnos),
    ]);
  }

  guardarComentarioDia(
    idUsuario: number,
    idTrabajador: number,
    fecha: string,
    texto: string,
  ) {
    return this.call<DiaAsistencia>('asis_GuardarObservacionDia', [
      idUsuario,
      idTrabajador,
      fecha,
      texto,
    ]);
  }

  listarPeriodo(
    idUsuario: number,
    idTrabajador: number | null,
    desde: string,
    hasta: string,
  ) {
    return this.call<AsistenciaPeriodo>('asis_ListarAsistenciaPeriodo', [
      idUsuario,
      idTrabajador,
      desde,
      hasta,
    ]);
  }

  resumen(
    ids: readonly number[],
    desde: string,
    hasta: string,
    limit: number,
    offset: number,
  ) {
    return this.call<ResumenAsistencia>('asis_ResumenAsistencia', [
      [...ids],
      desde,
      hasta,
      limit,
      offset,
    ]);
  }

  async listarTrabajadores(
    idUsuario: number,
    alcances: readonly string[],
  ): Promise<TrabajadorAsistencia[]> {
    try {
      const filas = await this.database.executeQuery<TrabajadorAsistencia>(
        `SELECT f.* FROM public.tratrabajador actor,
           public."tra_ListarTrabajadoresParaFiltro"(actor.id, $2::text[]) f
         JOIN public.tratrabajador t
           ON t.id = f.idtrabajador AND t.estado = 1 AND t.registraasistencia
         WHERE actor.idusuario = $1 AND actor.estado = 1
           AND f.idtrabajador <> actor.id
         ORDER BY f.nombrecompleto`,
        [idUsuario, [...alcances]],
      );
      return filas ?? [];
    } catch (error: unknown) {
      throw traducirError(error);
    }
  }

  cerrarDia(fecha: string | null) {
    return this.call<CierreDiaAsistencia>('asis_CerrarDia', [fecha]);
  }

  private async callLista<T>(name: string, params: unknown[]): Promise<T[]> {
    try {
      const row = await this.database.callFunctionSingle<Record<string, T[]>>(
        name,
        params,
      );
      const data = row?.[name];
      if (!Array.isArray(data)) {
        throw new InternalError({
          code: 'ASISTENCIA_RESPUESTA_INVALIDA',
          message: 'No se pudo obtener la respuesta de asistencia',
        });
      }
      return data;
    } catch (error: unknown) {
      if (error instanceof ApplicationFailure) throw error;
      throw traducirError(error);
    }
  }

  private async call<T>(name: string, params: unknown[]): Promise<T> {
    try {
      const row = await this.database.callFunctionSingle<Record<string, T>>(
        name,
        params,
      );
      const data = row?.[name];
      if (data == null || typeof data !== 'object' || Array.isArray(data)) {
        throw new InternalError({
          code: 'ASISTENCIA_RESPUESTA_INVALIDA',
          message: 'No se pudo obtener la respuesta de asistencia',
        });
      }
      return data;
    } catch (error: unknown) {
      if (error instanceof ApplicationFailure) throw error;
      throw traducirError(error);
    }
  }
}

export function traducirError(error: unknown): ApplicationFailure {
  const source =
    error && typeof error === 'object'
      ? (error as {
          code?: string;
          message?: string;
          driverError?: { code?: string; message?: string };
        })
      : {};
  const code = source.driverError?.code ?? source.code;
  const texto = source.driverError?.message ?? source.message;
  const propio = code && MENSAJES_PROPIOS.has(code) ? texto : undefined;

  if (code === '42501')
    return new ForbiddenError({
      code: 'ASISTENCIA_NO_PERMITIDA',
      message:
        texto && MENSAJES_PROHIBIDO.has(texto)
          ? texto
          : 'No tienes permiso para esta operación de asistencia',
    });
  if (code === 'P0002')
    return new NotFoundError({
      code: 'ASISTENCIA_NO_ENCONTRADA',
      message: propio ?? 'No se encontró el registro de asistencia',
    });
  if (code === '55000')
    return new ConflictError({
      code: 'ASISTENCIA_OPERACION_NO_PERMITIDA',
      message: propio ?? 'La operación no corresponde en este momento',
    });
  if (code === '23505' || code === '40001' || code === '40P01')
    return new ConflictError({
      code: 'ASISTENCIA_CONCURRENCIA',
      message:
        'Se registró otra operación al mismo tiempo; vuelva a cargar e intente de nuevo',
    });
  if (code === '22023')
    return new InvalidInputError({
      code: 'ASISTENCIA_DATOS_INVALIDOS',
      message: propio ?? 'Revise los datos enviados',
    });
  if (
    code &&
    ['22007', '22008', '22P02', '22003', '23502', '23503', '23514'].includes(
      code,
    )
  )
    return new InvalidInputError({
      code: 'ASISTENCIA_DATOS_INVALIDOS',
      message: 'Revise los datos enviados',
    });
  return new InternalError({
    code: 'ASISTENCIA_ERROR_INTERNO',
    message: 'No se pudo completar la operación de asistencia',
  });
}
