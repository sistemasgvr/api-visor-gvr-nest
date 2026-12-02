export const IMAGENES_REPORTE = Symbol('IMAGENES_REPORTE');

export interface ImagenesReportePort {
  comoPng(urls: readonly string[]): Promise<Map<string, string | null>>;
}
