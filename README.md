# Salas

Aplicación web multiempresa para reservar salas de reuniones. Varias empresas comparten la misma base de datos, pero cada una ve solo sus salas, sus personas y sus reservas. El aislamiento lo garantiza la base de datos con Row Level Security, no solo la interfaz.

**Demo:** https://multi-company-room.vercel.app
Desarrollado por Carolina Díaz.

## Usuarios de prueba

| Empresa   | Rol           | Correo                       |
| --------- | ------------- | ---------------------------- |
| Empresa A | Administrador | `admin@empresa-a.test`       |
| Empresa A | Colaborador   | `colaborador@empresa-a.test` |
| Empresa B | Administrador | `admin@empresa-b.test`       |
| Empresa B | Colaborador   | `colaborador@empresa-b.test` |

La contraseña de la demo está disponible a pedido.

- **El administrador** ve todas las reservas de su empresa y gestiona salas, usuarios y el reporte.
- **El colaborador** ve y gestiona solo sus propias reservas.

## Capturas

**Ingreso**

![Pantalla de ingreso](docs/capturas/login.png)

**Reservas** (administrador): alta, grilla paginada y acciones por reserva.

![Pantalla de reservas](docs/capturas/reservas.png)

**Modificar una reserva**

![Modal para modificar una reserva](docs/capturas/modificar-reserva.png)

**Cancelar una reserva**: queda en el historial con su estado y fecha.

![Modal para cancelar una reserva](docs/capturas/cancelar-reserva.png)

**Salas**

![Pantalla de salas](docs/capturas/salas.png)

**Usuarios**: carga masiva por CSV.

![Pantalla de usuarios](docs/capturas/usuarios.png)

**Reporte de ocupación** por área y mes, con exportación a CSV.

![Pantalla del reporte](docs/capturas/reporte.png)

**Mobile**: reservas, salas, usuarios y reporte.

![Pantallas en mobile](docs/capturas/mobile.png)

## Funcionalidades y cómo se resuelven

| Funcionalidad                       | Cómo se resuelve                                                                                                                                                                                    |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Multiempresa                        | Tabla `companies`. Todas las tablas llevan `company_id`, que completa la base con la sesión (el navegador nunca lo envía).                                                                          |
| Aislamiento entre empresas          | Row Level Security en todas las tablas. Las FK compuestas `(id, company_id)` impiden reservar una sala o asignar una persona de otra empresa.                                                       |
| Roles (administrador y colaborador) | Políticas RLS por rol. Permisos por columna (`GRANT`): por ejemplo, nadie puede cambiarse el rol. Las pantallas de administrador además lo verifican en el servidor.                                |
| Reservas con historial              | Cancelar no borra: cambia el estado y la base guarda la fecha, que la grilla muestra debajo de «Cancelada». Un trigger impide modificar una reserva cancelada. Nadie puede borrar reservas.         |
| Sin conflictos de horario           | Restricción `EXCLUDE` con un índice GiST sobre sala y horario de las reservas activas. Rechaza solapamientos incluso con dos pedidos simultáneos; los horarios contiguos (10–11 y 11–12) no chocan. |
| Carga masiva atómica por CSV        | La función `import_members` valida todas las filas y las inserta en una sola transacción: si una fila tiene errores, no se guarda ninguna y se informan todos los errores con su número de fila.    |
| Reporte de ocupación anónimo        | La función `occupancy_report` agrupa las áreas con menos de 5 personas en «Otras áreas», así no se puede identificar a nadie.                                                                       |
| Exportación del reporte             | `/reporte/csv` descarga el mismo reporte en CSV.                                                                                                                                                    |

El código de la base está en `supabase/migrations/`.

## Decisiones

- **Horarios:** cada 15 minutos, durante el día completo (00:00 a 23:45). Una reserva dura entre 15 minutos y 12 horas, y la base también lo controla.
- **Zona horaria por empresa:** la base guarda UTC; los formularios y las grillas usan la hora local de la empresa, sin importar dónde esté el navegador o el servidor.
- **«Finalizada»** no se guarda: es una reserva activa cuyo horario ya terminó, y se calcula al mostrar. Las finalizadas y las canceladas no tienen acciones.
- **Historial de reservas:** se evaluó una pantalla aparte de historial, pero se optó por una sola grilla con todas las reservas (activas, finalizadas y canceladas), de la más nueva a la más vieja y con paginación. Así el historial queda a la vista sin sumar otra pantalla.
- **Modificar** permite extender una reserva en curso (si la reunión se alarga); crear solo admite horarios futuros.
- **Salas:** el administrador las crea. No se editan ni se borran, porque las reservas pasadas las referencian.
- **Carga CSV:** acepta `,` o `;` como separador (Excel en español guarda con `;`) y encabezados con o sin tilde. Hay archivos de ejemplo en `samples/`.
- **CSV exportado:** separado por comas, con el mes como `2026-12` y las horas con punto decimal. Para abrirlo en Excel configurado en español: _Datos → Desde texto/CSV_.

## Próximos pasos

- **Ocultar «Otras áreas» cuando agrupa una sola área.** Si solo un área queda por debajo del umbral, «Otras áreas» es en realidad esa área, y sus datos se pueden atribuir a pocas personas. Lo mismo si el grupo completo suma menos de 5 personas: en esos casos habría que suprimir la fila.
- **Mostrar cuántas áreas agrupa «Otras áreas»**, una vez resuelto el punto anterior (con al menos dos áreas, el número ya no identifica a nadie).
- **Horario laboral por empresa:** hoy se puede reservar durante el día completo; cada empresa podría definir su jornada y acortar la lista de horarios.
- **Acceso para las personas cargadas por CSV**, con una invitación por correo. Hoy quedan registradas en su empresa y cuentan en el reporte, pero no tienen cuenta.
- **Ver los horarios ocupados antes de reservar.** Hoy, si se elige un horario ocupado, se avisa al guardar.
- **Orden y búsqueda en las grillas:** elegir el orden por columna y buscar o filtrar, por ejemplo las reservas de una persona.

## Cómo levantarlo

Requisitos: Node 24 y un proyecto de Supabase.

1. Instalar dependencias:
   ```bash
   npm install
   ```
2. Copiar `.env.example` a `.env.local` y completar las claves del proyecto de Supabase (_Project Settings → API Keys_) y una contraseña para los usuarios de prueba.
3. Crear las tablas, políticas y funciones:
   ```bash
   npx supabase login
   npx supabase link --project-ref <id-del-proyecto>
   npx supabase db push
   ```
4. Cargar los datos de prueba (2 empresas, personas, salas, reservas y los 4 usuarios). Antes de cargarlos, borra los usuarios existentes de los dominios `empresa-a.test` y `empresa-b.test`:
   ```bash
   npm run seed
   ```
5. Iniciar la app en http://localhost:3000:
   ```bash
   npm run dev
   ```

## Pruebas

```bash
npm run test:unit   # 27 pruebas unitarias de la lógica de la app (Vitest), sin base de datos
npm test            # 17 pruebas de integración de seguridad contra Supabase (requiere el seed)
```

Las pruebas unitarias cubren la conversión de zonas horarias, las validaciones de una reserva, la lectura del CSV de usuarios, el CSV del reporte y la paginación.

Las pruebas de integración contra Supabase inician sesión con los usuarios de prueba y verifican el aislamiento entre empresas, los roles, el historial de reservas, que no haya solapamientos (también con pedidos simultáneos), la carga atómica y el umbral del reporte.

## Tecnologías

Next.js 16 (App Router, Server Actions), React 19, TypeScript, Supabase (Postgres con RLS y Auth), Tailwind CSS 4, Zod, Papa Parse, React DayPicker, Sonner y Vitest.

## Estructura

```
src/app/                 Rutas: login, reservas, salas, usuarios, reporte (+ /reporte/csv)
src/features/<módulo>/   Consultas, Server Actions, validaciones y componentes de cada módulo
src/components/ui/       Componentes reutilizables (tabla, formularios, modal, calendario)
src/lib/                 Sesión, fechas, errores, paginación y cliente de Supabase
supabase/migrations/     Tablas, RLS, triggers y funciones
scripts/seed.mts         Datos de prueba
tests/                   Pruebas de seguridad contra Supabase
samples/                 CSV de ejemplo para la carga de usuarios
```
