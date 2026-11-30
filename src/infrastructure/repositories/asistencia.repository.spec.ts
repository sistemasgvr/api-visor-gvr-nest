import {
  ConflictError,
  ForbiddenError,
  InternalError,
  InvalidInputError,
  NotFoundError,
} from '../../application/errors/application.error';
import type { DatabaseFunctionService } from '../database/database-function.service';
import { AsistenciaRepository } from './asistencia.repository';

function crear(callFunctionSingle: jest.Mock) {
  return new AsistenciaRepository({
    callFunctionSingle,
  } as unknown as DatabaseFunctionService);
}

function errorDriver(code: string, message: string) {
  return Object.assign(new Error('query failed'), {
    driverError: { code, message },
  });
}

describe('AsistenciaRepository', () => {
  it('llama las funciones asis_* con sus parámetros en orden', async () => {
    const call = jest
      .fn()
      .mockResolvedValue({ asis_MarcarAsistencia: { turnos: [] } });
    const repo = crear(call);
    await expect(repo.marcar(3, 2, 'salida', 'Motivo')).resolves.toEqual({
      turnos: [],
      aviso: null,
    });
    expect(call).toHaveBeenCalledWith('asis_MarcarAsistencia', [
      3,
      2,
      'salida',
      'Motivo',
    ]);

    call.mockResolvedValue({ asis_HabilitarTurno: { turnos: [] } });
    await repo.habilitarTurno(1, 15, 2, null);
    expect(call).toHaveBeenLastCalledWith('asis_HabilitarTurno', [
      1,
      15,
      2,
      null,
    ]);

    call.mockResolvedValue({ asis_MarcarTurnoExtemporaneo: { turnos: [] } });
    await repo.marcarTurnoExtemporaneo({
      idUsuario: 1,
      idTrabajador: 15,
      fecha: '2026-11-28',
      orden: 1,
      horaIngreso: '08:20',
      horaSalida: '17:30',
      motivo: null,
    });
    expect(call).toHaveBeenLastCalledWith('asis_MarcarTurnoExtemporaneo', [
      1,
      15,
      '2026-11-28',
      1,
      '08:20',
      '17:30',
      null,
    ]);

    call.mockResolvedValue({ asis_ListarAsistenciaPeriodo: { dias: [] } });
    await repo.listarPeriodo(3, null, '2026-12-01', '2026-12-31');
    expect(call).toHaveBeenLastCalledWith('asis_ListarAsistenciaPeriodo', [
      3,
      null,
      '2026-12-01',
      '2026-12-31',
    ]);

    call.mockResolvedValue({ asis_ResumenAsistencia: { total: 0, items: [] } });
    await repo.resumen([4, 9], '2026-12-01', '2026-12-31', 10, 0);
    expect(call).toHaveBeenLastCalledWith('asis_ResumenAsistencia', [
      [4, 9],
      '2026-12-01',
      '2026-12-31',
      10,
      0,
    ]);

    call.mockResolvedValue({ asis_CerrarDia: { turnoscerrados: 2 } });
    await repo.cerrarDia(null);
    expect(call).toHaveBeenLastCalledWith('asis_CerrarDia', [null]);
  });

  it('conserva el aviso del marcado y envía los turnos como JSON', async () => {
    const call = jest.fn().mockResolvedValue({
      asis_MarcarAsistencia: { turnos: [], aviso: 'No tienes autorización' },
    });
    const repo = crear(call);
    await expect(repo.marcar(3, 1, 'salida', null)).resolves.toMatchObject({
      aviso: 'No tienes autorización',
    });

    call.mockResolvedValue({ asis_GuardarTurnosDia: { dias: [] } });
    const turnos = [
      {
        nombre: 'Mañana',
        horaentrada: '08:00',
        horasalida: '12:00',
        minutosrefrigerio: 0,
        minutostolerancia: 0,
      },
    ];
    await repo.guardarTurnosDia({
      idUsuario: 1,
      idCalendario: 4,
      diaSemana: 2,
      turnos,
    });
    expect(call).toHaveBeenLastCalledWith('asis_GuardarTurnosDia', [
      1,
      4,
      2,
      JSON.stringify(turnos),
    ]);
  });

  it('rechaza una respuesta sin JSON', async () => {
    const repo = crear(jest.fn().mockResolvedValue(null));
    await expect(repo.obtenerEstado(3)).rejects.toBeInstanceOf(InternalError);
  });

  it.each([
    [
      '55000',
      'El turno está bloqueado por tardanza. Pide a tu supervisor que lo re-habilite.',
      ConflictError,
    ],
    [
      '22023',
      'La suma de turnos (600 min) supera las horas laborables del día (540 min)',
      InvalidInputError,
    ],
    ['P0002', 'El turno indicado no existe para hoy', NotFoundError],
    ['42501', 'No puedes re-habilitar tu propio turno', ForbiddenError],
  ])(
    'traduce %s conservando el mensaje escrito en SQL',
    async (code, message, tipo) => {
      const repo = crear(
        jest.fn().mockRejectedValue(errorDriver(code, message)),
      );
      const error = await repo
        .marcar(3, 1, 'ingreso', null)
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(tipo);
      expect((error as Error).message).toBe(message);
    },
  );

  it('no expone el texto del driver en errores de privilegios ni internos', async () => {
    const privilegio = crear(
      jest
        .fn()
        .mockRejectedValue(
          errorDriver('42501', 'permission denied for table asismarcacion'),
        ),
    );
    const error = await privilegio.obtenerEstado(3).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ForbiddenError);
    expect((error as Error).message).not.toContain('asismarcacion');

    const interno = crear(
      jest
        .fn()
        .mockRejectedValue(errorDriver('XX000', 'SELECT * FROM secreto')),
    );
    const otro = await interno.obtenerEstado(3).catch((e: unknown) => e);
    expect(otro).toBeInstanceOf(InternalError);
    expect((otro as Error).message).not.toContain('secreto');
  });
});
