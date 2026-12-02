import type {
  AsistenciaPeriodo,
  CierreDiaAsistencia,
  DiaAsistencia,
  PendienteRegistroAsistencia,
  EstadoAsistencia,
  ResumenAsistencia,
  TipoMarcaAsistencia,
  TrabajadorAsistencia,
  TurnoDiaEntrada,
  TurnosCalendario,
} from '../entities/asistencia.entity';

export const ASISTENCIA_REPOSITORY = Symbol('ASISTENCIA_REPOSITORY');

export interface MarcarTurnoExtemporaneoEntrada {
  idUsuario: number;
  idTrabajador: number;
  fecha: string;
  orden: number;
  horaIngreso: string;
  horaSalida: string;
  motivo: string | null;
}

export interface AutorizarExtrasEntrada {
  idUsuario: number;
  idTrabajador: number;
  fecha: string;
  minutos: number;
  motivo: string | null;
}

export interface GuardarTurnosDiaEntrada {
  idUsuario: number;
  idCalendario: number;
  diaSemana: number;
  turnos: TurnoDiaEntrada[];
}

export interface IAsistenciaRepository {
  obtenerEstado(idUsuario: number): Promise<EstadoAsistencia>;
  marcar(
    idUsuario: number,
    orden: number,
    tipo: TipoMarcaAsistencia,
    motivo: string | null,
  ): Promise<DiaAsistencia>;
  habilitarTurno(
    idUsuario: number,
    idTrabajador: number,
    orden: number,
    motivo: string | null,
    fecha?: string | null,
  ): Promise<DiaAsistencia>;
  registrarTurnoHabilitado(
    idUsuario: number,
    fecha: string,
    orden: number,
    horaIngreso: string,
    horaSalida: string | null,
  ): Promise<DiaAsistencia>;
  listarPendientesRegistro(idUsuario: number): Promise<PendienteRegistroAsistencia[]>;
  marcarTurnoExtemporaneo(
    entrada: MarcarTurnoExtemporaneoEntrada,
  ): Promise<DiaAsistencia>;
  autorizarExtras(entrada: AutorizarExtrasEntrada): Promise<DiaAsistencia>;
  guardarComentarioDia(
    idUsuario: number,
    idTrabajador: number,
    fecha: string,
    texto: string,
  ): Promise<DiaAsistencia>;
  obtenerTurnosCalendario(idCalendario: number): Promise<TurnosCalendario>;
  guardarTurnosDia(entrada: GuardarTurnosDiaEntrada): Promise<TurnosCalendario>;
  listarPeriodo(
    idUsuario: number,
    idTrabajador: number | null,
    desde: string,
    hasta: string,
  ): Promise<AsistenciaPeriodo>;
  resumen(
    ids: readonly number[],
    desde: string,
    hasta: string,
    limit: number,
    offset: number,
  ): Promise<ResumenAsistencia>;
  listarTrabajadores(
    idUsuario: number,
    alcances: readonly string[],
  ): Promise<TrabajadorAsistencia[]>;
  cerrarDia(fecha: string | null): Promise<CierreDiaAsistencia>;
}
