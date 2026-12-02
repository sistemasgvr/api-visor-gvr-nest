import { z } from 'zod';
import { defineZodDto } from '../../validation/zod-dto';

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  campoFecha,
  campoIdTrabajador,
  campoMotivo,
  campoOrden,
} from './campos-asistencia';

export class HabilitarTurnoDto {
  static readonly schema: z.ZodType<HabilitarTurnoDto> =
    defineZodDto<HabilitarTurnoDto>('HabilitarTurnoDto', {
      idTrabajador: campoIdTrabajador,
      orden: campoOrden,
      motivo: campoMotivo,
    });

  @ApiProperty({ minimum: 1 })
  idTrabajador: number;

  @ApiProperty({ minimum: 1, maximum: 20, example: 1 })
  orden: number;

  @ApiPropertyOptional({ maxLength: 300 })
  motivo?: string;
}

export class HabilitarTurnoPasadoDto {
  static readonly schema: z.ZodType<HabilitarTurnoPasadoDto> =
    defineZodDto<HabilitarTurnoPasadoDto>('HabilitarTurnoPasadoDto', {
      idTrabajador: campoIdTrabajador,
      fecha: { ...campoFecha, description: 'Día pasado del turno a re-habilitar.' },
      orden: campoOrden,
      motivo: campoMotivo,
    });

  @ApiProperty({ minimum: 1 })
  idTrabajador: number;

  @ApiProperty({ format: 'date', example: '2026-11-28' })
  fecha: string;

  @ApiProperty({ minimum: 1, maximum: 20, example: 1 })
  orden: number;

  @ApiPropertyOptional({ maxLength: 300 })
  motivo?: string;
}
