import { jest } from '@jest/globals';
import type { IControlOperativoRepository } from '../../../domain/repositories/control-operativo.repository.interface';
import { ListarActividadesValidacionUseCase } from './listar-actividades-validacion.use-case';

describe('Filtro por coordinador en Validación', () => {
  const ejecutar = async (accesoTotal: boolean) => {
    const listarActividadesValidacion = jest.fn((_params: unknown) =>
      Promise.resolve({}),
    );
    const repositorio = {
      obtenerIdTrabajadorPorIdUsuario: () => Promise.resolve(7),
      listarActividadesValidacion,
    } as unknown as IControlOperativoRepository;
    await new ListarActividadesValidacionUseCase(repositorio).execute({
      idUsuario: 1,
      idCoordinadorFiltro: 5,
      accesoTotal,
    });
    return listarActividadesValidacion.mock.calls[0][0];
  };

  it('se aplica con acceso total', async () => {
    expect(await ejecutar(true)).toMatchObject({ idCoordinadorFiltro: 5 });
  });

  it('se ignora sin acceso total', async () => {
    expect(await ejecutar(false)).toMatchObject({ idCoordinadorFiltro: null });
  });
});
