import type { IAsistenciaRepository } from '../../../domain/repositories/asistencia.repository.interface';
import type { TipoMarcaAsistencia } from '../../../domain/entities/asistencia.entity';
import { InvalidInputError } from '../../errors/application.error';
import { ObtenerEstadoAsistenciaUseCase } from './obtener-estado-asistencia.use-case';
import { MarcarAsistenciaUseCase } from './marcar-asistencia.use-case';
import { HabilitarTurnoUseCase } from './habilitar-turno.use-case';
import { MarcarTurnoExtemporaneoUseCase } from './marcar-turno-extemporaneo.use-case';
import { AutorizarExtrasUseCase } from './autorizar-extras.use-case';
import { ObtenerTurnosCalendarioUseCase } from './obtener-turnos-calendario.use-case';
import { GuardarTurnosDiaUseCase } from './guardar-turnos-dia.use-case';
import { ListarAsistenciaPeriodoUseCase } from './listar-asistencia-periodo.use-case';
import { ExportarAsistenciaPdfUseCase } from './exportar-asistencia-pdf.use-case';
import { CerrarDiaAsistenciaUseCase } from './cerrar-dia-asistencia.use-case';
import { ListarTrabajadoresAsistenciaUseCase } from './listar-trabajadores-asistencia.use-case';
import { ResumenAsistenciaUseCase } from './resumen-asistencia.use-case';

/** Mocks como funciones sueltas: se verifican sin desligar métodos del repositorio. */
function repositorio() {
  const m = {
    obtenerEstado: jest.fn().mockResolvedValue({ habilitado: true }),
    marcar: jest.fn().mockResolvedValue({ turnos: [] }),
    habilitarTurno: jest.fn().mockResolvedValue({ turnos: [] }),
    marcarTurnoExtemporaneo: jest.fn().mockResolvedValue({ turnos: [] }),
    autorizarExtras: jest.fn().mockResolvedValue({ turnos: [] }),
    obtenerTurnosCalendario: jest.fn().mockResolvedValue({ dias: [] }),
    guardarTurnosDia: jest.fn().mockResolvedValue({ dias: [] }),
    listarPeriodo: jest.fn().mockResolvedValue({ dias: [] }),
    listarTrabajadores: jest.fn().mockResolvedValue([]),
    resumen: jest.fn().mockResolvedValue({ total: 0, items: [] }),
    cerrarDia: jest.fn().mockResolvedValue({ turnoscerrados: 0 }),
  };
  return { repo: m as IAsistenciaRepository, m };
}

describe('Casos de uso de asistencia por turnos', () => {
  it('obtiene el estado del propio usuario', async () => {
    const { repo, m } = repositorio();
    await new ObtenerEstadoAsistenciaUseCase(repo).execute(7);
    expect(m.obtenerEstado).toHaveBeenCalledWith(7);
  });

  it('marca un turno con el motivo recortado y sin motivo vacío', async () => {
    const { repo, m } = repositorio();
    const caso = new MarcarAsistenciaUseCase(repo);
    await caso.execute(7, 2, 'salida', '  Falla de internet  ');
    await caso.execute(7, 1, 'ingreso', '   ');
    expect(m.marcar).toHaveBeenNthCalledWith(
      1,
      7,
      2,
      'salida',
      'Falla de internet',
    );
    expect(m.marcar).toHaveBeenNthCalledWith(2, 7, 1, 'ingreso', null);
  });

  it('rechaza un tipo de marca desconocido sin llamar al repositorio', () => {
    const { repo, m } = repositorio();
    expect(() =>
      new MarcarAsistenciaUseCase(repo).execute(
        7,
        1,
        'salida_refrigerio' as TipoMarcaAsistencia,
      ),
    ).toThrow(InvalidInputError);
    expect(m.marcar).not.toHaveBeenCalled();
  });

  it('re-habilita el turno de otro colaborador con el usuario que lo ejecuta', async () => {
    const { repo, m } = repositorio();
    await new HabilitarTurnoUseCase(repo).execute(1, 15, 2, ' Tráfico ');
    expect(m.habilitarTurno).toHaveBeenCalledWith(1, 15, 2, 'Tráfico');
  });

  it('corrige un turno pasado y autoriza extras con auditoría del usuario', async () => {
    const { repo, m } = repositorio();
    await new MarcarTurnoExtemporaneoUseCase(repo).execute(1, {
      idTrabajador: 15,
      fecha: '2026-11-28',
      orden: 1,
      horaIngreso: '08:20',
      horaSalida: '17:30',
    });
    expect(m.marcarTurnoExtemporaneo).toHaveBeenCalledWith({
      idUsuario: 1,
      idTrabajador: 15,
      fecha: '2026-11-28',
      orden: 1,
      horaIngreso: '08:20',
      horaSalida: '17:30',
      motivo: null,
    });

    await new AutorizarExtrasUseCase(repo).execute(1, 15, '2026-12-01', 0, '');
    expect(m.autorizarExtras).toHaveBeenCalledWith({
      idUsuario: 1,
      idTrabajador: 15,
      fecha: '2026-12-01',
      minutos: 0,
      motivo: null,
    });
  });

  it('lee y guarda los turnos de un día del calendario con nombres recortados', async () => {
    const { repo, m } = repositorio();
    await new ObtenerTurnosCalendarioUseCase(repo).execute(4);
    expect(m.obtenerTurnosCalendario).toHaveBeenCalledWith(4);

    await new GuardarTurnosDiaUseCase(repo).execute(1, 4, 2, [
      {
        nombre: '  Mañana ',
        horaentrada: '08:00',
        horasalida: '12:00',
        minutosrefrigerio: 0,
        minutostolerancia: 0,
      },
    ]);
    expect(m.guardarTurnosDia).toHaveBeenCalledWith({
      idUsuario: 1,
      idCalendario: 4,
      diaSemana: 2,
      turnos: [
        {
          nombre: 'Mañana',
          horaentrada: '08:00',
          horasalida: '12:00',
          minutosrefrigerio: 0,
          minutostolerancia: 0,
        },
      ],
    });
  });

  it('lista un rango propio o de otro colaborador y genera el PDF', async () => {
    const { repo, m } = repositorio();
    const caso = new ListarAsistenciaPeriodoUseCase(repo);
    await caso.execute(7, null, '2026-12-01', '2026-12-31');
    await caso.execute(7, 15, '2026-12-01', '2026-12-15');
    expect(m.listarPeriodo).toHaveBeenNthCalledWith(
      1,
      7,
      null,
      '2026-12-01',
      '2026-12-31',
    );
    expect(m.listarPeriodo).toHaveBeenNthCalledWith(
      2,
      7,
      15,
      '2026-12-01',
      '2026-12-15',
    );

    const archivo = { contenido: Buffer.from('%PDF'), nombreArchivo: 'a.pdf' };
    const reporte = { generar: jest.fn().mockResolvedValue(archivo) };
    await expect(
      new ExportarAsistenciaPdfUseCase(repo, reporte).execute(
        7,
        15,
        '2026-12-01',
        '2026-12-31',
      ),
    ).resolves.toBe(archivo);
    expect(reporte.generar).toHaveBeenCalledWith({ dias: [] });
  });

  it('cierra el día indicado o, sin fecha, deja que SQL use el día anterior', async () => {
    const { repo, m } = repositorio();
    const caso = new CerrarDiaAsistenciaUseCase(repo);
    await caso.execute(null);
    await caso.execute('2026-11-28');
    expect(m.cerrarDia).toHaveBeenNthCalledWith(1, null);
    expect(m.cerrarDia).toHaveBeenNthCalledWith(2, '2026-11-28');
  });

  it('lista colaboradores solo con alcances concedidos', async () => {
    const { repo, m } = repositorio();
    const caso = new ListarTrabajadoresAsistenciaUseCase(repo);
    await expect(caso.execute(7, [])).resolves.toEqual([]);
    expect(m.listarTrabajadores).not.toHaveBeenCalled();
    await caso.execute(7, ['asignados']);
    expect(m.listarTrabajadores).toHaveBeenCalledWith(7, ['asignados']);
  });

  it('resume solo a los colaboradores del alcance concedido', async () => {
    const { repo, m } = repositorio();
    const caso = new ResumenAsistenciaUseCase(repo);
    const entrada = {
      desde: '2026-11-01',
      hasta: '2026-11-30',
      limit: 10,
      offset: 20,
    };
    await caso.execute(7, [], entrada);
    expect(m.listarTrabajadores).not.toHaveBeenCalled();
    expect(m.resumen).toHaveBeenLastCalledWith(
      [],
      '2026-11-01',
      '2026-11-30',
      10,
      20,
    );

    m.listarTrabajadores.mockResolvedValue([
      { idtrabajador: 4 },
      { idtrabajador: 9 },
    ]);
    await caso.execute(7, ['asignados'], entrada);
    expect(m.listarTrabajadores).toHaveBeenCalledWith(7, ['asignados']);
    expect(m.resumen).toHaveBeenLastCalledWith(
      [4, 9],
      '2026-11-01',
      '2026-11-30',
      10,
      20,
    );
  });
});
