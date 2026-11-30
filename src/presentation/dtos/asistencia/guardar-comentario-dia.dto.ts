import { z } from 'zod';
import { defineZodDto } from '../../validation/zod-dto';

import { ApiProperty } from '@nestjs/swagger';
import { campoFecha } from './campos-asistencia';

export class ComentarioDiaParamsDto {
  static readonly schema: z.ZodType<ComentarioDiaParamsDto> =
    defineZodDto<ComentarioDiaParamsDto>('ComentarioDiaParamsDto', {
      idTrabajador: {
        schema: z.number().int().min(1).max(2147483647),
        coerce: 'number',
      },
      fecha: campoFecha,
    });

  @ApiProperty({ minimum: 1 })
  idTrabajador: number;

  @ApiProperty({ format: 'date', example: '2026-11-28' })
  fecha: string;
}

export class GuardarComentarioDiaDto {
  static readonly schema: z.ZodType<GuardarComentarioDiaDto> =
    defineZodDto<GuardarComentarioDiaDto>('GuardarComentarioDiaDto', {
      texto: {
        schema: z.string().max(500),
        description: 'Comentario del día; vacío lo borra.',
        example: 'Presentó descanso médico',
      },
    });

  @ApiProperty({ maxLength: 500, description: 'Comentario del día; vacío lo borra.' })
  texto: string;
}
