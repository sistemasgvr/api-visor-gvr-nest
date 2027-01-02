import { reintentarLimite } from './reintentar-limite';

const limite = (retryAfter?: string) => ({
  response: {
    status: 429,
    headers: retryAfter ? { 'retry-after': retryAfter } : {},
  },
});

describe('Reintento ante el límite de Autodesk', () => {
  it('espera lo que indica Retry-After y repite la operación', async () => {
    const esperar = jest.fn().mockResolvedValue(undefined);
    const operacion = jest
      .fn()
      .mockRejectedValueOnce(limite('7'))
      .mockResolvedValue('ok');
    await expect(reintentarLimite(operacion, esperar)).resolves.toBe('ok');
    expect(esperar).toHaveBeenCalledWith(7000);
  });

  it('no repite otros errores', async () => {
    const esperar = jest.fn();
    const error = { response: { status: 409, headers: {} } };
    const operacion = jest.fn().mockRejectedValue(error);
    await expect(reintentarLimite(operacion, esperar)).rejects.toBe(error);
    expect(operacion).toHaveBeenCalledTimes(1);
  });

  it('no supera 45 segundos de espera en total', async () => {
    const esperar = jest.fn().mockResolvedValue(undefined);
    const operacion = jest.fn().mockRejectedValue(limite('30'));
    await expect(reintentarLimite(operacion, esperar)).rejects.toBeDefined();
    expect(esperar).toHaveBeenCalledTimes(1);
  });

  it('usa una espera creciente si falta Retry-After', async () => {
    const esperar = jest.fn().mockResolvedValue(undefined);
    const operacion = jest
      .fn()
      .mockRejectedValueOnce(limite())
      .mockRejectedValueOnce(limite())
      .mockResolvedValue('ok');
    await reintentarLimite(operacion, esperar);
    expect(esperar.mock.calls.map(([ms]) => ms)).toEqual([5000, 10000]);
  });
});
