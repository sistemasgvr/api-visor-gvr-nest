import type { IControlOperativoRepository } from '../../../domain/repositories/control-operativo.repository.interface';
import type { BroadcastPort } from '../../ports/broadcast.port';
import type { LoggerFactoryPort } from '../../ports/runtime.port';
import { ForbiddenError } from '../../errors/application.error';
import { ValidarActividadUseCase } from './validar-actividad.use-case';

describe('Validar actividad', () => {
  const COORDINADOR = 7;
  const validarActividad = jest.fn();
  const preparar = (idcoordinador: number | null) => {
    validarActividad.mockReset().mockResolvedValue(null);
    return new ValidarActividadUseCase(
      {
        obtenerIdTrabajadorPorIdUsuario: () => Promise.resolve(COORDINADOR),
        obtenerActividad: () =>
          Promise.resolve(idcoordinador == null ? null : { idcoordinador }),
        puedeValidarActividad: () => Promise.resolve(true),
        validarActividad,
      } as unknown as IControlOperativoRepository,
      {} as BroadcastPort,
      { create: () => ({}) } as unknown as LoggerFactoryPort,
    );
  };
  const input = {
    idActividad: 1,
    idEstadoActividad: 375,
    idUsuario: 1,
    accesoTotal: true,
  };

  it('permite al coordinador de la actividad', async () => {
    await preparar(COORDINADOR).execute(input);
    expect(validarActividad).toHaveBeenCalledTimes(1);
  });

  it.each([[8], [null]])(
    'impide a los demás, aun con acceso total (coordinador %s)',
    async (idcoordinador) => {
      await expect(
        preparar(idcoordinador).execute(input),
      ).rejects.toBeInstanceOf(ForbiddenError);
      expect(validarActividad).not.toHaveBeenCalled();
    },
  );
});
