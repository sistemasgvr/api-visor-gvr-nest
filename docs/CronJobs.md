Time
Command to Run
Actions
0,30 * * * *	curl -s "https://sistema-gvr-api-gvr.su3q9i.easypanel.host/api/acc/cron/refresh-tokens?key=GvR7k9mN2pQ4sT6wX8zB1cD3fH5jL0nRqAeYu" > /dev/null 2>&1	
View Output	
Delete
59 4 * * *	curl -s "https://sistema-gvr-api-gvr.su3q9i.easypanel.host/api/control-operativo/cron/cierre-jornadas?key=GvR7k9mN2pQ4sT6wX8zB1cD3fH5jL0nRqAeYu" > /dev/null 2>&1	
View Output	
Delete

## Pendiente de programar: cierre del día de asistencia

Cierra el día anterior: los turnos sin ingreso o sin salida quedan como incompletos.

5 5 * * *	curl -s "https://sistema-gvr-api-gvr.su3q9i.easypanel.host/api/asistencia/cron/cerrar-dia?key=<CRON_SECRET>" > /dev/null 2>&1
