# Portal Ministerial (Demo)

Aplicación web de demostración para gestionar tres procesos habituales de una comunidad u organización: asistencia, solicitudes de permiso y avisos. Incluye una vista administrativa básica.

Esta es una **implementación genérica e independiente**, preparada como base de referencia para Google Apps Script. No es una copia del sistema institucional de producción ni contiene datos, logotipos, credenciales o identificadores de una organización real.

## Funcionalidades

- Registro de asistencia por código de miembro y actividad.
- Solicitud de permiso con fecha, motivo y reemplazo opcional.
- Envío de avisos por llegada tarde, ausencia u otra situación.
- Consulta administrativa de los registros recientes.
- Hoja de cálculo de Google como almacenamiento.
- Interfaz adaptable a móviles y computadoras.

## Tecnologías

- HTML, CSS y JavaScript.
- Google Apps Script.
- Google Sheets.
- `google.script.run` para la comunicación entre interfaz y backend.

## Estructura

```text
portal-ministerial/
├── Code.gs
├── Index.html
├── appsscript.json
├── README.md
├── .gitignore
└── docs/
    └── Manual-Basico.pdf
```

## Preparar una instancia propia

La aplicación es web: los usuarios acceden desde un navegador. Para ejecutar una instancia propia, el administrador debe configurar y desplegar el proyecto en Google Apps Script.

1. Cree un proyecto en [Google Apps Script](https://script.google.com/).
2. Copie `Code.gs` y cree un archivo HTML llamado `Index` con el contenido de `Index.html`.
3. Si utiliza el manifiesto, habilite la visualización del archivo `appsscript.json` en la configuración del proyecto y copie su contenido.
4. Ejecute manualmente `inicializarPortal()` y autorice los permisos solicitados. La función crea una hoja de cálculo propia y pestañas con datos ficticios.
5. En **Configuración del proyecto → Propiedades del script**, agregue `ADMIN_PIN` con un PIN privado elegido por el administrador.
6. Despliegue como aplicación web desde **Implementar → Nueva implementación → Aplicación web**. Revise cuidadosamente quién puede acceder según el uso previsto y las políticas de su organización.
7. Abra la URL de la aplicación desplegada.

## Datos de demostración

La hoja `Miembros` se inicializa con estos códigos ficticios:

- `DEMO001`
- `DEMO002`
- `DEMO003`

No introduzca información personal real en una instancia pública o de prueba.

## Configuración y seguridad

- `inicializarPortal()` crea una hoja de cálculo y guarda su ID en las propiedades del script.
- El PIN administrativo se configura en `ADMIN_PIN`, dentro de las propiedades del script; nunca se guarda en el HTML ni en el repositorio.
- La demo incorpora validación de entradas, listas permitidas, validación de fechas, neutralización de fórmulas en celdas, bloqueo breve de envíos repetidos y sesiones administrativas temporales.
- El panel administrativo utiliza un token temporal; el PIN se elimina del campo del navegador tras el intento de autenticación.
- Se limita temporalmente el número global de intentos fallidos de acceso administrativo.
- Los códigos de demostración son públicos y solo sirven para probar el flujo.
- La aplicación no implementa autenticación individual de miembros, roles, CAPTCHA, auditoría robusta ni protección completa frente a abuso o denegación de servicio.
- Antes de utilizar una instancia con información real, se requiere una revisión de seguridad y privacidad independiente. Esta demo no está lista para producción.
- La clasificación de puntualidad es ilustrativa; no sustituye reglas horarias configurables de una organización.

## Medidas de protección y limitaciones

Esta versión incorpora validación de entradas en el servidor, listas permitidas para actividad y motivo, validación estricta de fechas, neutralización de entradas que podrían interpretarse como fórmulas en Google Sheets, bloqueo breve de envíos repetidos y una sesión administrativa temporal con token aleatorio y expiración.

El límite de intentos fallidos es global a la implementación porque Apps Script no expone de forma fiable la IP del visitante en este flujo. `CacheService` tampoco es un almacén persistente y puede desalojar entradas antes de su expiración. Por tanto, estas medidas reducen riesgos comunes, pero no constituyen una defensa completa contra ataques distribuidos ni sustituyen controles de producción.
## Alcance

Este repositorio muestra una arquitectura y un flujo funcional básico. No pretende ser una solución lista para administrar datos sensibles ni sustituye una implementación institucional configurada y auditada.

## Licencia

No se asigna una licencia en esta versión. El titular o responsable del proyecto debe elegir y autorizar expresamente una licencia antes de distribuir el código bajo términos de código abierto.
