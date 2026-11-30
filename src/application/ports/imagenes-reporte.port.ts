/** Contrato de aplicación; la lectura de MinIO y la conversión pertenecen a infraestructura. */
export const IMAGENES_REPORTE = Symbol('IMAGENES_REPORTE');

export interface ImagenesReportePort {
  comoPng(urls: readonly string[]): Promise<Map<string, string | null>>;
}
