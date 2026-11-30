import { z } from 'zod';
import { defineZodDto } from '../../validation/zod-dto';

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { campoFecha } from './campos-asistencia';

const RANGO =
  'Rango inclusivo de máximo 31 días; un rango invertido o más largo responde 400.';

/** Rango de fechas del registro diario y del PDF. */
export class AsistenciaPeriodoQueryDto {
  static readonly schema: z.ZodType<AsistenciaPeriodoQueryDto> =
    defineZodDto<AsistenciaPeriodoQueryDto>('AsistenciaPeriodoQueryDto', {
      fechaInicio: { ...campoFecha, example: '2026-11-01' },
      fechaFin: { ...campoFecha, example: '2026-11-30', description: RANGO },
    });

  @ApiProperty({ format: 'date', example: '2026-11-01' })
  fechaInicio: string;

  @ApiProperty({ format: 'date', example: '2026-11-30', description: RANGO })
  fechaFin: string;
}

/** Tablero de supervisión: rango de fechas y página de colaboradores. */
export class ResumenAsistenciaQueryDto {
  static readonly schema: z.ZodType<ResumenAsistenciaQueryDto> =
    defineZodDto<ResumenAsistenciaQueryDto>('ResumenAsistenciaQueryDto', {
      fechaInicio: { ...campoFecha, example: '2026-11-01' },
      fechaFin: { ...campoFecha, example: '2026-11-30', description: RANGO },
      limit: {
        schema: z.number().int().min(1).max(100),
        optional: true,
        coerce: 'number',
      },
      offset: {
        schema: z.number().int().min(0).max(100000),
        optional: true,
        coerce: 'number',
      },
    });

  @ApiProperty({ format: 'date', example: '2026-11-01' })
  fechaInicio: string;

  @ApiProperty({ format: 'date', example: '2026-11-30', description: RANGO })
  fechaFin: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 10 })
  limit?: number;

  @ApiPropertyOptional({ minimum: 0, default: 0 })
  offset?: number;
}

export class AsistenciaTrabajadorParamsDto {
  static readonly schema: z.ZodType<AsistenciaTrabajadorParamsDto> =
    defineZodDto<AsistenciaTrabajadorParamsDto>(
      'AsistenciaTrabajadorParamsDto',
      {
        idTrabajador: {
          schema: z.number().int().min(1).max(2147483647),
          coerce: 'number',
        },
      },
    );

  @ApiProperty({ minimum: 1 })
  idTrabajador: number;
}
