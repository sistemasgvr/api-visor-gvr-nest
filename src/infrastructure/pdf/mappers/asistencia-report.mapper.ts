import type {
  AsistenciaPeriodo,
  DiaAsistencia,
  EstadoDiaAsistencia,
  TurnoAsistencia,
} from '../../../domain/entities/asistencia.entity';


const DIAS = [
  'LUNES',
  'MARTES',
  'MIÉRCOLES',
  'JUEVES',
  'VIERNES',
  'SÁBADO',
  'DOMINGO',
];
const DIAS_CORTOS = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];
const MESES = [
  'ENERO',
  'FEBRERO',
  'MARZO',
  'ABRIL',
  'MAYO',
  'JUNIO',
  'JULIO',
  'AGOSTO',
  'SEPTIEMBRE',
  'OCTUBRE',
  'NOVIEMBRE',
  'DICIEMBRE',
];
const ESTADOS: Record<EstadoDiaAsistencia, string> = {
  no_laborable: 'No laborable',
  futuro: 'Por venir',
  pendiente: 'Pendiente',
  en_curso: 'En curso',
  incompleto: 'Incompleto',
  completo: 'Completo',
  tardanza: 'Con tardanza',
};
const VACIO = '—';

export const RUC_GVR = '20605258507';

export interface CeldaTurnoReporte {
  ingreso: string;
  salida: string;
}

export interface FilaReporteAsistencia {
  numero: number;
  fecha: string;
  dia: string;
  turnos: CeldaTurnoReporte[];
  completados: string;
  horasLaboradas: string;
  horasExtras: string;
  tardanza: string;
  estado: string;
  observaciones: string[];
  resaltar: boolean;
  conFirma: boolean;
}

export interface DatosReporteAsistencia {
  [clave: string]: unknown;
  titulo: string;
  logo: string | null;
  firma: string | null;
  conFirmaEmpleador: boolean;
  periodo: string;
  etiquetaPeriodo: string;
  mesAnio: string;
  razonSocial: string;
  ruc: string;
  domicilio: string;
  trabajador: string;
  etiquetaDocumento: string;
  documento: string;
  cargoArea: string;
  horarioBase: string;
  cabeceraTurnos: string[];
  colspanTurnos: number;
  colspanTotal: number;
  colspanTextoTotal: number;
  filas: FilaReporteAsistencia[];
  sinFilas: boolean;
  totalTexto: string;
  totalCompletados: string;
  totalHoras: string;
  totalExtras: string;
  totalTardanza: string;
  feriados: string;
  hayRecuperadas: boolean;
  hayCierres: boolean;
  generado: string;
}

const mayus = (texto: string | null | undefined) =>
  (texto ?? '').toLocaleUpperCase('es-PE');

export function fechaCorta(fecha: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(fecha ?? '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : fecha;
}

/** 495 → "08:15". */
export function horasMinutos(minutos: number): string {
  const total = Math.max(0, Math.round(minutos));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** Mayor cantidad de turnos de un día del periodo (columnas del reporte). */
export function maxTurnos(dias: DiaAsistencia[]): number {
  return dias.reduce((max, dia) => Math.max(max, dia.turnos?.length ?? 0), 0);
}

/** Tardanza del día: la perdonada se muestra con «*» y no suma. "10", "120*", "10 + 120*". */
export function tardanzaTexto(turnos: TurnoAsistencia[]): string {
  const cuenta = turnos
    .filter((t) => !t.tardanzarecuperada)
    .reduce((s, t) => s + t.minutostardanza, 0);
  const perdonada = turnos
    .filter((t) => t.tardanzarecuperada)
    .reduce((s, t) => s + t.minutostardanza, 0);
  if (!perdonada) return String(cuenta);
  return cuenta ? `${cuenta} + ${perdonada}*` : `${perdonada}*`;
}

function textoTurnos(turnos: TurnoAsistencia[]): string {
  return turnos.map((t) => `${t.horaentrada} - ${t.horasalida}`).join(' / ');
}

/** "LUN-VIE: 08:00 - 12:00 / 13:00 - 18:00 | SÁB: 09:00 - 13:00". */
export function horarioBase(dias: DiaAsistencia[]): string {
  const porDia = new Map<number, string>();
  for (const dia of dias) {
    if (!dia.laborable || !dia.turnos?.length || porDia.has(dia.diasemana))
      continue;
    // Un día recortado por excepción no representa el horario habitual.
    if (dia.turnos.some((t) => t.truncado)) continue;
    porDia.set(dia.diasemana, textoTurnos(dia.turnos));
  }
  const grupos: { desde: number; hasta: number; texto: string }[] = [];
  for (let d = 1; d <= 7; d++) {
    const texto = porDia.get(d);
    if (!texto) continue;
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.texto === texto && ultimo.hasta === d - 1)
      ultimo.hasta = d;
    else grupos.push({ desde: d, hasta: d, texto });
  }
  return grupos
    .map(
      (g) =>
        `${g.desde === g.hasta ? DIAS_CORTOS[g.desde - 1] : `${DIAS_CORTOS[g.desde - 1]}-${DIAS_CORTOS[g.hasta - 1]}`}: ${g.texto}`,
    )
    .join(' | ');
}

/**
 * Observaciones de un día, una línea por hecho, a partir de los eventos que arma SQL
 * (asis_DiaTrabajadorJson) y el comentario del supervisor al final. Mismos textos que
 * lineasObservacion del front (Excel).
 */
export function lineasObservacion(dia: DiaAsistencia): string[] {
  const lineas: string[] = dia.turnos
    .filter((t) => t.truncado)
    .map((t) => `T${t.orden}: turno recortado por excepción del calendario`);
  const eventos = dia.eventos ?? [];
  const sinIngreso = eventos.filter((e) => e.tipo === 'sin_ingreso');
  const sinMarcas =
    dia.turnos.length > 0 && sinIngreso.length === dia.turnos.length;
  if (sinMarcas) lineas.push('Sin marcas en el día');
  const motivo = (m?: string | null) => (m ? `: «${m}»` : '');
  for (const e of eventos) {
    const turno = `T${e.turno ?? ''}`;
    switch (e.tipo) {
      case 'sin_ingreso':
      case 'sin_salida':
        if (sinMarcas) break;
        lineas.push(
          `${turno}: ${e.tipo === 'sin_ingreso' ? 'sin ingreso' : 'sin salida'}${e.automatico ? ' (cierre automático)' : ''}`,
        );
        break;
      case 'rehabilitado':
        lineas.push(
          `${turno} re-habilitado por ${e.por ?? '—'}${motivo(e.motivo)}${e.minutos ? ` (${e.minutos} min perdonados)` : ''}`,
        );
        break;
      case 'corregido':
        lineas.push(`${turno} corregido por ${e.por ?? '—'}${motivo(e.motivo)}`);
        break;
      case 'nota':
        if (e.motivo) lineas.push(`${turno}: ${e.motivo}`);
        break;
      case 'extras':
        lineas.push(
          `Extras autorizadas por ${e.por ?? '—'}: ${horasMinutos(e.minutos ?? 0)}${e.motivo ? ` «${e.motivo}»` : ''}`,
        );
        break;
    }
  }
  if (dia.comentario?.texto) lineas.push(`Comentario: ${dia.comentario.texto}`);
  return lineas;
}

export function mapAsistenciaReporte(
  mes: AsistenciaPeriodo,
  generado: string,
): DatosReporteAsistencia {
  const { trabajador, periodo, totales } = mes;
  const nombreMes = MESES[periodo.mes - 1] ?? '';
  // Un mes completo se titula con el mes (formato del registro); otro rango, con sus fechas.
  const rango = `${fechaCorta(periodo.desde)} AL ${fechaCorta(periodo.hasta)}`;
  const nombrePeriodo = periodo.mescompleto
    ? `${nombreMes} ${periodo.anio}`
    : rango;
  const dias = mes.dias.filter((d) => d.laborable && d.programados > 0);
  const feriados = mes.dias.filter((d) => d.esferiado);
  const columnas = Math.max(1, maxTurnos(dias));

  const filas = dias.map((dia, i): FilaReporteAsistencia => {
    const futuro = dia.estado === 'futuro';
    const turnos = Array.from({ length: columnas }, (_, k) => {
      const t = dia.turnos[k];
      if (!t) return { ingreso: VACIO, salida: VACIO };
      return { ingreso: t.ingreso ?? '', salida: t.salida ?? '' };
    });
    return {
      numero: i + 1,
      fecha: fechaCorta(dia.fecha),
      dia: DIAS[dia.diasemana - 1] ?? '',
      turnos,
      completados: futuro ? VACIO : `${dia.completados}/${dia.programados}`,
      horasLaboradas: futuro ? '' : horasMinutos(dia.minutosregistrados),
      horasExtras: futuro ? '' : horasMinutos(dia.minutosextras),
      tardanza: futuro ? '' : tardanzaTexto(dia.turnos),
      estado: ESTADOS[dia.estado] ?? dia.estado,
      observaciones: lineasObservacion(dia),
      resaltar: dia.estado === 'incompleto',
      conFirma: dia.turnos.some((t) => !!t.ingreso),
    };
  });

  const colspanTurnos = columnas * 2;
  return {
    titulo: 'REGISTRO DE CONTROL DE ASISTENCIA Y SALIDA',
    logo: mes.imagenes?.logo ?? null,
    // Firma de RR. HH. de GVR: solo en reportes de colaboradores de GVR (RUC propio).
    conFirmaEmpleador: trabajador.empresa.ruc === RUC_GVR,
    firma: mes.imagenes?.firma ?? null,
    periodo: nombrePeriodo,
    etiquetaPeriodo: periodo.mescompleto ? 'MES / AÑO:' : 'PERIODO:',
    mesAnio: periodo.mescompleto ? `${nombreMes} - ${periodo.anio}` : rango,
    razonSocial: mayus(trabajador.empresa.razonsocial),
    ruc: trabajador.empresa.ruc ?? '',
    domicilio: mayus(trabajador.empresa.direccion),
    trabajador: mayus(trabajador.nombrecompleto),
    etiquetaDocumento: mayus(trabajador.tipodocumento) || 'DOCUMENTO',
    documento: trabajador.nrodocumento ?? '',
    cargoArea: [trabajador.cargo, trabajador.area]
      .filter(Boolean)
      .map(mayus)
      .join(' / '),
    horarioBase: horarioBase(mes.dias),
    cabeceraTurnos: Array.from(
      { length: columnas },
      (_, k) => `TURNO ${k + 1}`,
    ),
    colspanTurnos,
    // N°, fecha, día + turnos + completados, horas, extras, tardanza, estado + firma, observaciones.
    colspanTotal: 3 + colspanTurnos + 5 + 2,
    colspanTextoTotal: 3 + colspanTurnos,
    filas,
    sinFilas: filas.length === 0,
    totalTexto: `TOTALES ${periodo.mescompleto ? 'DEL MES DE' : 'DEL PERIODO'} ${nombrePeriodo} (${totales.diaslaborables} DÍAS LABORABLES, ${totales.diaslaborados} LABORADOS)`,
    totalCompletados: `${totales.turnoscompletados}/${totales.turnosprogramados}`,
    totalHoras: horasMinutos(totales.minutoslaborados),
    totalExtras: horasMinutos(totales.minutosextras),
    totalTardanza: String(totales.minutostardanza),
    feriados: feriados.length
      ? feriados
          .map((d) => `${fechaCorta(d.fecha)} ${d.nombreferiado ?? ''}`.trim())
          .join('; ')
      : 'Ninguno',
    hayRecuperadas: dias.some((d) =>
      d.turnos.some((t) => t.tardanzarecuperada),
    ),
    hayCierres: dias.some((d) => d.turnos.some((t) => t.incompleto)),
    generado,
  };
}

/** asistencia-2026-11-nombres.pdf (mes completo) o asistencia-2026-11-02-al-2026-11-15-nombres.pdf */
export function nombreArchivoAsistencia(
  mes: AsistenciaPeriodo,
  extension: 'pdf' | 'xlsx',
): string {
  const persona = mes.trabajador.nombrecompleto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const { periodo } = mes;
  const tramo = periodo.mescompleto
    ? `${periodo.anio}-${String(periodo.mes).padStart(2, '0')}`
    : `${periodo.desde}-al-${periodo.hasta}`;
  return `asistencia-${tramo}-${persona}.${extension}`;
}
