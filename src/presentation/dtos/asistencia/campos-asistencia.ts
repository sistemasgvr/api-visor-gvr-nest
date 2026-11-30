import { z } from 'zod';
import { isoDate } from '../../validation/zod-dto';

/** Campos compartidos por los DTO de asistencia. */
export const HORA_HH_MM = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

export const campoIdTrabajador = {
  schema: z.number().int().min(1).max(2147483647),
  description:
    'Colaborador sobre el que se actúa; el guard comprueba el alcance sobre él.',
};

export const campoOrden = {
  schema: z.number().int().min(1).max(20),
  description: 'Orden del turno dentro del día (1 = primero).',
  example: 1,
};

export const campoFecha = {
  schema: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((value) => isoDate(value, true), { message: 'Fecha no válida' }),
  example: '2026-12-01',
};

export const campoHora = (example: string) => ({
  schema: z.string().regex(HORA_HH_MM),
  example,
});

export const campoMotivo = {
  schema: z.string().max(300),
  optional: true,
  example: 'Corte de energía en la obra',
};
