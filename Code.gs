/**
 * Portal Ministerial - demo pública v1.1
 * Google Apps Script + Google Sheets.
 *
 * DEMO: no utilizar con datos personales reales ni como sistema de producción.
 * Configurar ADMIN_PIN en Propiedades del script antes de desplegar.
 */
const APP = {
  PROP_SPREADSHEET_ID: 'PORTAL_SPREADSHEET_ID',
  PROP_ADMIN_PIN: 'ADMIN_PIN',
  SESSION_PREFIX: 'PORTAL_ADMIN_SESSION_',
  SESSION_TTL_SECONDS: 1200,
  ADMIN_MAX_ATTEMPTS: 8,
  ADMIN_WINDOW_SECONDS: 900,
  SHEETS: {
    MEMBERS: 'Miembros',
    ATTENDANCE: 'Asistencia',
    PERMISSIONS: 'Permisos',
    NOTICES: 'Avisos'
  },
  ACTIVITIES: ['Reunión general', 'Ensayo', 'Turno / privilegio', 'Actividad especial'],
  NOTICE_REASONS: ['Llegaré tarde', 'No podré llegar', 'Otra situación']
};

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Portal Ministerial - Demo')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Ejecutar manualmente una vez desde Apps Script. */
function inicializarPortal() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty(APP.PROP_SPREADSHEET_ID);
  let ss;
  if (id) {
    try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; }
  }
  if (!ss) {
    ss = SpreadsheetApp.create('Base de datos - Portal Ministerial Demo');
    props.setProperty(APP.PROP_SPREADSHEET_ID, ss.getId());
  }
  crearHoja_(ss, APP.SHEETS.MEMBERS,
    ['Codigo', 'Nombre', 'Departamento', 'Activo'],
    [
      ['DEMO001', 'Ana Martínez', 'Alabanza', 'SI'],
      ['DEMO002', 'Carlos López', 'Jóvenes', 'SI'],
      ['DEMO003', 'María García', 'Multimedia', 'SI']
    ]);
  crearHoja_(ss, APP.SHEETS.ATTENDANCE,
    ['Fecha', 'Hora', 'Codigo', 'Nombre', 'Actividad', 'Estado']);
  crearHoja_(ss, APP.SHEETS.PERMISSIONS,
    ['FechaRegistro', 'Codigo', 'Nombre', 'FechaAusencia', 'Actividad', 'Motivo', 'Reemplazo', 'Estado']);
  crearHoja_(ss, APP.SHEETS.NOTICES,
    ['FechaRegistro', 'Codigo', 'Nombre', 'Motivo', 'Descripcion']);
  return { ok: true, spreadsheetUrl: ss.getUrl(), message: 'Base de datos de demostración preparada.' };
}

function crearHoja_(ss, nombre, headers, sampleRows) {
  let sh = ss.getSheetByName(nombre);
  if (!sh) sh = ss.insertSheet(nombre);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold').setBackground('#102a56').setFontColor('#ffffff');
    if (sampleRows && sampleRows.length) sh.getRange(2, 1, sampleRows.length, headers.length).setValues(sampleRows);
    sh.autoResizeColumns(1, headers.length);
  }
}

function obtenerBase_() {
  const id = PropertiesService.getScriptProperties().getProperty(APP.PROP_SPREADSHEET_ID);
  if (!id) throw new Error('Primero ejecute inicializarPortal() desde el editor de Apps Script.');
  return SpreadsheetApp.openById(id);
}

function buscarMiembro_(codigo) {
  const sh = obtenerBase_().getSheetByName(APP.SHEETS.MEMBERS);
  if (!sh) throw new Error('No existe la hoja de miembros. Ejecute inicializarPortal().');
  const rows = sh.getDataRange().getDisplayValues();
  const key = String(codigo || '').trim().toUpperCase();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim().toUpperCase() === key && String(rows[i][3]).toUpperCase() === 'SI') {
      return { codigo: rows[i][0], nombre: rows[i][1], departamento: rows[i][2] };
    }
  }
  return null;
}

function registrarAsistencia(datos) {
  datos = datos || {};
  const codigo = validarTexto_(datos.codigo, 'Código', 30);
  const actividad = validarOpcion_(datos.actividad, APP.ACTIVITIES, 'Actividad');
  const miembro = validarMiembro_(codigo);
  const now = new Date();
  const sh = obtenerBase_().getSheetByName(APP.SHEETS.ATTENDANCE);
  const key = 'attendance_' + hash_(miembro.codigo + '|' + actividad);
  return ejecutarRegistroProtegido_(key, 8, () => {
    const last = sh.getLastRow();
    if (last > 1) {
      const recent = sh.getRange(Math.max(2, last - 20), 1, Math.min(20, last - 1), 6).getValues();
      const duplicate = recent.some(r => String(r[2]) === miembro.codigo && String(r[4]) === actividad &&
        (now.getTime() - new Date(r[0]).getTime()) < 60000);
      if (duplicate) throw new Error('Ya existe un registro reciente de esta asistencia.');
    }
    sh.appendRow([now, Utilities.formatDate(now, Session.getScriptTimeZone(), 'HH:mm:ss'),
      safeSheetText_(miembro.codigo), safeSheetText_(miembro.nombre), safeSheetText_(actividad), 'Registrado']);
    return { ok: true, message: 'Asistencia registrada.', member: miembro, status: 'Registrado' };
  });
}

function registrarPermiso(datos) {
  datos = datos || {};
  const miembro = validarMiembro_(datos.codigo);
  const fecha = validarFechaISO_(datos.fecha);
  const actividad = validarOpcion_(datos.actividad, APP.ACTIVITIES, 'Actividad');
  const motivo = validarTexto_(datos.motivo, 'Motivo', 300);
  const reemplazo = validarTextoOpcional_(datos.reemplazo, 'Reemplazo', 100);
  const sh = obtenerBase_().getSheetByName(APP.SHEETS.PERMISSIONS);
  const key = 'permission_' + hash_(miembro.codigo + '|' + fecha + '|' + actividad);
  return ejecutarRegistroProtegido_(key, 10, () => {
    const last = sh.getLastRow();
    if (last > 1) {
      const rows = sh.getRange(Math.max(2, last - 30), 1, Math.min(30, last - 1), 8).getDisplayValues();
      if (rows.some(r => r[1] === miembro.codigo && r[3] === fecha && r[4] === actividad))
        throw new Error('Ya existe una solicitud para esa fecha y actividad.');
    }
    sh.appendRow([new Date(), safeSheetText_(miembro.codigo), safeSheetText_(miembro.nombre),
      fecha, safeSheetText_(actividad), safeSheetText_(motivo), safeSheetText_(reemplazo), 'Pendiente']);
    return { ok: true, message: 'Solicitud de permiso registrada.', member: miembro };
  });
}

function registrarAviso(datos) {
  datos = datos || {};
  const miembro = validarMiembro_(datos.codigo);
  const motivo = validarOpcion_(datos.motivo, APP.NOTICE_REASONS, 'Motivo');
  const descripcion = validarTexto_(datos.descripcion, 'Descripción', 300);
  const sh = obtenerBase_().getSheetByName(APP.SHEETS.NOTICES);
  const key = 'notice_' + hash_(miembro.codigo + '|' + motivo + '|' + descripcion);
  return ejecutarRegistroProtegido_(key, 10, () => {
    sh.appendRow([new Date(), safeSheetText_(miembro.codigo), safeSheetText_(miembro.nombre),
      safeSheetText_(motivo), safeSheetText_(descripcion)]);
    return { ok: true, message: 'Aviso registrado.', member: miembro };
  });
}

function ejecutarRegistroProtegido_(cacheKey, seconds, action) {
  const cache = CacheService.getScriptCache();
  if (cache.get(cacheKey)) throw new Error('Solicitud repetida. Espera unos segundos antes de intentarlo de nuevo.');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (cache.get(cacheKey)) throw new Error('Solicitud repetida. Espera unos segundos antes de intentarlo de nuevo.');
    const result = action();
    cache.put(cacheKey, '1', seconds);
    return result;
  } finally {
    lock.releaseLock();
  }
}

function validarMiembro_(codigo) {
  const member = buscarMiembro_(codigo);
  if (!member) throw new Error('Código no encontrado o miembro inactivo.');
  return member;
}

function validarTexto_(value, label, max) {
  const s = String(value == null ? '' : value).trim();
  if (!s || s.length > max) throw new Error(label + ' es obligatorio (máximo ' + max + ' caracteres).');
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(s)) throw new Error(label + ' contiene caracteres no permitidos.');
  return s;
}
function validarTextoOpcional_(value, label, max) {
  const s = String(value == null ? '' : value).trim();
  if (s.length > max) throw new Error(label + ' supera el máximo de ' + max + ' caracteres.');
  return s;
}
function validarOpcion_(value, allowed, label) {
  const s = validarTexto_(value, label, 100);
  if (!allowed.includes(s)) throw new Error(label + ' no válida.');
  return s;
}
function validarFechaISO_(value) {
  const s = validarTexto_(value, 'Fecha de ausencia', 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error('La fecha no tiene un formato válido.');
  const d = new Date(s + 'T00:00:00Z');
  if (isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s) throw new Error('La fecha indicada no existe.');
  return s;
}
function safeSheetText_(value) {
  const s = String(value == null ? '' : value);
  return /^[\s\u0000-\u001f]*[=+\-@]/.test(s) ? "'" + s : s;
}
function hash_(value) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(value), Utilities.Charset.UTF_8);
  return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, '');
}
function clasificarPuntualidad_() { return 'Registrado'; }

/** Autenticación administrativa: sesión temporal, PIN no se reutiliza para leer datos. */
function iniciarSesionAdmin(pin) {
  const configured = PropertiesService.getScriptProperties().getProperty(APP.PROP_ADMIN_PIN);
  if (!configured) return { ok: false, message: 'El administrador debe configurar ADMIN_PIN en las propiedades del script.' };
  const cache = CacheService.getScriptCache();
  const attemptsKey = 'admin_attempts_global';
  const attempts = Number(cache.get(attemptsKey) || 0);
  if (attempts >= APP.ADMIN_MAX_ATTEMPTS)
    return { ok: false, message: 'Demasiados intentos. Intenta nuevamente más tarde.' };

  if (String(pin || '') !== configured) {
    cache.put(attemptsKey, String(attempts + 1), APP.ADMIN_WINDOW_SECONDS);
    return { ok: false, message: 'PIN incorrecto.' };
  }
  cache.remove(attemptsKey);
  const token = Utilities.getUuid() + Utilities.getUuid();
  cache.put(APP.SESSION_PREFIX + hash_(token), '1', APP.SESSION_TTL_SECONDS);
  return { ok: true, token: token, expiresIn: APP.SESSION_TTL_SECONDS, message: 'Acceso autorizado.' };
}

function obtenerResumenAdmin(token) {
  validarSesionAdmin_(token);
  const ss = obtenerBase_();
  return {
    attendance: leerRegistros_(ss.getSheetByName(APP.SHEETS.ATTENDANCE)),
    permissions: leerRegistros_(ss.getSheetByName(APP.SHEETS.PERMISSIONS)),
    notices: leerRegistros_(ss.getSheetByName(APP.SHEETS.NOTICES))
  };
}
function cerrarSesionAdmin(token) {
  if (token) CacheService.getScriptCache().remove(APP.SESSION_PREFIX + hash_(token));
  return { ok: true };
}
function validarSesionAdmin_(token) {
  if (!token || !CacheService.getScriptCache().get(APP.SESSION_PREFIX + hash_(token)))
    throw new Error('La sesión expiró o no es válida. Ingresa nuevamente.');
}
function leerRegistros_(sh) {
  if (!sh) return [];
  const values = sh.getDataRange().getDisplayValues();
  if (values.length < 2) return [];
  const headers = values[0];
  return values.slice(1).reverse().slice(0, 100).map(row => {
    const obj = {};
    headers.forEach((h, i) => obj[h] = row[i]);
    return obj;
  });
}
