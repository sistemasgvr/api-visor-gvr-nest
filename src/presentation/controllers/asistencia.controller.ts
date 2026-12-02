import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  Req,
  Res,
  StreamableFile,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import type { ArchivoReporte } from '../../application/ports/reporte-asistencia-pdf.port';
import { ObtenerEstadoAsistenciaUseCase } from '../../application/use-cases/asistencia/obtener-estado-asistencia.use-case';
import { MarcarAsistenciaUseCase } from '../../application/use-cases/asistencia/marcar-asistencia.use-case';
import { HabilitarTurnoUseCase } from '../../application/use-cases/asistencia/habilitar-turno.use-case';
import { MarcarTurnoExtemporaneoUseCase } from '../../application/use-cases/asistencia/marcar-turno-extemporaneo.use-case';
import { AutorizarExtrasUseCase } from '../../application/use-cases/asistencia/autorizar-extras.use-case';
import { ObtenerTurnosCalendarioUseCase } from '../../application/use-cases/asistencia/obtener-turnos-calendario.use-case';
import { GuardarTurnosDiaUseCase } from '../../application/use-cases/asistencia/guardar-turnos-dia.use-case';
import { ListarAsistenciaPeriodoUseCase } from '../../application/use-cases/asistencia/listar-asistencia-periodo.use-case';
import { ExportarAsistenciaPdfUseCase } from '../../application/use-cases/asistencia/exportar-asistencia-pdf.use-case';
import { ListarTrabajadoresAsistenciaUseCase } from '../../application/use-cases/asistencia/listar-trabajadores-asistencia.use-case';
import { ResumenAsistenciaUseCase } from '../../application/use-cases/asistencia/resumen-asistencia.use-case';
import { CerrarDiaAsistenciaUseCase } from '../../application/use-cases/asistencia/cerrar-dia-asistencia.use-case';
import { GuardarComentarioDiaUseCase } from '../../application/use-cases/asistencia/guardar-comentario-dia.use-case';
import { RegistrarTurnoHabilitadoUseCase } from '../../application/use-cases/asistencia/registrar-turno-habilitado.use-case';
import { ListarPendientesRegistroUseCase } from '../../application/use-cases/asistencia/listar-pendientes-registro.use-case';
import { ListarAsistenciaEquipoUseCase } from '../../application/use-cases/asistencia/listar-asistencia-equipo.use-case';
import { ExportarAsistenciaEquipoPdfUseCase } from '../../application/use-cases/asistencia/exportar-asistencia-equipo-pdf.use-case';
import { JwtAuthGuard } from '../../infrastructure/auth/jwt-auth.guard';
import {
  AuthenticatedAccess,
  ContextualAuthorization,
  type GranularScopesByCode,
  RequireGranularPermission,
  RequireScopedPermission,
  RequireWorkerPermission,
} from '../../infrastructure/auth/granular-permission.guard';
import { ActorId } from '../http/granted-scopes.decorator';
import { ApiResponseDto } from '../dtos/common/api-response.dto';
import { MarcarAsistenciaDto } from '../dtos/asistencia/marcar-asistencia.dto';
import {
  HabilitarTurnoDto,
  HabilitarTurnoPasadoDto,
} from '../dtos/asistencia/habilitar-turno.dto';
import { RegistrarTurnoHabilitadoDto } from '../dtos/asistencia/registrar-turno-habilitado.dto';
import { MarcarTurnoExtemporaneoDto } from '../dtos/asistencia/marcar-turno-extemporaneo.dto';
import { AutorizarExtrasDto } from '../dtos/asistencia/autorizar-extras.dto';
import { GuardarTurnosDiaDto } from '../dtos/asistencia/guardar-turnos-dia.dto';
import {
  AsistenciaPeriodoQueryDto,
  AsistenciaTrabajadorParamsDto,
  ResumenAsistenciaQueryDto,
} from '../dtos/asistencia/asistencia-periodo.dto';
import {
  ComentarioDiaParamsDto,
  GuardarComentarioDiaDto,
} from '../dtos/asistencia/guardar-comentario-dia.dto';
import {
  CerrarDiaCronQueryDto,
  TurnosCalendarioParamsDto,
  TurnosDiaParamsDto,
} from '../dtos/asistencia/asistencia-params.dto';

const VER = 'asistencia.registro.ver';
const HABILITAR_TURNO = 'asistencia.registro.habilitar_turno';
const HABILITAR_TURNO_PASADO = 'asistencia.registro.habilitar_turno_pasado';
const HABILITAR_HORAS_EXTRAS = 'asistencia.registro.habilitar_horas_extras';
const COMENTAR = 'asistencia.registro.comentar';
const HABILITAR_REGISTRO_PASADO = 'asistencia.registro.habilitar_registro_pasado';
const CONFIGURAR_TURNOS = 'asistencia.turnos.configurar';

@ApiTags('asistencia')
@ApiBearerAuth('access-token')
@Controller('asistencia')
export class AsistenciaController {
  constructor(
    private readonly obtenerEstadoUseCase: ObtenerEstadoAsistenciaUseCase,
    private readonly marcarUseCase: MarcarAsistenciaUseCase,
    private readonly habilitarTurnoUseCase: HabilitarTurnoUseCase,
    private readonly marcarTurnoExtemporaneoUseCase: MarcarTurnoExtemporaneoUseCase,
    private readonly autorizarExtrasUseCase: AutorizarExtrasUseCase,
    private readonly obtenerTurnosCalendarioUseCase: ObtenerTurnosCalendarioUseCase,
    private readonly guardarTurnosDiaUseCase: GuardarTurnosDiaUseCase,
    private readonly listarPeriodoUseCase: ListarAsistenciaPeriodoUseCase,
    private readonly exportarPdfUseCase: ExportarAsistenciaPdfUseCase,
    private readonly listarTrabajadoresUseCase: ListarTrabajadoresAsistenciaUseCase,
    private readonly resumenUseCase: ResumenAsistenciaUseCase,
    private readonly cerrarDiaUseCase: CerrarDiaAsistenciaUseCase,
    private readonly guardarComentarioDiaUseCase: GuardarComentarioDiaUseCase,
    private readonly registrarTurnoHabilitadoUseCase: RegistrarTurnoHabilitadoUseCase,
    private readonly listarPendientesRegistroUseCase: ListarPendientesRegistroUseCase,
    private readonly listarEquipoUseCase: ListarAsistenciaEquipoUseCase,
    private readonly exportarEquipoPdfUseCase: ExportarAsistenciaEquipoPdfUseCase,
    private readonly configService: ConfigService,
  ) {}

  @Get('estado')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary:
      'Estado de asistencia propio de hoy: turnos, marcas y siguiente marca',
  })
  @AuthenticatedAccess(
    'Asistencia de la propia sesión; SQL comprueba que el colaborador registre asistencia',
  )
  async obtenerEstado(@ActorId() idUsuario: number) {
    return ApiResponseDto.success(
      await this.obtenerEstadoUseCase.execute(idUsuario),
    );
  }

  @Post('marcas')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Registrar el ingreso o la salida de un turno propio con la hora del servidor',
  })
  @AuthenticatedAccess(
    'Marca de la propia sesión; SQL comprueba que el colaborador registre asistencia',
  )
  async marcar(
    @ActorId() idUsuario: number,
    @Body() data: MarcarAsistenciaDto,
  ) {
    return ApiResponseDto.success(
      await this.marcarUseCase.execute(
        idUsuario,
        data.orden,
        data.tipo,
        data.motivo,
      ),
      'Marca registrada',
    );
  }

  @Post('turnos/habilitar')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Re-habilitar un turno de hoy para que el colaborador lo registre con horas manuales',
  })
  @RequireWorkerPermission(HABILITAR_TURNO, 'body')
  async habilitarTurno(
    @ActorId() idUsuario: number,
    @Body() data: HabilitarTurnoDto,
  ) {
    return ApiResponseDto.success(
      await this.habilitarTurnoUseCase.execute(
        idUsuario,
        data.idTrabajador,
        data.orden,
        data.motivo,
        null,
      ),
      'Turno re-habilitado',
    );
  }

  @Post('turnos/habilitar-pasado')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Re-habilitar un turno de un día pasado para que el colaborador lo registre con horas manuales',
  })
  @RequireWorkerPermission(HABILITAR_REGISTRO_PASADO, 'body')
  async habilitarTurnoPasado(
    @ActorId() idUsuario: number,
    @Body() data: HabilitarTurnoPasadoDto,
  ) {
    return ApiResponseDto.success(
      await this.habilitarTurnoUseCase.execute(
        idUsuario,
        data.idTrabajador,
        data.orden,
        data.motivo,
        data.fecha,
      ),
      'Turno re-habilitado',
    );
  }

  @Post('marcas/registro')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Registrar con horas manuales un turno propio que el supervisor re-habilitó',
  })
  @AuthenticatedAccess(
    'Registro de la propia sesión; SQL comprueba que el turno esté re-habilitado',
  )
  async registrarTurnoHabilitado(
    @ActorId() idUsuario: number,
    @Body() data: RegistrarTurnoHabilitadoDto,
  ) {
    return ApiResponseDto.success(
      await this.registrarTurnoHabilitadoUseCase.execute(idUsuario, data),
      'Turno registrado',
    );
  }

  @Get('pendientes')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Turnos re-habilitados que el propio colaborador aún debe registrar',
  })
  @AuthenticatedAccess('Pendientes de la propia sesión')
  async listarPendientesRegistro(@ActorId() idUsuario: number) {
    return ApiResponseDto.success(
      await this.listarPendientesRegistroUseCase.execute(idUsuario),
    );
  }

  @Post('turnos/extemporaneo')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Corregir un turno de un día pasado con horas manuales',
  })
  @RequireWorkerPermission(HABILITAR_TURNO_PASADO, 'body')
  async marcarTurnoExtemporaneo(
    @ActorId() idUsuario: number,
    @Body() data: MarcarTurnoExtemporaneoDto,
  ) {
    return ApiResponseDto.success(
      await this.marcarTurnoExtemporaneoUseCase.execute(idUsuario, {
        idTrabajador: data.idTrabajador,
        fecha: data.fecha,
        orden: data.orden,
        horaIngreso: data.horaingreso,
        horaSalida: data.horasalida,
        motivo: data.motivo,
      }),
      'Turno corregido',
    );
  }

  @Post('extras')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Autorizar (o revocar con 0) minutos de horas extras de un colaborador en una fecha',
  })
  @RequireWorkerPermission(HABILITAR_HORAS_EXTRAS, 'body')
  async autorizarExtras(
    @ActorId() idUsuario: number,
    @Body() data: AutorizarExtrasDto,
  ) {
    return ApiResponseDto.success(
      await this.autorizarExtrasUseCase.execute(
        idUsuario,
        data.idTrabajador,
        data.fecha,
        data.minutos,
        data.motivo,
      ),
      data.minutos > 0
        ? 'Horas extras autorizadas'
        : 'Autorización de horas extras revocada',
    );
  }

  @Put('trabajadores/:idTrabajador/dias/:fecha/comentario')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary:
      'Guardar (o borrar con texto vacío) el comentario del día de un colaborador',
  })
  @RequireWorkerPermission(COMENTAR)
  async guardarComentarioDia(
    @ActorId() idUsuario: number,
    @Param() params: ComentarioDiaParamsDto,
    @Body() data: GuardarComentarioDiaDto,
  ) {
    return ApiResponseDto.success(
      await this.guardarComentarioDiaUseCase.execute(
        idUsuario,
        params.idTrabajador,
        params.fecha,
        data.texto,
      ),
      data.texto.trim() ? 'Comentario guardado' : 'Comentario eliminado',
    );
  }

  @Get('calendarios/:idCalendario/turnos')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Turnos de asistencia configurados por día de un calendario',
  })
  @RequireGranularPermission(CONFIGURAR_TURNOS)
  async obtenerTurnosCalendario(@Param() params: TurnosCalendarioParamsDto) {
    return ApiResponseDto.success(
      await this.obtenerTurnosCalendarioUseCase.execute(params.idCalendario),
    );
  }

  @Put('calendarios/:idCalendario/dias/:diasemana/turnos')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary:
      'Reemplazar los turnos de asistencia de un día de la semana del calendario',
  })
  @RequireGranularPermission(CONFIGURAR_TURNOS)
  async guardarTurnosDia(
    @ActorId() idUsuario: number,
    @Param() params: TurnosDiaParamsDto,
    @Body() data: GuardarTurnosDiaDto,
  ) {
    return ApiResponseDto.success(
      await this.guardarTurnosDiaUseCase.execute(
        idUsuario,
        params.idCalendario,
        params.diasemana,
        data.turnos,
      ),
      'Turnos guardados',
    );
  }

  @Get('registro/equipo')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary:
      'Registro por turnos de todos los colaboradores del alcance en un rango (máximo 31 días)',
  })
  @RequireScopedPermission(VER)
  async listarRegistroEquipo(
    @ActorId() idUsuario: number,
    @Req() request: Request & { granularScopes?: GranularScopesByCode },
    @Query() query: AsistenciaPeriodoQueryDto,
  ) {
    return ApiResponseDto.success(
      await this.listarEquipoUseCase.execute(
        idUsuario,
        request.granularScopes?.[VER] ?? [],
        query.fechaInicio,
        query.fechaFin,
        query.imagenes ?? false,
      ),
    );
  }

  @Get('registro/equipo/pdf')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary:
      'Registro de asistencia de todo el equipo en un solo PDF (D.S. 004-2006-TR)',
  })
  @ApiProduces('application/pdf')
  @RequireScopedPermission(VER)
  async exportarPdfEquipo(
    @ActorId() idUsuario: number,
    @Req() request: Request & { granularScopes?: GranularScopesByCode },
    @Query() query: AsistenciaPeriodoQueryDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.archivoPdf(
      response,
      await this.exportarEquipoPdfUseCase.execute(
        idUsuario,
        request.granularScopes?.[VER] ?? [],
        query.fechaInicio,
        query.fechaFin,
      ),
    );
  }

  @Get('registro')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary:
      'Asistencia propia por turnos en un rango de fechas (máximo 31 días) con totales',
  })
  @AuthenticatedAccess('Reporte de asistencia de la propia sesión')
  async listarRegistroPropio(
    @ActorId() idUsuario: number,
    @Query() query: AsistenciaPeriodoQueryDto,
  ) {
    return ApiResponseDto.success(
      await this.listarPeriodoUseCase.execute(
        idUsuario,
        null,
        query.fechaInicio,
        query.fechaFin,
        query.imagenes ?? false,
      ),
    );
  }

  @Get('trabajadores')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary:
      'Colaboradores que registran asistencia, según el alcance de asistencia.registro.ver',
  })
  @RequireScopedPermission(VER)
  async listarTrabajadores(
    @ActorId() idUsuario: number,
    @Req() request: Request & { granularScopes?: GranularScopesByCode },
  ) {
    return ApiResponseDto.success(
      await this.listarTrabajadoresUseCase.execute(
        idUsuario,
        request.granularScopes?.[VER] ?? [],
      ),
    );
  }

  @Get('resumen')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary:
      'Tablero de asistencia: totales por colaborador en un rango de fechas, paginado',
  })
  @RequireScopedPermission(VER)
  async resumen(
    @ActorId() idUsuario: number,
    @Req() request: Request & { granularScopes?: GranularScopesByCode },
    @Query() query: ResumenAsistenciaQueryDto,
  ) {
    return ApiResponseDto.success(
      await this.resumenUseCase.execute(
        idUsuario,
        request.granularScopes?.[VER] ?? [],
        {
          desde: query.fechaInicio,
          hasta: query.fechaFin,
          limit: query.limit ?? 10,
          offset: query.offset ?? 0,
        },
      ),
    );
  }

  @Get('trabajadores/:idTrabajador/registro')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary:
      'Asistencia de un colaborador por turnos en un rango de fechas (máximo 31 días) con totales',
  })
  @RequireWorkerPermission(VER)
  async listarRegistroTrabajador(
    @ActorId() idUsuario: number,
    @Param() params: AsistenciaTrabajadorParamsDto,
    @Query() query: AsistenciaPeriodoQueryDto,
  ) {
    return ApiResponseDto.success(
      await this.listarPeriodoUseCase.execute(
        idUsuario,
        params.idTrabajador,
        query.fechaInicio,
        query.fechaFin,
        query.imagenes ?? false,
      ),
    );
  }

  @Get('registro/pdf')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Registro de asistencia propio en PDF (D.S. 004-2006-TR)',
  })
  @ApiProduces('application/pdf')
  @AuthenticatedAccess('Reporte de asistencia de la propia sesión')
  async exportarPdfPropio(
    @ActorId() idUsuario: number,
    @Query() query: AsistenciaPeriodoQueryDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.archivoPdf(
      response,
      await this.exportarPdfUseCase.execute(
        idUsuario,
        null,
        query.fechaInicio,
        query.fechaFin,
      ),
    );
  }

  @Get('trabajadores/:idTrabajador/registro/pdf')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary:
      'Registro de asistencia de un colaborador en PDF (D.S. 004-2006-TR)',
  })
  @ApiProduces('application/pdf')
  @RequireWorkerPermission(VER)
  async exportarPdfTrabajador(
    @ActorId() idUsuario: number,
    @Param() params: AsistenciaTrabajadorParamsDto,
    @Query() query: AsistenciaPeriodoQueryDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.archivoPdf(
      response,
      await this.exportarPdfUseCase.execute(
        idUsuario,
        params.idTrabajador,
        query.fechaInicio,
        query.fechaFin,
      ),
    );
  }

  @Get('cron/cerrar-dia')
  @ApiOperation({
    summary:
      'Cron: cerrar el día de asistencia (turnos abiertos → incompletos)',
    description:
      'Requiere CRON_SECRET configurado y query `key`. Opcional `fecha=YYYY-MM-DD` (día pasado); por defecto, ayer en hora de Lima.',
    security: [],
  })
  @ContextualAuthorization('Cron con CRON_SECRET')
  async cronCerrarDia(@Query() query: CerrarDiaCronQueryDto) {
    const secret = this.configService.get<string>('CRON_SECRET');
    if (!secret || query.key !== secret) {
      throw new UnauthorizedException('Cron no autorizado');
    }
    return ApiResponseDto.success(
      await this.cerrarDiaUseCase.execute(query.fecha ?? null),
      'Cierre de asistencia ejecutado',
    );
  }

  private archivoPdf(response: Response, archivo: ArchivoReporte) {
    response.setHeader('Content-Type', 'application/pdf');
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${archivo.nombreArchivo}"`,
    );
    response.setHeader('Cache-Control', 'no-store');
    return new StreamableFile(archivo.contenido);
  }
}
