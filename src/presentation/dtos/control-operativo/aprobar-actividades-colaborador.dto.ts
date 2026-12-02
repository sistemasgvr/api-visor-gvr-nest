import { z } from 'zod';
import { defineZodDto } from '../../validation/zod-dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Cuerpo de POST /control-operativo/validacion/masivo/aprobar (vista «Masivo (Gerencia)»). */
export class AprobarActividadesColaboradorDto {
  static readonly schema: z.ZodType<AprobarActividadesColaboradorDto> =
    defineZodDto<AprobarActividadesColaboradorDto>(
      'AprobarActividadesColaboradorDto',
      {
        idTrabajador: {
          schema: z.number().int().min(1).max(2147483647),
          description: 'Colaborador cuyas actividades se aprueban',
        },
        idProyecto: {
          schema: z.number().int().min(1).max(2147483647),
          optional: true,
          description: 'Si se indica, solo las actividades de ese proyecto',
        },
        totalEsperado: {
          schema: z.number().int().min(1).max(2147483647),
          description:
            'Actividades por aprobar que vio y confirmó el usuario; si cambió, no se aprueba nada',
        },
      },
    );

  @ApiProperty({
    minimum: 1,
    description: 'Colaborador cuyas actividades se aprueban',
  })
  idTrabajador: number;

  @ApiPropertyOptional({
    minimum: 1,
    description: 'Si se indica, solo las actividades de ese proyecto',
  })
  idProyecto?: number;

  @ApiProperty({
    minimum: 1,
    description:
      'Actividades por aprobar que vio y confirmó el usuario; si cambió, no se aprueba nada',
  })
  totalEsperado: number;
}
