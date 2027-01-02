/** Espera total admitida: la petición del navegador sigue abierta mientras tanto. */
const ESPERA_MAXIMA_MS = 45_000;
const ESPERA_INICIAL_MS = 5_000;

const pausar = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Repite una operación rechazada por el límite de Autodesk (429), según
 * `Retry-After`. Un 429 garantiza que Autodesk no procesó la petición, así que
 * repetir una creación no la duplica.
 */
export async function reintentarLimite<T>(
  operacion: () => Promise<T>,
  esperar: (ms: number) => Promise<void> = pausar,
): Promise<T> {
  let acumulado = 0;
  for (let intento = 0; ; intento++) {
    try {
      return await operacion();
    } catch (error: any) {
      if (error?.response?.status !== 429) throw error;
      const segundos = Number(error.response.headers?.['retry-after']);
      const espera =
        Number.isFinite(segundos) && segundos > 0
          ? segundos * 1000
          : ESPERA_INICIAL_MS * 2 ** intento;
      if (acumulado + espera > ESPERA_MAXIMA_MS) throw error;
      acumulado += espera;
      await esperar(espera);
    }
  }
}
