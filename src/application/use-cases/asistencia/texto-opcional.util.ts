/** Motivo u observación opcional: recortado y sin cadenas vacías. */
export function textoOpcional(texto?: string | null): string | null {
  return texto?.trim() || null;
}
