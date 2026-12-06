# 💙 Cuidado de Amparo

App sencilla para organizar los turnos de cuidado (mañana, tarde y noche, de lunes a domingo), la ficha médica, los medicamentos y las novedades de cada turno.

- **Turnos:** toca un turno y elige quién cuida. Se ve cuántos turnos tiene cada uno y cuáles faltan. Hay botones para copiar la semana anterior y para enviar la semana por WhatsApp.
- **Ficha:** datos, alertas (en rojo), enfermedades y teléfonos.
- **Medicinas:** agregar, editar o marcar como suspendida.
- **Novedades:** cada cuidador anota cómo le fue en el turno.

Los datos se guardan en Supabase (proyecto `cuidado-amparo`, organización `familia-amparo`) y se protegen con un **PIN familiar**. Cada celular pide el PIN una sola vez.

## Publicar en GitHub Pages

1. Crea un repositorio en GitHub, por ejemplo `cuidado-amparo`.
2. Sube estos archivos: `index.html`, `app.js`, `styles.css`, `config.js`, `supabase.sql` y `README.md`.
   No subas `datos-iniciales.sql`: tiene datos personales y ya está cargado en Supabase.
3. Ve a **Settings → Pages → Branch: main / (root) → Save**.
4. En 1 o 2 minutos queda en `https://TU-USUARIO.github.io/cuidado-amparo/`.
5. Envía el enlace y el PIN por WhatsApp a la familia. En el celular: menú del navegador → **Agregar a pantalla de inicio**.

## Cambiar el PIN

En Supabase → SQL Editor, ejecuta:

```sql
update public.app_secret set pin = 'NUEVO-PIN' where id = 1;
```

Cada celular volverá a pedir el PIN.

## Cambiar los horarios de los turnos

En `app.js`, al inicio, está la lista `FRANJAS` con las horas de cada turno (6 am – 2 pm, 2 pm – 10 pm, 10 pm – 6 am).

## Nota

El plan gratis de Supabase pausa el proyecto si pasa **1 semana sin uso**. Con el uso diario no pasa, y si pasa, se reactiva desde supabase.com.
