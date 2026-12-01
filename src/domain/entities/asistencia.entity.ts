/** Tipos del JSON que devuelven las funciones asis_* del módulo asistencia (nombres en minúsculas). */
export type TipoMarcaAsistencia = 'ingreso' | 'salida';

export const TIPOS_MARCA_ASISTENCIA: readonly TipoMarcaAsistencia[] = [
  'ingreso',
  'salida',
];

export type EstadoTurnoAsistencia =
  | 'pendiente'
  | 'disponible'
  | 'en_curso'
  | 'completo'
  | 'incompleto';

export type EstadoDiaAsistencia =
  | 'no_laborable'
  | 'futuro'
  | 'pendiente'
  | 'en_curso'
  | 'incompleto'
  | 'completo'
  | 'tardanza';

/** Un turno del día con la foto de su horario y sus marcas. */
export interface TurnoAsistencia {
  idturnoasistencia: number | null;
  orden: number;
  nombre: string;
  horaentrada: string;
  /** Hora desde la que se puede marcar el ingreso (1 hora antes de la entrada). */
  apertura: string;
  horasalida: string;
  minutosrefrigerio: number;
  minutostolerancia: number;
  minutosefectivos: number;
  truncado: boolean;
  ingreso: string | null;
  salida: string | null;
  salidaanticipada: boolean;
  salidafuera: boolean;
  extemporaneo: boolean;
  habilitado: boolean;
  habilitadopor: string | null;
  motivohabilitacion: string | null;
  tardanzarecuperada: boolean;
  completado: boolean;
  minutoslaborados: number;
  minutostardanza: number;
  minutosextras: number;
  /** Cerrado por el cron de cierre del día. */
  incompleto: boolean;
  motivoincompleto: 'sin_ingreso' | 'sin_salida' | null;
  observaciones: string | null;
  puedeingreso: boolean;
  puedesalida: boolean;
  puedehabilitar: boolean;
  estado: EstadoTurnoAsistencia;
}

/** Comentario del día que deja un supervisor (asisdia.observaciones). */
export interface ComentarioDiaAsistencia {
  texto: string;
  por: string | null;
  fecha: string | null;
}

export type TipoEventoDia =
  | 'sin_ingreso'
  | 'sin_salida'
  | 'rehabilitado'
  | 'corregido'
  | 'nota'
  | 'extras';

/** Hecho del día para las observaciones (lo arma asis_DiaTrabajadorJson). */
export interface EventoDiaAsistencia {
  tipo: TipoEventoDia;
  turno?: number;
  por?: string | null;
  fecha?: string | null;
  minutos?: number | null;
  motivo?: string | null;
  automatico?: boolean;
}

export interface DiaAsistencia {
  fecha: string;
  diasemana: number;
  eshoy: boolean;
  tienecalendario: boolean;
  laborable: boolean;
  esferiado: boolean;
  nombreferiado: string | null;
  turnos: TurnoAsistencia[];
  programados: number;
  completados: number;
  minutosregistrados: number;
  minutostardanza: number;
  minutosextras: number;
  siguiente: { orden: number; tipo: TipoMarcaAsistencia } | null;
  puedemarcar: boolean;
  puedehabilitar: boolean;
  horasextrasautorizadas: boolean;
  minutosextrasautorizados: number | null;
  observaciones: string | null;
  comentario: ComentarioDiaAsistencia | null;
  eventos: EventoDiaAsistencia[];
  estado: EstadoDiaAsistencia;
  /** Aviso del marcado (por ejemplo, salida sin autorización de horas extras). */
  aviso?: string | null;
  /** Nombre de quien re-habilitó el turno (respuesta de la re-habilitación). */
  habilitadopor?: string | null;
}

/** Estado de hoy del propio colaborador. */
export interface EstadoAsistencia {
  habilitado: boolean;
  servidor: { fecha: string; hora: string };
  trabajador: { id: number; nombrecompleto: string };
  dia: DiaAsistencia;
}

/** Asistencia de un colaborador en un rango de fechas (máximo 31 días). */
export interface AsistenciaPeriodo {
  trabajador: {
    id: number;
    nombres: string;
    apellidos: string;
    nombrecompleto: string;
    tipodocumento: string | null;
    nrodocumento: string;
    idarea: number | null;
    area: string | null;
    cargo: string | null;
    registraasistencia: boolean;
    idcalendario: number | null;
    calendario: string | null;
    urlfirma?: string | null;
    empresa: {
      razonsocial: string | null;
      ruc: string | null;
      direccion: string | null;
      urllogo?: string | null;
    };
  };
  imagenes?: { logo: string | null; firma: string | null };
  periodo: {
    desde: string;
    hasta: string;
    anio: number;
    mes: number;
    mescompleto: boolean;
  };
  dias: DiaAsistencia[];
  totales: TotalesAsistencia;
}

export interface TotalesAsistencia {
  diaslaborables: number;
  diaslaborados: number;
  turnosprogramados: number;
  turnoscompletados: number;
  diassincompletos: number;
  minutoslaborados: number;
  minutosextras: number;
  minutostardanza: number;
  diastardanza: number;
  diasconextras: number;
}

/** Fila del tablero de supervisión: un colaborador con sus totales del rango. */
export interface ResumenAsistenciaItem {
  trabajador: {
    id: number;
    nombrecompleto: string;
    nrodocumento: string | null;
    cargo: string | null;
    area: string | null;
    calendario: string | null;
  };
  /** Turnos de referencia (hoy o el primer día laborable del rango), p. ej. "08:00–12:00 · 13:00–17:00". */
  horario: string | null;
  turnosdia: number;
  hoy: {
    laborable: boolean;
    programados: number;
    completados: number;
    estado: string;
  };
  totales: TotalesAsistencia;
}

export interface ResumenAsistencia {
  periodo: { desde: string; hasta: string };
  /** Colaboradores dentro del alcance (para paginar). */
  total: number;
  items: ResumenAsistenciaItem[];
  totales: {
    colaboradores: number;
    turnosprogramados: number;
    turnoscompletados: number;
    minutoslaborados: number;
    minutosextras: number;
    minutostardanza: number;
    diassincompletos: number;
    colaboradoresconincompletos: number;
    colaboradorescontardanza: number;
    colaboradoresconextras: number;
  };
  hoy: {
    fecha: string;
    programados: number;
    presentes: number;
    completos: number;
    sinmarcar: number;
  };
}

/** Turno configurado en el calendario (asisturno). */
export interface TurnoCalendario {
  id: number;
  orden: number;
  nombre: string;
  horaentrada: string;
  horasalida: string;
  minutosrefrigerio: number;
  minutostolerancia: number;
  minutosefectivos: number;
}

export interface TurnosCalendario {
  idcalendario: number;
  idversion: number | null;
  /** false: no hay versión publicada y la configuración no se puede guardar. */
  publicada: boolean;
  dias: {
    diasemana: number;
    laborable: boolean;
    horaentrada: string | null;
    horasalida: string | null;
    minutosrefrigerio: number;
    minutosefectivos: number;
    turnos: TurnoCalendario[];
  }[];
}

/** Turno a guardar: el orden es su posición en el arreglo. */
export interface TurnoDiaEntrada {
  nombre: string;
  horaentrada: string;
  horasalida: string;
  minutosrefrigerio: number;
  minutostolerancia: number;
}

/** Resumen del cron de cierre del día. */
export interface CierreDiaAsistencia {
  fecha: string;
  trabajadores: number;
  turnoscerrados: number;
  siningreso: number;
  sinsalida: number;
}

/** Colaborador que registra asistencia, para el selector de supervisión. */
export interface TrabajadorAsistencia {
  idtrabajador: number;
  nombres: string | null;
  apellidos: string | null;
  nombrecompleto: string | null;
}
