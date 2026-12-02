import { Module } from '@nestjs/common';
import { ASISTENCIA_REPOSITORY } from '../../domain/repositories/asistencia.repository.interface';
import { AsistenciaRepository } from '../../infrastructure/repositories/asistencia.repository';
import { AsistenciaController } from '../../presentation/controllers/asistencia.controller';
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
import { REPORTE_ASISTENCIA_PDF } from '../../application/ports/reporte-asistencia-pdf.port';
import { ReporteAsistenciaPdfService } from '../../infrastructure/services/reporte-asistencia-pdf.service';
import { applicationProvider } from '../application.providers';
import { AuthenticationModule } from './platform/authentication.module';
import { DatabaseModule } from './platform/database.module';
import { StorageModule } from './platform/storage.module';
import { IMAGENES_REPORTE } from '../../application/ports/imagenes-reporte.port';
import { ImagenesReporteService } from '../../infrastructure/services/imagenes-reporte.service';

@Module({
  imports: [DatabaseModule, AuthenticationModule, StorageModule],
  controllers: [AsistenciaController],
  providers: [
    { provide: ASISTENCIA_REPOSITORY, useClass: AsistenciaRepository },
    applicationProvider(ObtenerEstadoAsistenciaUseCase),
    applicationProvider(MarcarAsistenciaUseCase),
    applicationProvider(HabilitarTurnoUseCase),
    applicationProvider(MarcarTurnoExtemporaneoUseCase),
    applicationProvider(AutorizarExtrasUseCase),
    applicationProvider(ObtenerTurnosCalendarioUseCase),
    applicationProvider(GuardarTurnosDiaUseCase),
    applicationProvider(ListarAsistenciaPeriodoUseCase),
    applicationProvider(ListarTrabajadoresAsistenciaUseCase),
    applicationProvider(ResumenAsistenciaUseCase),
    applicationProvider(CerrarDiaAsistenciaUseCase),
    applicationProvider(GuardarComentarioDiaUseCase),
    applicationProvider(RegistrarTurnoHabilitadoUseCase),
    applicationProvider(ListarPendientesRegistroUseCase),
    { provide: REPORTE_ASISTENCIA_PDF, useClass: ReporteAsistenciaPdfService },
    { provide: IMAGENES_REPORTE, useClass: ImagenesReporteService },
    applicationProvider(ExportarAsistenciaPdfUseCase),
    applicationProvider(ListarAsistenciaEquipoUseCase),
    applicationProvider(ExportarAsistenciaEquipoPdfUseCase),
  ],
})
export class AsistenciaModule {}
