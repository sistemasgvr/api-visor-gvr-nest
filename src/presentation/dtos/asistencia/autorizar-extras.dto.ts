import { z } from 'zod';
import { defineZodDto } from '../../validation/zod-dto';

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  campoFecha,
  campoIdTrabajador,
  campoMotivo,
} from './campos-asistencia';

export class AutorizarExtrasDto {
  static readonly schema: z.ZodType<AutorizarExtrasDto> =
    defineZodDto<AutorizarExtrasDto>('AutorizarExtrasDto', {
      idTrabajador: campoIdTrabajador,
      fecha: { ...campoFecha, description: 'Hoy o una fecha futura.' },
      minutos: {
        schema: z.number().int().min(0).max(1439),
        description: 'Minutos autorizados; 0 revoca la autorización.',
        example: 60,
      },
      motivo: campoMotivo,
    });

  @ApiProperty({ minimum: 1 })
  idTrabajador: number;

  @ApiProperty({ format: 'date', example: '2026-12-01' })
  fecha: string;

  @ApiProperty({ minimum: 0, maximum: 1439, example: 60 })
  minutos: number;

  @ApiPropertyOptional({ maxLength: 300 })
  motivo?: string;
}
