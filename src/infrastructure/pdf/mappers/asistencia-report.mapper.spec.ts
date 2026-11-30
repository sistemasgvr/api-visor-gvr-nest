import type {
  AsistenciaPeriodo,
  DiaAsistencia,
  TurnoAsistencia,
} from '../../../domain/entities/asistencia.entity';
import {
  horarioBase,
  mapAsistenciaReporte,
  maxTurnos,
  nombreArchivoAsistencia,
  tardanzaTexto,
} from './asistencia-report.mapper';

function turno(
  orden: number,
  horaentrada: string,
  horasalida: string,
  extra: Partial<TurnoAsistencia> = {},
): TurnoAsistencia {
  return {
    idturnoasistencia: null,
    orden,
    nombre: `Turno ${orden}`,
    horaentrada,
    horasalida,
    minutosrefrigerio: 0,
    minutostolerancia: 5,
    minutosefectivos: 240,
    truncado: false,
    ingreso: null,
    salida: null,
    salidaanticipada: false,
    salidafuera: false,
    extemporaneo: false,
    habilitado: false,
    habilitadopor: null,
    motivohabilitacion: null,
    tardanzarecuperada: false,
    completado: false,
    minutoslaborados: 0,
    minutostardanza: 0,
    minutosextras: 0,
    incompleto: false,
    motivoincompleto: null,
    observaciones: null,
    puedeingreso: false,
    puedesalida: false,
    puedehabilitar: false,
    estado: 'incompleto',
    ...extra,
  };
}

const manana = () => turno(1, '08:00', '12:00');
const tarde = () => turno(2, '13:00', '17:00');

function dia(
  fecha: string,
  diasemana: number,
  turnos: TurnoAsistencia[],
  extra: Partial<DiaAsistencia> = {},
): DiaAsistencia {
  return {
    fecha,
    diasemana,
    eshoy: false,
    tienecalendario: true,
    laborable: turnos.length > 0,
    esferiado: false,
    nombreferiado: null,
    turnos,
    programados: turnos.length,
    completados: turnos.filter((t) => t.estado === 'completo').length,
    minutosregistrados: turnos.reduce((s, t) => s + t.minutoslaborados, 0),
    minutostardanza: turnos
      .filter((t) => !t.tardanzarecuperada)
      .reduce((s, t) => s + t.minutostardanza, 0),
    minutosextras: turnos.reduce((s, t) => s + t.minutosextras, 0),
    siguiente: null,
    puedemarcar: false,
    puedehabilitar: false,
    horasextrasautorizadas: false,
    minutosextrasautorizados: null,
    observaciones: null,
    estado: turnos.length ? 'incompleto' : 'no_laborable',
    ...extra,
  };
}

const completo = (
  t: TurnoAsistencia,
  ingreso: string,
  salida: string,
  extra: Partial<TurnoAsistencia> = {},
) => ({
  ...t,
  ingreso,
  salida,
  completado: true,
  minutoslaborados: 240,
  estado: 'completo' as const,
  ...extra,
});

const mes: AsistenciaPeriodo = {
  trabajador: {
    id: 1,
    nombres: 'José',
    apellidos: 'Pérez Ñaupa',
    nombrecompleto: 'José Pérez Ñaupa',
    tipodocumento: 'DNI',
    nrodocumento: '00000000',
    idarea: 3,
    area: 'Obra',
    cargo: 'Administrador',
    registraasistencia: true,
    idcalendario: 1,
    calendario: 'General',
    empresa: {
      razonsocial: 'Empresa de Ejemplo S.A.C.',
      ruc: '20000000000',
      direccion: 'Chiclayo',
    },
  },
  periodo: {
    anio: 2026,
    mes: 12,
    desde: '2026-12-01',
    hasta: '2026-12-31',
    mescompleto: true,
  },
  dias: [
    dia(
      '2026-12-01',
      2,
      [
        completo(manana(), '08:02', '12:00'),
        completo(tarde(), '13:00', '17:30', { minutosextras: 30 }),
      ],
      { estado: 'completo' },
    ),
    dia('2026-12-02', 3, [
      completo(manana(), '08:40', '12:00', {
        habilitado: true,
        habilitadopor: 'Ana Supervisora',
        tardanzarecuperada: true,
        minutostardanza: 40,
      }),
      turno(2, '13:00', '17:00', {
        ingreso: '13:00',
        incompleto: true,
        motivoincompleto: 'sin_salida',
      }),
    ]),
    dia('2026-12-03', 4, [manana(), tarde()], { estado: 'futuro' }),
    dia(
      '2026-12-05',
      6,
      [
        completo(turno(1, '09:00', '13:00'), '09:20', '13:00', {
          minutostardanza: 20,
          extemporaneo: true,
        }),
      ],
      { estado: 'tardanza' },
    ),
    dia('2026-12-06', 7, []),
    dia('2026-12-08', 2, [], {
      esferiado: true,
      nombreferiado: 'Inmaculada Concepción',
      laborable: false,
    }),
  ],
  totales: {
    diaslaborables: 4,
    diaslaborados: 3,
    turnosprogramados: 7,
    turnoscompletados: 4,
    diassincompletos: 1,
    minutoslaborados: 960,
    minutosextras: 30,
    minutostardanza: 20,
    diastardanza: 1,
    diasconextras: 1,
  },
};

describe('mapAsistenciaReporte', () => {
  it('arma cabecera, columnas por turno, filas laborables y totales', () => {
    const datos = mapAsistenciaReporte(mes, '01/12/2026 16:30');
    expect(datos).toMatchObject({
      periodo: 'DICIEMBRE 2026',
      razonSocial: 'EMPRESA DE EJEMPLO S.A.C.',
      trabajador: 'JOSÉ PÉREZ ÑAUPA',
      cargoArea: 'ADMINISTRADOR / OBRA',
      cabeceraTurnos: ['TURNO 1', 'TURNO 2'],
      colspanTurnos: 4,
      colspanTextoTotal: 7,
      colspanTotal: 14,
      totalCompletados: '4/7',
      totalHoras: '16:00',
      totalExtras: '00:30',
      totalTardanza: '20',
      feriados: '08/12/2026 Inmaculada Concepción',
      hayRecuperadas: true,
      hayCierres: true,
      sinFilas: false,
    });
    // Domingo y feriado sin turnos no aparecen.
    expect(datos.filas.map((f) => f.fecha)).toEqual([
      '01/12/2026',
      '02/12/2026',
      '03/12/2026',
      '05/12/2026',
    ]);
    expect(datos.filas[0]).toMatchObject({
      turnos: [
        { ingreso: '08:02', salida: '12:00' },
        { ingreso: '13:00', salida: '17:30' },
      ],
      completados: '2/2',
      horasLaboradas: '08:00',
      horasExtras: '00:30',
      estado: 'Completo',
    });
  });

  it('marca la tardanza perdonada con * y explica re-habilitaciones y cierres', () => {
    const fila = mapAsistenciaReporte(mes, '').filas[1];
    expect(fila).toMatchObject({
      completados: '1/2',
      tardanza: '40*',
      resaltar: true,
      estado: 'Incompleto',
    });
    expect(fila?.observaciones).toContain(
      'T1: Re-habilitado por Ana Supervisora',
    );
    expect(fila?.observaciones).toContain('T2: Sin salida (cierre automático)');
  });

  it('deja celdas vacías para días con menos turnos y días futuros', () => {
    const filas = mapAsistenciaReporte(mes, '').filas;
    expect(filas[3]?.turnos).toEqual([
      { ingreso: '09:20', salida: '13:00' },
      { ingreso: '—', salida: '—' },
    ]);
    expect(filas[3]?.observaciones).toBe('Corrección manual');
    expect(filas[2]).toMatchObject({
      completados: '—',
      horasLaboradas: '',
      tardanza: '',
      estado: 'Por venir',
    });
  });

  it('calcula la tardanza visible y el máximo de turnos', () => {
    expect(
      tardanzaTexto([turno(1, '08:00', '12:00', { minutostardanza: 10 })]),
    ).toBe('10');
    expect(
      tardanzaTexto([
        turno(1, '08:00', '12:00', { minutostardanza: 10 }),
        turno(2, '13:00', '17:00', {
          minutostardanza: 30,
          tardanzarecuperada: true,
        }),
      ]),
    ).toBe('10 + 30*');
    expect(maxTurnos(mes.dias)).toBe(2);
  });

  it('agrupa días consecutivos con los mismos turnos', () => {
    const habil = [1, 2, 3, 4, 5].map((d) =>
      dia(`2026-11-0${d + 1}`, d, [manana(), tarde()]),
    );
    expect(
      horarioBase([
        ...habil,
        dia('2026-11-07', 6, [turno(1, '09:00', '13:00')]),
      ]),
    ).toBe('LUN-VIE: 08:00 - 12:00 / 13:00 - 17:00 | SÁB: 09:00 - 13:00');
  });

  it('nombra el archivo sin tildes ni espacios', () => {
    expect(nombreArchivoAsistencia(mes, 'pdf')).toBe(
      'asistencia-2026-12-jose-perez-naupa.pdf',
    );
  });

  it('titula un rango que no es un mes completo con sus fechas', () => {
    const rango: AsistenciaPeriodo = {
      ...mes,
      periodo: { ...mes.periodo, hasta: '2026-12-15', mescompleto: false },
    };
    expect(mapAsistenciaReporte(rango, '')).toMatchObject({
      periodo: '01/12/2026 AL 15/12/2026',
      etiquetaPeriodo: 'PERIODO:',
      mesAnio: '01/12/2026 AL 15/12/2026',
    });
    expect(mapAsistenciaReporte(mes, '').etiquetaPeriodo).toBe('MES / AÑO:');
    expect(nombreArchivoAsistencia(rango, 'pdf')).toBe(
      'asistencia-2026-12-01-al-2026-12-15-jose-perez-naupa.pdf',
    );
  });
});
