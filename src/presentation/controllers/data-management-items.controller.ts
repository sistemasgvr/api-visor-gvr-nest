import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Query,
  Param,
  Body,
  HttpCode,
  HttpStatus,
  Req,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Res,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { getUploadMaxFileSizeBytes } from '../../config/upload.constants';
import type { Request, Response } from 'express';
import { pipeline } from 'stream/promises';
import { contentDispositionAdjunto } from '../../infrastructure/http/content-disposition';
import { JwtAuthGuard } from '../../infrastructure/auth/jwt-auth.guard';
import { ApiResponseDto } from '../dtos/common/api-response.dto';
import { DocumentAccessService } from '../../application/services/document-access.service';
import { RequestInfoHelper } from '../http/request-info.helper';

// Use cases - Grupo 1
import { ObtenerItemPorIdUseCase } from '../../application/use-cases/data-management/items/obtener-item-por-id.use-case';
import {
  DescargarItemUseCase,
  type DescargaItemSolicitud,
} from '../../application/use-cases/data-management/items/descargar-item.use-case';
import { ObtenerStorageUrlItemUseCase } from '../../application/use-cases/data-management/items/obtener-storage-url-item.use-case';
import { ObtenerItemPadreUseCase } from '../../application/use-cases/data-management/items/obtener-item-padre.use-case';
import { ObtenerReferenciasItemUseCase } from '../../application/use-cases/data-management/items/obtener-referencias-item.use-case';
import { ObtenerRelacionesLinksItemUseCase } from '../../application/use-cases/data-management/items/obtener-relaciones-links-item.use-case';

// Use cases - Grupo 2
import { ObtenerRelacionesRefsItemUseCase } from '../../application/use-cases/data-management/items/obtener-relaciones-refs-item.use-case';
import { ObtenerTipVersionUseCase } from '../../application/use-cases/data-management/items/obtener-tip-version.use-case';
import { ObtenerVersionesUseCase } from '../../application/use-cases/data-management/items/obtener-versiones.use-case';
import { ObtenerActividadesArchivoUseCase } from '../../application/use-cases/data-management/items/obtener-actividades-archivo.use-case';
import { SubirArchivoUseCase } from '../../application/use-cases/data-management/items/subir-archivo.use-case';
import { CrearItemUseCase } from '../../application/use-cases/data-management/items/crear-item.use-case';
import { CrearReferenciaItemUseCase } from '../../application/use-cases/data-management/items/crear-referencia-item.use-case';
import { ActualizarItemUseCase } from '../../application/use-cases/data-management/items/actualizar-item.use-case';
import { EliminarItemUseCase } from '../../application/use-cases/data-management/items/eliminar-item.use-case';
import { RestaurarItemUseCase } from '../../application/use-cases/data-management/items/restaurar-item.use-case';
import { DesplazarItemUseCase } from '../../application/use-cases/data-management/items/desplazar-item.use-case';
import { CopiarItemUseCase } from '../../application/use-cases/data-management/items/copiar-item.use-case';
import { IniciarSubidaChunkedUseCase } from '../../application/use-cases/data-management/items/iniciar-subida-chunked.use-case';
import { ObtenerUrlsSubidaChunkedUseCase } from '../../application/use-cases/data-management/items/obtener-urls-subida-chunked.use-case';
import { CompletarSubidaChunkedUseCase } from '../../application/use-cases/data-management/items/completar-subida-chunked.use-case';

// DTOs
import { SubirArchivoDto } from '../dtos/data-management/items/subir-archivo.dto';
import { CrearItemDto } from '../dtos/data-management/items/crear-item.dto';
import { CrearReferenciaItemDto } from '../dtos/data-management/items/crear-referencia-item.dto';
import { ActualizarItemDto } from '../dtos/data-management/items/actualizar-item.dto';
import { DesplazarItemDto } from '../dtos/data-management/items/desplazar-item.dto';
import { CopiarItemDto } from '../dtos/data-management/items/copiar-item.dto';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IniciarSubidaChunkedDto } from '../dtos/data-management/items/iniciar-subida-chunked.dto';
import { ObtenerUrlsSubidaChunkedDto } from '../dtos/data-management/items/obtener-urls-subida-chunked.dto';
import { CompletarSubidaChunkedDto } from '../dtos/data-management/items/completar-subida-chunked.dto';
import { DocumentLevelAccess } from '../../infrastructure/auth/document-access.guard';

@ApiTags('acc-data')
@ApiBearerAuth('access-token')
@Controller('data-management/items')
@UseGuards(JwtAuthGuard)
export class DataManagementItemsController {
  private actor(request: Request): number {
    const id = request.user?.sub;
    if (!Number.isSafeInteger(id) || (id as number) < 1)
      throw new UnauthorizedException('Sesión inválida');
    return id as number;
  }

  private requiredFolder(folderId: unknown): string {
    if (typeof folderId !== 'string' || !folderId.trim())
      throw new BadRequestException('Se requiere la carpeta de destino');
    return folderId.trim();
  }

  constructor(
    private readonly documentAccess: DocumentAccessService,
    // Grupo 1
    private readonly obtenerItemPorIdUseCase: ObtenerItemPorIdUseCase,
    private readonly descargarItemUseCase: DescargarItemUseCase,
    private readonly obtenerStorageUrlItemUseCase: ObtenerStorageUrlItemUseCase,
    private readonly obtenerItemPadreUseCase: ObtenerItemPadreUseCase,
    private readonly obtenerReferenciasItemUseCase: ObtenerReferenciasItemUseCase,
    private readonly obtenerRelacionesLinksItemUseCase: ObtenerRelacionesLinksItemUseCase,
    // Grupo 2
    private readonly obtenerRelacionesRefsItemUseCase: ObtenerRelacionesRefsItemUseCase,
    private readonly obtenerTipVersionUseCase: ObtenerTipVersionUseCase,
    private readonly obtenerVersionesUseCase: ObtenerVersionesUseCase,
    private readonly obtenerActividadesArchivoUseCase: ObtenerActividadesArchivoUseCase,
    // Upload
    private readonly subirArchivoUseCase: SubirArchivoUseCase,
    private readonly iniciarSubidaChunkedUseCase: IniciarSubidaChunkedUseCase,
    private readonly obtenerUrlsSubidaChunkedUseCase: ObtenerUrlsSubidaChunkedUseCase,
    private readonly completarSubidaChunkedUseCase: CompletarSubidaChunkedUseCase,
    // Create/Update/Delete
    private readonly crearItemUseCase: CrearItemUseCase,
    private readonly crearReferenciaItemUseCase: CrearReferenciaItemUseCase,
    private readonly actualizarItemUseCase: ActualizarItemUseCase,
    private readonly eliminarItemUseCase: EliminarItemUseCase,
    private readonly restaurarItemUseCase: RestaurarItemUseCase,
    private readonly desplazarItemUseCase: DesplazarItemUseCase,
    private readonly copiarItemUseCase: CopiarItemUseCase,
  ) {}

  /**
   * POST - Subir archivo completo a una carpeta específica
   * POST /data-management/items/:projectId/upload
   * IMPORTANTE: Esta ruta debe estar ANTES de otras rutas POST con {projectId}
   */
  @ApiOperation({
    summary: 'Subir archivo con flujo resumido multipart',
    description: 'Multipart file + dto.folderId; crea primera versión en ACC.',
  })
  @Post(':projectId/upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: getUploadMaxFileSizeBytes() },
    }),
  )
  @HttpCode(HttpStatus.CREATED)
  @DocumentLevelAccess()
  async subirArchivo(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: SubirArchivoDto,
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    await this.documentAccess.assertFolder(
      this.actor(request),
      projectId,
      dto.folderId,
      'upload',
    );
    const user = request.user!;
    const requestInfo = RequestInfoHelper.extract(request);
    const userRole =
      user?.roles && Array.isArray(user.roles) && user.roles.length > 0
        ? user.roles[0]?.nombre || user.roles[0]?.name || undefined
        : undefined;
    const resultado = await this.subirArchivoUseCase.execute(
      user.sub,
      projectId,
      dto.folderId,
      file,
      requestInfo.ipAddress,
      requestInfo.userAgent,
      userRole,
    );

    return ApiResponseDto.success(
      {
        storage: resultado.storage,
        item: resultado.item,
        included: resultado.included,
      },
      'Archivo subido exitosamente',
    );
  }

  @ApiOperation({
    summary: 'Iniciar subida por partes (Direct-to-S3)',
    description:
      'Crea storage y devuelve uploadKey + URLs firmadas del primer lote.',
  })
  @Post(':projectId/upload/chunked/init')
  @HttpCode(HttpStatus.OK)
  @DocumentLevelAccess()
  async iniciarSubidaChunked(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Body() dto: IniciarSubidaChunkedDto,
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    await this.documentAccess.assertFolder(
      this.actor(request),
      projectId,
      dto.folderId,
      'upload',
    );
    const user = request.user!;
    const data = await this.iniciarSubidaChunkedUseCase.execute(
      user.sub,
      projectId,
      dto,
    );
    return ApiResponseDto.success(data, 'Subida por partes inicializada');
  }

  @ApiOperation({
    summary: 'Obtener más URLs firmadas para subida por partes',
    description:
      'Usa uploadKey de una sesión iniciada y devuelve URLs del rango solicitado.',
  })
  @Post(':projectId/upload/chunked/urls')
  @HttpCode(HttpStatus.OK)
  @DocumentLevelAccess()
  async obtenerUrlsSubidaChunked(
    @Req() request: Request,
    @Param('projectId') _projectId: string,
    @Body() dto: ObtenerUrlsSubidaChunkedDto,
  ) {
    const user = request.user!;
    const data = await this.obtenerUrlsSubidaChunkedUseCase.execute(
      user.sub,
      dto,
    );
    return ApiResponseDto.success(data, 'URLs de subida obtenidas');
  }

  @ApiOperation({
    summary: 'Completar subida por partes (Direct-to-S3)',
    description: 'Finaliza uploadKey y crea item/version en ACC.',
  })
  @Post(':projectId/upload/chunked/complete')
  @HttpCode(HttpStatus.OK)
  @DocumentLevelAccess()
  async completarSubidaChunked(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Body() dto: CompletarSubidaChunkedDto,
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    await this.documentAccess.assertFolder(
      this.actor(request),
      projectId,
      dto.folderId,
      'upload',
    );
    const user = request.user!;
    const requestInfo = RequestInfoHelper.extract(request);
    const userRole =
      user?.roles && Array.isArray(user.roles) && user.roles.length > 0
        ? user.roles[0]?.nombre || user.roles[0]?.name || undefined
        : undefined;

    const data = await this.completarSubidaChunkedUseCase.execute(
      user.sub,
      projectId,
      dto,
      requestInfo.ipAddress,
      requestInfo.userAgent,
      userRole,
    );

    return ApiResponseDto.success(
      {
        storage: data.upload,
        item: data.item,
        included: data.included,
      },
      'Archivo subido exitosamente',
    );
  }

  /**
   * POST - Crear un nuevo item (primera versión de un archivo) - Método manual avanzado
   * POST /data-management/items/:projectId
   * IMPORTANTE: Esta ruta debe estar DESPUÉS de /upload
   */
  @ApiOperation({
    summary: 'Crear item manual (primer storage ya reservado)',
    description: 'Flujo avanzado sin multipart directo.',
  })
  @Post(':projectId')
  @HttpCode(HttpStatus.CREATED)
  @DocumentLevelAccess()
  async crearItem(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Body() dto: CrearItemDto,
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    await this.documentAccess.assertFolder(
      this.actor(request),
      projectId,
      this.requiredFolder(dto?.data?.relationships?.parent?.data?.id),
      'upload',
    );
    const user = request.user!;
    const resultado = await this.crearItemUseCase.execute(
      user.sub,
      projectId,
      dto,
    );

    return ApiResponseDto.success(
      {
        item: resultado.data,
        included: resultado.included || [],
      },
      'Item creado exitosamente',
    );
  }

  /**
   * GET - Obtener un item específico por ID
   * GET /data-management/items/:projectId/:itemId
   */
  @ApiOperation({
    summary: 'Obtener metadata del item desde ACC',
    description: 'Acepta includes vía query.',
  })
  @Get(':projectId/:itemId')
  @HttpCode(HttpStatus.OK)
  @DocumentLevelAccess()
  async obtenerItemPorId(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('itemId') itemId: string,
    @Query() queryParams: any,
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    await this.documentAccess.assertItem(
      this.actor(request),
      projectId,
      itemId,
      'view',
    );
    const user = request.user!;
    const resultado = await this.obtenerItemPorIdUseCase.execute(
      user.sub,
      projectId,
      itemId,
      queryParams,
    );

    return ApiResponseDto.success(resultado.data, 'Item obtenido exitosamente');
  }

  /**
   * GET - Descargar un item (archivo)
   * GET /data-management/items/:projectId/:itemId/download
   * Query opcional: versionId — si se envía, se descarga esa versión concreta (desde historial de versiones).
   */
  @ApiOperation({
    summary: 'Descargar binario del archivo',
    description:
      'Query versionId opcional para historial; audita rol del usuario JWT.',
  })
  @Get(':projectId/:itemId/download')
  @HttpCode(HttpStatus.OK)
  @DocumentLevelAccess()
  async descargarItem(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('itemId') itemId: string,
    @Query('versionId') versionIdQuery: string | undefined,
    @Res() res: Response,
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    await this.documentAccess.assertItem(
      this.actor(request),
      projectId,
      itemId,
      'download',
    );
    // Si el cliente cancela, también se corta la descarga desde Autodesk.
    const cancelacion = new AbortController();
    res.once('close', () => cancelacion.abort());

    try {
      const descarga = await this.descargarItemUseCase.execute(
        this.solicitudDescarga(request, projectId, itemId, versionIdQuery),
        cancelacion.signal,
      );
      res.set({
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': contentDispositionAdjunto(descarga.fileName),
        // Evita que el proxy acumule el archivo antes de enviarlo.
        'X-Accel-Buffering': 'no',
      });
      if (descarga.tamano) res.set('Content-Length', descarga.tamano);
      if (descarga.codificacion)
        res.set('Content-Encoding', descarga.codificacion);
      await pipeline(descarga.contenido, res);
    } catch (error) {
      if (cancelacion.signal.aborted) return;
      if (!res.headersSent) throw error;
      // Con la respuesta iniciada solo queda cortarla: el cliente detecta el fallo.
      res.destroy();
    }
  }

  /**
   * GET - Obtener una URL temporal para descargar directamente desde Autodesk
   * GET /data-management/items/:projectId/:itemId/download-url
   */
  @ApiOperation({
    summary: 'URL temporal de descarga directa',
    description:
      'Mismo permiso y auditoría que la descarga, sin pasar el archivo por la API. Query versionId opcional.',
  })
  @Get(':projectId/:itemId/download-url')
  @HttpCode(HttpStatus.OK)
  @DocumentLevelAccess()
  async obtenerUrlDescarga(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('itemId') itemId: string,
    @Query('versionId') versionIdQuery: string | undefined,
  ) {
    await this.documentAccess.assertItem(
      this.actor(request),
      projectId,
      itemId,
      'download',
    );
    const resultado = await this.descargarItemUseCase.obtenerUrl(
      this.solicitudDescarga(request, projectId, itemId, versionIdQuery),
    );
    return ApiResponseDto.success(resultado, 'Descarga lista');
  }

  private solicitudDescarga(
    request: Request,
    projectId: string,
    itemId: string,
    versionIdQuery: unknown,
  ): DescargaItemSolicitud {
    const user = request.user!;
    const { ipAddress, userAgent } = RequestInfoHelper.extract(request);
    const rol = Array.isArray(user.roles) ? user.roles[0] : undefined;
    const version: unknown = Array.isArray(versionIdQuery)
      ? versionIdQuery[0]
      : versionIdQuery;
    return {
      userId: user.sub,
      projectId,
      itemId,
      versionId:
        typeof version === 'string' ? version.trim() || undefined : undefined,
      ipAddress,
      userAgent,
      userRole: rol?.nombre || rol?.name || undefined,
    };
  }

  /**
   * GET - Obtener la URL de storage (URL firmada) de un item para visualización
   * GET /data-management/items/:projectId/:itemId/storage-url
   */
  @ApiOperation({
    summary: 'URL firmada S3/visualización rápida',
    description:
      'Usa APS para resolver storage del tip y devolver cadena HTTPS.',
  })
  @Get(':projectId/:itemId/storage-url')
  @HttpCode(HttpStatus.OK)
  @DocumentLevelAccess()
  async obtenerStorageUrl(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('itemId') itemId: string,
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    await this.documentAccess.assertItem(
      this.actor(request),
      projectId,
      itemId,
      'view',
    );
    const user = request.user!;
    const resultado = await this.obtenerStorageUrlItemUseCase.execute(
      user.sub,
      projectId,
      itemId,
    );

    return ApiResponseDto.success(
      resultado,
      'URL de storage obtenida exitosamente',
    );
  }

  /**
   * GET - Obtener el padre de un item
   * GET /data-management/items/:projectId/:itemId/parent
   */
  @ApiOperation({ summary: 'Carpeta contenedora inmediata del item' })
  @Get(':projectId/:itemId/parent')
  @HttpCode(HttpStatus.OK)
  @DocumentLevelAccess()
  async obtenerItemPadre(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('itemId') itemId: string,
    @Query() queryParams: any,
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    await this.documentAccess.assertItem(
      this.actor(request),
      projectId,
      itemId,
      'view',
    );
    const user = request.user!;
    const resultado = await this.obtenerItemPadreUseCase.execute(
      user.sub,
      projectId,
      itemId,
      queryParams,
    );

    return ApiResponseDto.success(
      resultado.data,
      'Item padre obtenido exitosamente',
    );
  }

  /**
   * GET - Obtener las referencias (refs) de un item
   * GET /data-management/items/:projectId/:itemId/refs
   */
  @ApiOperation({ summary: 'Referencias APS del item (refs)' })
  @Get(':projectId/:itemId/refs')
  @HttpCode(HttpStatus.OK)
  @DocumentLevelAccess()
  async obtenerReferencias(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('itemId') itemId: string,
    @Query() queryParams: any,
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    await this.documentAccess.assertItem(
      this.actor(request),
      projectId,
      itemId,
      'view',
    );
    const user = request.user!;
    const resultado = await this.obtenerReferenciasItemUseCase.execute(
      user.sub,
      projectId,
      itemId,
      queryParams,
    );

    return ApiResponseDto.success(
      { ...resultado, data: resultado.data, links: resultado.links },
      'Referencias obtenidas exitosamente',
    );
  }

  /**
   * GET - Obtener las relaciones de links de un item
   * GET /data-management/items/:projectId/:itemId/relationships/links
   */
  @ApiOperation({ summary: 'Relaciones links del item' })
  @Get(':projectId/:itemId/relationships/links')
  @HttpCode(HttpStatus.OK)
  @DocumentLevelAccess()
  async obtenerRelacionesLinks(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('itemId') itemId: string,
    @Query() queryParams: any,
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    await this.documentAccess.assertItem(
      this.actor(request),
      projectId,
      itemId,
      'view',
    );
    const user = request.user!;
    const resultado = await this.obtenerRelacionesLinksItemUseCase.execute(
      user.sub,
      projectId,
      itemId,
      queryParams,
    );

    return ApiResponseDto.success(
      resultado.data,
      'Relaciones de links obtenidas exitosamente',
    );
  }

  /**
   * GET - Obtener las relaciones de refs de un item
   * GET /data-management/items/:projectId/:itemId/relationships/refs
   */
  @ApiOperation({ summary: 'Relaciones refs del item' })
  @Get(':projectId/:itemId/relationships/refs')
  @HttpCode(HttpStatus.OK)
  @DocumentLevelAccess()
  async obtenerRelacionesRefs(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('itemId') itemId: string,
    @Query() queryParams: any,
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    await this.documentAccess.assertItem(
      this.actor(request),
      projectId,
      itemId,
      'view',
    );
    const user = request.user!;
    const resultado = await this.obtenerRelacionesRefsItemUseCase.execute(
      user.sub,
      projectId,
      itemId,
      queryParams,
    );

    return ApiResponseDto.success(
      resultado.data,
      'Relaciones de refs obtenidas exitosamente',
    );
  }

  /**
   * GET - Obtener la versión tip (más reciente) de un item
   * GET /data-management/items/:projectId/:itemId/tip
   */
  @ApiOperation({
    summary: 'Versión TIP más reciente',
    description: 'Devuelve el puntero a la última versión publicada.',
  })
  @Get(':projectId/:itemId/tip')
  @HttpCode(HttpStatus.OK)
  @DocumentLevelAccess()
  async obtenerTipVersion(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('itemId') itemId: string,
    @Query() queryParams: any,
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    await this.documentAccess.assertItem(
      this.actor(request),
      projectId,
      itemId,
      'view',
    );
    const user = request.user!;
    const resultado = await this.obtenerTipVersionUseCase.execute(
      user.sub,
      projectId,
      itemId,
      queryParams,
    );

    return ApiResponseDto.success(
      resultado.data,
      'Versión tip obtenida exitosamente',
    );
  }

  /**
   * GET - Obtener las versiones de un item
   * GET /data-management/items/:projectId/:itemId/versions
   */
  @ApiOperation({ summary: 'Historial cronológico de versiones APS' })
  @Get(':projectId/:itemId/versions')
  @HttpCode(HttpStatus.OK)
  @DocumentLevelAccess()
  async obtenerVersiones(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('itemId') itemId: string,
    @Query() queryParams: any,
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    await this.documentAccess.assertItem(
      this.actor(request),
      projectId,
      itemId,
      'view',
    );
    const user = request.user!;
    const resultado = await this.obtenerVersionesUseCase.execute(
      user.sub,
      projectId,
      itemId,
      queryParams,
    );

    return ApiResponseDto.success(
      { ...resultado, data: resultado.data, links: resultado.links },
      'Versiones obtenidas exitosamente',
    );
  }

  /**
   * GET - Obtener las actividades de un archivo
   * GET /data-management/items/:projectId/:itemId/activities
   */
  @ApiOperation({
    summary: 'Timeline de auditoría/actividad GVR sobre el archivo',
  })
  @Get(':projectId/:itemId/activities')
  @HttpCode(HttpStatus.OK)
  @DocumentLevelAccess()
  async obtenerActividadesArchivo(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('itemId') itemId: string,
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    await this.documentAccess.assertItem(
      this.actor(request),
      projectId,
      itemId,
      'view',
    );
    const user = request.user!;
    const resultado = await this.obtenerActividadesArchivoUseCase.execute(
      user.sub,
      projectId,
      itemId,
    );

    return ApiResponseDto.success(
      resultado,
      'Actividades del archivo obtenidas exitosamente',
    );
  }

  /**
   * POST - Crear una referencia en un item
   * POST /data-management/items/:projectId/:itemId/relationships/refs
   */
  @ApiOperation({ summary: 'Crear nueva ref que apunta a otro recurso' })
  @Post(':projectId/:itemId/relationships/refs')
  @HttpCode(HttpStatus.CREATED)
  @DocumentLevelAccess()
  async crearReferencia(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('itemId') itemId: string,
    @Body() dto: CrearReferenciaItemDto,
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    await this.documentAccess.assertItem(
      this.actor(request),
      projectId,
      itemId,
      'edit',
    );
    const user = request.user!;
    const resultado = await this.crearReferenciaItemUseCase.execute(
      user.sub,
      projectId,
      itemId,
      dto.data,
    );

    return ApiResponseDto.success(
      resultado.data,
      'Referencia creada exitosamente',
    );
  }

  /**
   * POST - Restaurar archivo eliminado (versión copyFrom)
   * POST /data-management/items/:projectId/:itemId/restore
   */
  @ApiOperation({
    summary: 'Restaurar archivo suprimido',
    description:
      'Crea versión desde la última no eliminada (copyFrom) y registra FILE_RESTORE.',
  })
  @Post(':projectId/:itemId/restore')
  @HttpCode(HttpStatus.OK)
  @DocumentLevelAccess()
  async restaurarItem(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('itemId') itemId: string,
    @Body() body?: { parentFolderId?: string },
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    if (body?.parentFolderId)
      await this.documentAccess.assertFolder(
        this.actor(request),
        projectId,
        body.parentFolderId,
        'edit',
      );
    else
      await this.documentAccess.assertItem(
        this.actor(request),
        projectId,
        itemId,
        'edit',
      );
    const user = request.user!;
    const requestInfo = RequestInfoHelper.extract(request);
    const userRole =
      user?.roles && Array.isArray(user.roles) && user.roles.length > 0
        ? user.roles[0]?.nombre || user.roles[0]?.name || undefined
        : undefined;
    const resultado = await this.restaurarItemUseCase.execute(
      user.sub,
      projectId,
      itemId,
      requestInfo.ipAddress,
      requestInfo.userAgent,
      userRole,
      body?.parentFolderId,
    );

    const message =
      resultado.message ||
      (resultado.wasAlreadyRestored
        ? 'El archivo no estaba eliminado'
        : 'Archivo restaurado exitosamente');

    return ApiResponseDto.success(
      {
        version: resultado.data || null,
        restoredAt: resultado.restoredAt || null,
        restoredFromVersionId: resultado.restoredFromVersionId || null,
        wasAlreadyRestored: resultado.wasAlreadyRestored || false,
      },
      message,
    );
  }

  /**
   * PATCH - Actualizar un item
   * PATCH /data-management/items/:projectId/:itemId
   */
  @ApiOperation({
    summary: 'Actualizar nombre o incluso cambiar estado lógico',
  })
  @Patch(':projectId/:itemId')
  @HttpCode(HttpStatus.OK)
  @DocumentLevelAccess()
  async actualizarItem(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('itemId') itemId: string,
    @Body() dto: ActualizarItemDto,
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    await this.documentAccess.assertItem(
      this.actor(request),
      projectId,
      itemId,
      'edit',
    );
    const user = request.user!;
    const requestInfo = RequestInfoHelper.extract(request);
    const userRole =
      user?.roles && Array.isArray(user.roles) && user.roles.length > 0
        ? user.roles[0]?.nombre || user.roles[0]?.name || undefined
        : undefined;
    const resultado = await this.actualizarItemUseCase.execute(
      user.sub,
      projectId,
      itemId,
      dto,
      requestInfo.ipAddress,
      requestInfo.userAgent,
      userRole,
    );

    return ApiResponseDto.success(
      resultado.data,
      'Item actualizado exitosamente',
    );
  }

  /**
   * DELETE - Eliminar un item (marcar como oculto/mover a papelera)
   * DELETE /data-management/items/:projectId/:itemId
   */
  @ApiOperation({
    summary: 'Eliminar archivo (marca Deleted en ACC)',
    description: 'Versión Deleted + auditoría de rol/IP.',
  })
  @Delete(':projectId/:itemId')
  @HttpCode(HttpStatus.OK)
  @DocumentLevelAccess()
  async eliminarItem(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('itemId') itemId: string,
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    await this.documentAccess.assertItem(
      this.actor(request),
      projectId,
      itemId,
      'delete',
    );
    const user = request.user!;
    const requestInfo = RequestInfoHelper.extract(request);
    const userRole =
      user?.roles && Array.isArray(user.roles) && user.roles.length > 0
        ? user.roles[0]?.nombre || user.roles[0]?.name || undefined
        : undefined;
    const resultado = await this.eliminarItemUseCase.execute(
      user.sub,
      projectId,
      itemId,
      requestInfo.ipAddress,
      requestInfo.userAgent,
      userRole,
    );

    const message =
      resultado.message ||
      (resultado.wasAlreadyDeleted
        ? 'El item ya estaba marcado como eliminado'
        : 'Item marcado como eliminado creando versión Deleted');

    return ApiResponseDto.success(
      {
        deletedVersion: resultado.data || null,
        deletedAt: resultado.deletedAt || null,
        wasAlreadyDeleted: resultado.wasAlreadyDeleted || false,
      },
      message,
    );
  }

  /**
   * PATCH - Desplazar (mover) un item a otra carpeta
   * PATCH /data-management/items/:projectId/:itemId/move
   */
  @ApiOperation({ summary: 'Mover item entre carpetas APS' })
  @Patch(':projectId/:itemId/move')
  @HttpCode(HttpStatus.OK)
  @DocumentLevelAccess()
  async desplazarItem(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('itemId') itemId: string,
    @Body() dto: DesplazarItemDto,
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    await this.documentAccess.assertItem(
      this.actor(request),
      projectId,
      itemId,
      'edit',
    );
    await this.documentAccess.assertFolder(
      this.actor(request),
      projectId,
      this.requiredFolder(dto.targetFolderId),
      'upload',
    );
    const user = request.user!;
    const requestInfo = RequestInfoHelper.extract(request);
    const userRole =
      user?.roles && Array.isArray(user.roles) && user.roles.length > 0
        ? user.roles[0]?.nombre || user.roles[0]?.name || undefined
        : undefined;
    const resultado = await this.desplazarItemUseCase.execute(
      user.sub,
      projectId,
      itemId,
      dto,
      requestInfo.ipAddress,
      requestInfo.userAgent,
      userRole,
    );

    return ApiResponseDto.success(
      resultado.data,
      'Archivo desplazado exitosamente',
    );
  }

  /**
   * POST - Copiar un item (versión) a una carpeta destino
   * POST /data-management/items/:projectId/copy
   */
  @ApiOperation({
    summary: 'Duplicar contenido seleccionando versión fuente destino',
  })
  @Post(':projectId/copy')
  @HttpCode(HttpStatus.CREATED)
  @DocumentLevelAccess()
  async copiarItem(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Body() dto: CopiarItemDto,
  ) {
    // Nivel del proyecto/carpeta (useraccaccess); el rol sólo aporta el acceso total.
    await this.documentAccess.assertItem(
      this.actor(request),
      projectId,
      dto.sourceItemId,
      'download',
    );
    await this.documentAccess.assertFolder(
      this.actor(request),
      projectId,
      this.requiredFolder(dto.targetFolderId),
      'upload',
    );
    const user = request.user!;
    const requestInfo = RequestInfoHelper.extract(request);
    const userRole =
      user?.roles && Array.isArray(user.roles) && user.roles.length > 0
        ? user.roles[0]?.nombre || user.roles[0]?.name || undefined
        : undefined;
    const resultado = await this.copiarItemUseCase.execute(
      user.sub,
      projectId,
      dto,
      requestInfo.ipAddress,
      requestInfo.userAgent,
      userRole,
    );

    return ApiResponseDto.success(
      resultado?.data ?? resultado,
      'Archivo copiado exitosamente',
    );
  }
}
