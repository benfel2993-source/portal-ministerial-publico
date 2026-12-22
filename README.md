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
- El PIN administrativo debe guardarse en `ADMIN_PIN`, nunca en el HTML ni en el repositorio.
- La demostración no implementa autenticación individual robusta, control de roles, protección contra abuso ni controles de producción.
- Los códigos de demostración son públicos y solo sirven para probar el flujo.
- Antes de utilizar una instancia con información real, se requiere una revisión de seguridad, privacidad, permisos de acceso, validación, límites de uso y cumplimiento de las políticas aplicables.
- La clasificación de puntualidad es ilustrativa; no sustituye reglas horarias configurables de una organización.

## Alcance

Este repositorio muestra una arquitectura y un flujo funcional básico. No pretende ser una solución lista para administrar datos sensibles ni sustituye una implementación institucional configurada y auditada.

## Licencia

No se asigna una licencia en esta versión. El titular o responsable del proyecto debe elegir y autorizar expresamente una licencia antes de distribuir el código bajo términos de código abierto.
