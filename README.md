# API GVR

Backend NestJS con dominio y aplicación independientes del framework.

- `src/domain`: entidades, políticas y contratos de repositorios.
- `src/application`: casos de uso, entradas, puertos y errores de aplicación.
- `src/presentation`: controladores, DTO HTTP, gateways, validación y filtros.
- `src/infrastructure`: implementaciones de base de datos e integraciones.
- `src/composition`: módulos Nest y ensamblaje de dependencias.
- `src/config` y `src/bootstrap`: configuración y arranque.

La organización y las reglas de dependencias están documentadas en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).

La configuración de calendarios, sus endpoints y ejemplos están en [docs/CALENDARIOS.md](docs/CALENDARIOS.md).

## Desarrollo

```powershell
npm ci
npm run start:dev
```

La configuración se obtiene de `.env`; consultar `.env.example` para los nombres de variables.

## Copiar producción a la base local (Docker)

Reemplaza los datos de `gvr_produccion` en el contenedor existente `gvr-postgres-local` (`127.0.0.1:5434`). No crea contenedores y en producción solo lee. Ejecutar en PowerShell, en la misma ventana y en orden, con el backend local detenido.

1. Indicar la conexión de producción (`postgresql://usuario:clave@host:puerto/base`). Queda solo en esta ventana; no guardarla en el repositorio.

```powershell
$env:PROD_URL = Read-Host "URL de producción"
```

2. Descargar el volcado en modo solo lectura (tarda unos minutos).

```powershell
docker exec -e PROD_URL -e PGOPTIONS="-c default_transaction_read_only=on" gvr-postgres-local sh -c 'pg_dump -Fc --no-owner --no-privileges -n public -f /tmp/gvr_prod.dump $PROD_URL'
```

3. Prepararlo para restaurar. Se omite `pg_attver`, una etiqueta interna de las columnas de producción que PostgreSQL estándar no reconoce; no contiene datos.

```powershell
docker exec gvr-postgres-local sh -c "echo 'DROP SCHEMA public;' > /tmp/gvr_prod.sql; pg_restore --no-owner --no-privileges -f - /tmp/gvr_prod.dump | sed '/ SET (pg_attver=[0-9]*);`$/d' >> /tmp/gvr_prod.sql"
```

4. Restaurar en una base provisional. La copia actual sigue intacta.

```powershell
docker exec gvr-postgres-local psql -U postgres -c "DROP DATABASE IF EXISTS gvr_produccion_nueva" -c "CREATE DATABASE gvr_produccion_nueva TEMPLATE template0"
```

```powershell
docker exec gvr-postgres-local psql -U postgres -d gvr_produccion_nueva -q -v ON_ERROR_STOP=1 --single-transaction -o /dev/null -f /tmp/gvr_prod.sql
```

5. Comprobar la copia nueva: debe mostrar la última jornada de producción. Si el paso 4 dio error o esto falla, no continuar.

```powershell
docker exec gvr-postgres-local psql -U postgres -d gvr_produccion_nueva -c "SELECT count(*) AS jornadas, max(fechajornada) AS ultima FROM conjornada"
```

6. Sustituir la copia anterior. **Borra de forma definitiva los datos locales**; si la base está en uso, cerrar antes el backend y los clientes SQL.

```powershell
docker exec gvr-postgres-local psql -U postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS gvr_produccion" -c "ALTER DATABASE gvr_produccion_nueva RENAME TO gvr_produccion"
```

7. Limpiar los temporales, que contienen datos reales.

```powershell
docker exec gvr-postgres-local rm -f /tmp/gvr_prod.dump /tmp/gvr_prod.sql; Remove-Item Env:PROD_URL
```

Las funciones SQL que aún no estén en producción se pierden al reemplazar; volver a aplicarlas desde `api-visor-gvr-sql/schema/02-functions`:

```powershell
docker cp ..\api-visor-gvr-sql\schema\02-functions\control\NOMBRE.sql gvr-postgres-local:/tmp/funcion.sql
```

```powershell
docker exec gvr-postgres-local psql -U postgres -d gvr_produccion -v ON_ERROR_STOP=1 -f /tmp/funcion.sql
```

Para que el backend use la copia, cambiar en `.env` y reiniciarlo. Desactivar el correo evita avisos a personas reales, porque la copia conserva sus direcciones:

```dotenv
DATABASE_URL=postgresql://postgres:CLAVE_LOCAL@127.0.0.1:5434/gvr_produccion
DB_SSL=false
MAIL_ENABLED=false
```

## Verificaciones

```powershell
npm run check:architecture
npm run check:contracts
npm run check:authorization-coverage
npm run check:openapi
npm run typecheck
npm test -- --runInBand
npm run test:e2e -- --runInBand
npm run lint:ci
npm run build
```

Las pruebas de integración locales simulan la base de datos y no ejecutan operaciones contra Supabase o Autodesk.

## Producción

El contenedor arranca con `NODE_ENV=production`. Proporcionar las variables y credenciales desde el entorno del servidor; `.env`, temporales, volcados y datos QA se excluyen del contexto Docker. El control de cobertura de autorización se mantiene activo en producción.

Aplicar SQL y publicar backend y frontend durante la misma ventana, siguiendo [MIGRACION.md](../api-visor-gvr-sql/docs/permisos/MIGRACION.md).

Los respaldos de producción se conservan en `backups/produccion/`, excluidos de Git y Docker; no son temporales de desarrollo. Cada carpeta contiene el archivo `.dump`, su contenido y un manifiesto con checksum, verificación y pasos ejecutados. La conexión de producción permanece como referencia comentada en el `.env` privado; la conexión activa local no se cambia al respaldar.


## Validación y documentación de la API

Todos los módulos HTTP y la configuración usan Zod. Los contratos de entrada también generan los modelos de OpenAPI; la documentación incluye respuestas, ejemplos, parámetros, archivos y errores.

- Interfaz Scalar: `/api/docs`.
- Documento OpenAPI: `/api/openapi.json`.
- Regenerar después de cambiar contratos: `npm run docs:generate`.
- Verificar sincronización de los contratos en CI: `npm run check:openapi`.

Detalles de la migración, reglas de compatibilidad y mantenimiento: [VALIDACION-ZOD-OPENAPI.md](docs/VALIDACION-ZOD-OPENAPI.md).

## Logs

Pino recibe los mensajes de Nest y los registros HTTP, con `requestId`, estado y duración. Usa formato legible en desarrollo y JSON en producción. `LOG_LEVEL` controla el nivel mínimo y `LOG_PRETTY` permite cambiar el formato; ambas variables son opcionales y se validan con Zod.

Configuración, protección de datos y pruebas: [LOGGING-PINO.md](docs/LOGGING-PINO.md).
