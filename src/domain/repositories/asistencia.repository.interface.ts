import type {
  AsistenciaPeriodo,
  CierreDiaAsistencia,
  DiaAsistencia,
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
  /** Devuelve el día de hoy del propio colaborador (con `aviso` si corresponde). */
  marcar(
    idUsuario: number,
    orden: number,
    tipo: TipoMarcaAsistencia,
    motivo: string | null,
  ): Promise<DiaAsistencia>;
  /** horaIngreso "HH:MM" que indica el supervisor; null = la hora actual. */
  habilitarTurno(
    idUsuario: number,
    idTrabajador: number,
    orden: number,
    motivo: string | null,
    horaIngreso?: string | null,
  ): Promise<DiaAsistencia>;
  marcarTurnoExtemporaneo(
    entrada: MarcarTurnoExtemporaneoEntrada,
  ): Promise<DiaAsistencia>;
  autorizarExtras(entrada: AutorizarExtrasEntrada): Promise<DiaAsistencia>;
  /** Reemplaza el comentario del día; un texto vacío lo borra. */
  guardarComentarioDia(
    idUsuario: number,
    idTrabajador: number,
    fecha: string,
    texto: string,
  ): Promise<DiaAsistencia>;
  obtenerTurnosCalendario(idCalendario: number): Promise<TurnosCalendario>;
  guardarTurnosDia(entrada: GuardarTurnosDiaEntrada): Promise<TurnosCalendario>;
  /** Rango de fechas inclusivo (máximo 31 días; lo valida SQL). */
  listarPeriodo(
    idUsuario: number,
    idTrabajador: number | null,
    desde: string,
    hasta: string,
  ): Promise<AsistenciaPeriodo>;
  /** Resumen por colaborador de los ids indicados (ya filtrados por alcance), paginado. */
  resumen(
    ids: readonly number[],
    desde: string,
    hasta: string,
    limit: number,
    offset: number,
  ): Promise<ResumenAsistencia>;
  /**
   * Colaboradores con registraasistencia dentro de los alcances concedidos de
   * asistencia.registro.ver (propios, asignados o todos), sin incluir al propio usuario.
   */
  listarTrabajadores(
    idUsuario: number,
    alcances: readonly string[],
  ): Promise<TrabajadorAsistencia[]>;
  /** fecha null = día anterior en hora de Lima (lo resuelve SQL). */
  cerrarDia(fecha: string | null): Promise<CierreDiaAsistencia>;
}
