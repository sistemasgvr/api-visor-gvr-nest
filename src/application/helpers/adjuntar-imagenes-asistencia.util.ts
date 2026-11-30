import type { AsistenciaPeriodo } from '../../domain/entities/asistencia.entity';
import type { ImagenesReportePort } from '../ports/imagenes-reporte.port';

export async function adjuntarImagenesAsistencia<T extends AsistenciaPeriodo>(
  periodos: T[],
  imagenes: ImagenesReportePort,
): Promise<T[]> {
  const urls = [
    ...new Set(
      periodos
        .flatMap((p) => [p.trabajador.empresa?.urllogo, p.trabajador.urlfirma])
        .filter((u): u is string => !!u?.trim()),
    ),
  ];
  const png = urls.length ? await imagenes.comoPng(urls) : new Map();
  for (const p of periodos) {
    const logo = p.trabajador.empresa?.urllogo;
    const firma = p.trabajador.urlfirma;
    p.imagenes = {
      logo: (logo && png.get(logo)) || null,
      firma: (firma && png.get(firma)) || null,
    };
  }
  return periodos;
}
