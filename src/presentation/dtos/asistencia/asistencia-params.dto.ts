import { z } from 'zod';
import { defineZodDto } from '../../validation/zod-dto';

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { campoFecha } from './campos-asistencia';

export class TurnosCalendarioParamsDto {
  static readonly schema: z.ZodType<TurnosCalendarioParamsDto> =
    defineZodDto<TurnosCalendarioParamsDto>('TurnosCalendarioParamsDto', {
      idCalendario: {
        schema: z.number().int().min(1).max(2147483647),
        coerce: 'number',
      },
    });

  @ApiProperty({ minimum: 1 })
  idCalendario: number;
}

export class TurnosDiaParamsDto {
  static readonly schema: z.ZodType<TurnosDiaParamsDto> =
    defineZodDto<TurnosDiaParamsDto>('TurnosDiaParamsDto', {
      idCalendario: {
        schema: z.number().int().min(1).max(2147483647),
        coerce: 'number',
      },
      diasemana: {
        schema: z.number().int().min(1).max(7),
        coerce: 'number',
        description: 'Lunes=1, domingo=7.',
      },
    });

  @ApiProperty({ minimum: 1 })
  idCalendario: number;

  @ApiProperty({ minimum: 1, maximum: 7, description: 'Lunes=1, domingo=7.' })
  diasemana: number;
}

/** Cron de cierre: la clave se compara en el controlador; la fecha es opcional (por defecto, ayer). */
export class CerrarDiaCronQueryDto {
  static readonly schema: z.ZodType<CerrarDiaCronQueryDto> =
    defineZodDto<CerrarDiaCronQueryDto>('CerrarDiaCronQueryDto', {
      key: { schema: z.string().max(500), optional: true },
      fecha: {
        ...campoFecha,
        optional: true,
        description:
          'Día pasado a cerrar. Si se omite: el día anterior (hora de Lima).',
      },
    });

  @ApiPropertyOptional({ description: 'CRON_SECRET' })
  key?: string;

  @ApiPropertyOptional({ format: 'date', example: '2026-11-28' })
  fecha?: string;
}
