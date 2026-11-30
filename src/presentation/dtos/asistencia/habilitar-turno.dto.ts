import { z } from 'zod';
import { defineZodDto } from '../../validation/zod-dto';

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  campoHora,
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
      horaIngreso: {
        ...campoHora('09:40'),
        optional: true,
        description:
          'Hora real de llegada (HH:MM), entre el inicio del turno y ahora. Sin ella se usa la hora actual.',
      },
    });

  @ApiProperty({ minimum: 1 })
  idTrabajador: number;

  @ApiProperty({ minimum: 1, maximum: 20, example: 1 })
  orden: number;

  @ApiPropertyOptional({ maxLength: 300 })
  motivo?: string;

  @ApiPropertyOptional({ example: '09:40', description: 'Hora real de llegada (HH:MM).' })
  horaIngreso?: string;
}
