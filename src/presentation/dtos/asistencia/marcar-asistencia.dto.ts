import { z } from 'zod';
import { defineZodDto } from '../../validation/zod-dto';

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  TIPOS_MARCA_ASISTENCIA,
  type TipoMarcaAsistencia,
} from '../../../domain/entities/asistencia.entity';
import { campoMotivo, campoOrden } from './campos-asistencia';

export class MarcarAsistenciaDto {
  static readonly schema: z.ZodType<MarcarAsistenciaDto> =
    defineZodDto<MarcarAsistenciaDto>('MarcarAsistenciaDto', {
      orden: campoOrden,
      tipo: {
        schema: z.enum(
          TIPOS_MARCA_ASISTENCIA as [
            TipoMarcaAsistencia,
            ...TipoMarcaAsistencia[],
          ],
        ),
        example: 'ingreso',
        description:
          'Marca a registrar. La hora la pone el servidor (America/Lima).',
      },
      motivo: campoMotivo,
    });

  @ApiProperty({ minimum: 1, maximum: 20, example: 1 })
  orden: number;

  @ApiProperty({ enum: TIPOS_MARCA_ASISTENCIA, example: 'ingreso' })
  tipo: TipoMarcaAsistencia;

  @ApiPropertyOptional({ maxLength: 300 })
  motivo?: string;
}
