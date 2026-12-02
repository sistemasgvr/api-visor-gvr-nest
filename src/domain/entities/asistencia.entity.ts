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
  | 'incompleto'
  | 'pendiente_registro';

export type EstadoDiaAsistencia =
  | 'no_laborable'
  | 'futuro'
  | 'pendiente'
  | 'en_curso'
  | 'incompleto'
  | 'completo'
  | 'tardanza';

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
  incompleto: boolean;
  motivoincompleto: 'sin_ingreso' | 'sin_salida' | null;
  observaciones: string | null;
  puedeingreso: boolean;
  ingresoanticipado: boolean;
  puedesalida: boolean;
  puedehabilitar: boolean;
  pendienteregistro: boolean;
  registromanual: boolean;
  estado: EstadoTurnoAsistencia;
}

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
  | 'extras'
  | 'registro_manual';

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
  aviso?: string | null;
  habilitadopor?: string | null;
}

export interface EstadoAsistencia {
  habilitado: boolean;
  servidor: { fecha: string; hora: string };
  trabajador: { id: number; nombrecompleto: string };
  dia: DiaAsistencia;
}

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

export interface ResumenAsistenciaItem {
  trabajador: {
    id: number;
    nombrecompleto: string;
    nrodocumento: string | null;
    cargo: string | null;
    area: string | null;
    calendario: string | null;
  };
  horario: string | null;
  turnosdia: number;
  hoy: {
    laborable: boolean;
    programados: number;
    completados: number;
    estado: string;
  };
  porregularizar: number;
  totales: TotalesAsistencia;
}

export interface ResumenAsistencia {
  periodo: { desde: string; hasta: string };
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
    turnosporregularizar: number;
    colaboradoresporregularizar: number;
  };
  hoy: {
    fecha: string;
    programados: number;
    presentes: number;
    completos: number;
    sinmarcar: number;
  };
}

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

export interface TurnoDiaEntrada {
  nombre: string;
  horaentrada: string;
  horasalida: string;
  minutosrefrigerio: number;
  minutostolerancia: number;
}

export interface CierreDiaAsistencia {
  fecha: string;
  trabajadores: number;
  turnoscerrados: number;
  siningreso: number;
  sinsalida: number;
}

export interface TrabajadorAsistencia {
  idtrabajador: number;
  nombres: string | null;
  apellidos: string | null;
  nombrecompleto: string | null;
}

export interface PendienteRegistroAsistencia {
  fecha: string;
  diasemana: number;
  orden: number;
  nombre: string;
  horaentrada: string;
  horasalida: string;
  ingreso: string | null;
  salida: string | null;
  habilitadopor: string | null;
  fechahabilitacion: string | null;
  motivo: string | null;
}
