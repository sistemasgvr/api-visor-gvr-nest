import { UnauthenticatedError } from '../../../errors/application.error';
import type { AutodeskDataManagementPort } from '../../../ports/autodesk/data-management.port';

import { type IAccRepository } from '../../../../domain/repositories/acc.repository.interface';
import { type IAuditoriaRepository } from '../../../../domain/repositories/auditoria.repository.interface';

export interface DescargaItemSolicitud {
  userId: number;
  projectId: string;
  itemId: string;
  versionId?: string;
  ipAddress?: string;
  userAgent?: string;
  userRole?: string;
}

export class DescargarItemUseCase {
  constructor(
    private readonly autodeskApiService: AutodeskDataManagementPort,

    private readonly accRepository: IAccRepository,

    private readonly auditoriaRepository: IAuditoriaRepository,
  ) {}

  /** El archivo pasa por la API como flujo; `signal` lo corta si el cliente se va. */
  async execute(solicitud: DescargaItemSolicitud, signal?: AbortSignal) {
    const { url, fileName } = await this.resolverUrl(solicitud);
    const descarga = await this.autodeskApiService.abrirDescarga(url, signal);
    await this.auditar(solicitud, fileName);
    return { ...descarga, fileName };
  }

  /** El navegador descarga directamente desde Autodesk con una URL temporal. */
  async obtenerUrl(solicitud: DescargaItemSolicitud) {
    const { url, fileName } = await this.resolverUrl(solicitud);
    await this.auditar(solicitud, fileName);
    return { url, fileName };
  }

  private async resolverUrl({
    userId,
    projectId,
    itemId,
    versionId,
  }: DescargaItemSolicitud) {
    const token =
      await this.accRepository.obtenerToken3LeggedPorUsuario(userId);

    if (!token) {
      throw new UnauthenticatedError(
        'No se encontró token de acceso. Por favor, autoriza la aplicación primero.',
      );
    }

    if (this.autodeskApiService.esTokenExpirado(token.expiraEn)) {
      throw new UnauthenticatedError(
        'El token ha expirado. Por favor, refresca tu token.',
      );
    }

    return this.autodeskApiService.obtenerUrlDescarga(
      token.tokenAcceso,
      projectId,
      itemId,
      versionId,
    );
  }

  private async auditar(
    {
      userId,
      projectId,
      itemId,
      ipAddress,
      userAgent,
      userRole,
    }: DescargaItemSolicitud,
    fileName: string,
  ): Promise<void> {
    if (ipAddress && userAgent) {
      try {
        await this.auditoriaRepository.registrarAccion(
          userId,
          'FILE_DOWNLOAD',
          'file',
          null,
          `Archivo descargado: ${itemId}`,
          null,
          {
            itemId,
            projectId,
            fileName,
          },
          ipAddress,
          userAgent,
          {
            projectId,
            accItemId: itemId,
            rol: userRole || null,
          },
        );
      } catch (error) {
        // No fallar la operación si la auditoría falla
        console.error(
          'Error registrando auditoría de descarga de archivo:',
          error,
        );
      }
    }
  }
}
