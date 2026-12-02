export function textoOpcional(texto?: string | null): string | null {
  return texto?.trim() || null;
}
