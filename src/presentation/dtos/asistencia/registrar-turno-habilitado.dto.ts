import { z } from 'zod';
import { defineZodDto } from '../../validation/zod-dto';

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { campoFecha, campoHora, campoOrden } from './campos-asistencia';

export class RegistrarTurnoHabilitadoDto {
  static readonly schema: z.ZodType<RegistrarTurnoHabilitadoDto> =
    defineZodDto<RegistrarTurnoHabilitadoDto>('RegistrarTurnoHabilitadoDto', {
      fecha: campoFecha,
      orden: campoOrden,
      horaIngreso: campoHora('09:00'),
      horaSalida: {
        ...campoHora('13:00'),
        optional: true,
        description: 'Obligatoria en días pasados; hoy puede marcarse después.',
      },
    });

  @ApiProperty({ format: 'date', example: '2026-11-28' })
  fecha: string;

  @ApiProperty({ minimum: 1, maximum: 20, example: 1 })
  orden: number;

  @ApiProperty({ example: '09:00' })
  horaIngreso: string;

  @ApiPropertyOptional({ example: '13:00' })
  horaSalida?: string;
}
