import { z } from 'zod';
import { defineZodDto } from '../../validation/zod-dto';

import { ApiProperty } from '@nestjs/swagger';
import type { TurnoDiaEntrada } from '../../../domain/entities/asistencia.entity';
import { campoHora } from './campos-asistencia';

export class TurnoDiaDto implements TurnoDiaEntrada {
  static readonly schema: z.ZodType<TurnoDiaDto> = defineZodDto<TurnoDiaDto>(
    'TurnoDiaDto',
    {
      nombre: {
        schema: z.string().trim().min(1).max(80),
        example: 'Mañana',
      },
      horaentrada: campoHora('08:00'),
      horasalida: campoHora('12:00'),
      minutosrefrigerio: {
        schema: z.number().int().min(0).max(1439),
        example: 0,
      },
      minutostolerancia: {
        schema: z.number().int().min(0).max(240),
        description: '0 aplica la tolerancia por defecto (5 minutos).',
        example: 5,
      },
    },
  );

  @ApiProperty({ maxLength: 80, example: 'Mañana' })
  nombre: string;

  @ApiProperty({ example: '08:00' })
  horaentrada: string;

  @ApiProperty({ example: '12:00' })
  horasalida: string;

  @ApiProperty({ minimum: 0, maximum: 1439, example: 0 })
  minutosrefrigerio: number;

  @ApiProperty({ minimum: 0, maximum: 240, example: 5 })
  minutostolerancia: number;
}

/** Turnos completos del día; el orden es la posición. La suma y los solapamientos se validan en SQL. */
export class GuardarTurnosDiaDto {
  static readonly schema: z.ZodType<GuardarTurnosDiaDto> =
    defineZodDto<GuardarTurnosDiaDto>('GuardarTurnosDiaDto', {
      turnos: {
        schema: z.array(z.lazy(() => TurnoDiaDto.schema)).max(20),
      },
    });

  @ApiProperty({ type: [TurnoDiaDto], maxItems: 20 })
  turnos: TurnoDiaDto[];
}
