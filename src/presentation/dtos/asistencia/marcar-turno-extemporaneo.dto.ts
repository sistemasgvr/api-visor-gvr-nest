import { z } from 'zod';
import { defineZodDto } from '../../validation/zod-dto';

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  campoFecha,
  campoHora,
  campoIdTrabajador,
  campoMotivo,
  campoOrden,
} from './campos-asistencia';

export class MarcarTurnoExtemporaneoDto {
  static readonly schema: z.ZodType<MarcarTurnoExtemporaneoDto> =
    defineZodDto<MarcarTurnoExtemporaneoDto>('MarcarTurnoExtemporaneoDto', {
      idTrabajador: campoIdTrabajador,
      fecha: { ...campoFecha, description: 'Día pasado a corregir.' },
      orden: campoOrden,
      horaingreso: campoHora('08:00'),
      horasalida: campoHora('17:00'),
      motivo: campoMotivo,
    });

  @ApiProperty({ minimum: 1 })
  idTrabajador: number;

  @ApiProperty({ format: 'date', example: '2026-12-01' })
  fecha: string;

  @ApiProperty({ minimum: 1, maximum: 20, example: 1 })
  orden: number;

  @ApiProperty({ example: '08:00' })
  horaingreso: string;

  @ApiProperty({ example: '17:00' })
  horasalida: string;

  @ApiPropertyOptional({ maxLength: 300 })
  motivo?: string;
}
