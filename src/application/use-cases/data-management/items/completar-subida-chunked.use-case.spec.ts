import { CompletarSubidaChunkedUseCase } from './completar-subida-chunked.use-case';

type Dependencies = ConstructorParameters<typeof CompletarSubidaChunkedUseCase>;

describe('Completar subida: archivo nuevo o nueva versión', () => {
  const dto = {
    folderId: 'folder-1',
    fileName: 'Plano.pdf',
    storageId: 'storage-1',
    bucketKey: 'bucket',
    objectKey: 'object',
    uploadKey: 'upload',
    fileSize: 10,
  };

  function setup(items: unknown[]) {
    const api = {
      esTokenExpirado: jest.fn().mockReturnValue(false),
      obtenerContenidoCarpetaTodasLasPaginas: jest
        .fn()
        .mockResolvedValue({ data: items, included: [] }),
      completarSubida: jest.fn().mockResolvedValue({}),
      crearVersion: jest.fn().mockResolvedValue({ data: { id: 'version-2' } }),
      crearItem: jest.fn().mockResolvedValue({
        data: { id: 'item-new', attributes: { displayName: 'Plano.pdf' } },
        included: [],
      }),
    };
    const acc = {
      obtenerToken3LeggedPorUsuario: jest
        .fn()
        .mockResolvedValue({ tokenAcceso: 'fixture' }),
    };
    const audit = { registrarAccion: jest.fn().mockResolvedValue(undefined) };
    const auth = { obtenerPerfilUsuario: jest.fn().mockResolvedValue(null) };
    const useCase = new CompletarSubidaChunkedUseCase(
      api as unknown as Dependencies[0],
      acc as unknown as Dependencies[1],
      audit as unknown as Dependencies[2],
      auth as unknown as Dependencies[3],
    );
    return { api, useCase };
  }

  const item = (id: string, displayName: string, extra = {}) => ({
    id,
    attributes: { displayName, ...extra },
  });

  it('busca el nombre en todas las páginas de la carpeta', async () => {
    const items = Array.from({ length: 250 }, (_, i) =>
      item(`item-${i}`, `Archivo ${i}.pdf`),
    );
    items.push(item('item-final', 'Plano.pdf'));
    const { api, useCase } = setup(items);
    await useCase.execute(1, 'project', dto);
    expect(api.crearItem).not.toHaveBeenCalled();
    expect(api.crearVersion.mock.calls[0][2].relationships.item.data.id).toBe(
      'item-final',
    );
  });

  it('ignora mayúsculas, pero prefiere el nombre idéntico', async () => {
    const soloDistinto = setup([item('a', 'PLANO.PDF')]);
    await soloDistinto.useCase.execute(1, 'project', dto);
    expect(
      soloDistinto.api.crearVersion.mock.calls[0][2].relationships.item.data.id,
    ).toBe('a');

    const ambos = setup([item('a', 'PLANO.PDF'), item('b', 'Plano.pdf')]);
    await ambos.useCase.execute(1, 'project', dto);
    expect(
      ambos.api.crearVersion.mock.calls[0][2].relationships.item.data.id,
    ).toBe('b');
  });

  it('crea un archivo nuevo si no hay coincidencia', async () => {
    const { api, useCase } = setup([item('a', 'Otro.pdf')]);
    await useCase.execute(1, 'project', dto);
    expect(api.crearVersion).not.toHaveBeenCalled();
    expect(api.crearItem).toHaveBeenCalledTimes(1);
  });
});
