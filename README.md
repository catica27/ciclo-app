# Ciclo — seguimiento menstrual (PWA)

Aplicación web progresiva para el seguimiento y trazabilidad del ciclo menstrual. Todos los
datos se guardan **solo en el dispositivo** (IndexedDB), no hay servidor ni backend.

## Stack

- HTML5, CSS3 y JavaScript vanilla con módulos ES nativos (sin framework ni bundler).
- Almacenamiento local con IndexedDB.
- Service Worker con estrategia **cache-first** para funcionar 100% offline.
- `manifest.json` para instalación como app (`display: standalone`).

No usa Vite/React ni paso de build: al ser módulos ES nativos, el sitio funciona abriendo
directamente `index.html` desde un servidor estático, sin `npm install`. Si más adelante se
quiere introducir un bundler (por ejemplo para minificar de cara a monetización), la estructura
modular actual no requiere reescritura.

## Cómo correr el proyecto localmente

El Service Worker y algunos `fetch()` (a los JSON de `/data`) requieren que el sitio se sirva
por **http(s)**, no abriendo el archivo con `file://`. Cualquier servidor estático simple sirve:

```bash
npx serve .
```

o, si tienes Python instalado:

```bash
python -m http.server 8080
```

Luego abre `http://localhost:8080` (ajusta el puerto según el comando que uses).

## Cómo probarlo como PWA

1. Abre la app en Chrome/Edge (desktop o Android) sobre `http://localhost:...` o desplegada en
   HTTPS (los Service Workers solo funcionan en `localhost` o HTTPS).
2. **Instalar**: en desktop, icono de instalación en la barra de direcciones (o menú ⋮ →
   "Instalar Ciclo"). En Android, banner "Agregar a pantalla de inicio" o menú del navegador.
3. **Modo offline**: con la app abierta al menos una vez (para que el Service Worker precachee
   los archivos), abre las DevTools → pestaña *Application* → *Service Workers* → marca
   *Offline*, o simplemente desconecta el wifi/datos. Recarga la app: debe seguir funcionando
   con lo ya cargado (calendario, remedios, educación, tus registros).
4. Para forzar una actualización del Service Worker tras cambiar archivos, sube el número en
   `CACHE_VERSION` dentro de `service-worker.js`.

## Estructura

```
ciclo-app/
├── index.html
├── manifest.json
├── service-worker.js
├── css/            estilos (base, layout, componentes, calendario, temas)
├── js/
│   ├── app.js               entrada + router por hash
│   ├── core/                cálculo de ciclo, etapas de vida, feature flags, fechas, síntomas
│   ├── storage/              wrapper de IndexedDB + repositorios
│   ├── ui/                   vistas (calendario, timeline, remedios, educación, ajustes, onboarding)
│   ├── recommender/          motor de reglas de remedios naturales
│   └── notifications/        recordatorios locales vía Notification API
├── data/
│   ├── remedies.json         plantas/aceites por fase y por etapa de vida
│   ├── education.json        artículos educativos
│   └── lifeStages.json       textos explicativos por etapa de vida
└── icons/                    íconos del manifest
```

## Privacidad

Todos los registros de ciclo, síntomas y notas se guardan en IndexedDB, en el propio
dispositivo de la usuaria. Nada se envía a un servidor. Ver la sección "Privacidad" dentro de
Ajustes en la propia app.

## Preparación para monetización

- `js/core/featureFlags.js` centraliza la distinción free/premium (`isPremium` en el perfil,
  catálogo `PREMIUM_FEATURES`). No hay pasarela de pago integrada: el toggle premium en
  Ajustes es solo una demo visual.
- Los `TODO(monetización)` en el código marcan dónde conectar verificación real de suscripción,
  exportación a PDF, sincronización cifrada multi-dispositivo, etc.

## Aviso

Esta app es informativa/educativa. No diagnostica ni reemplaza atención médica profesional.
