/**
 * Portal Ministerial - versión pública de demostración
 * Backend genérico para Google Apps Script + Google Sheets.
 *
 * IMPORTANTE:
 * - Este proyecto crea/usa una hoja de cálculo propia.
 * - No contiene datos ni credenciales de ninguna organización.
 * - Configure ADMIN_PIN en las propiedades del script antes de publicar.
 */

const APP = {
  PROP_SPREADSHEET_ID: 'PORTAL_SPREADSHEET_ID',
  PROP_ADMIN_PIN: 'ADMIN_PIN',
  SHEETS: {
    MEMBERS: 'Miembros',
    ATTENDANCE: 'Asistencia',
    PERMISSIONS: 'Permisos',
    NOTICES: 'Avisos'
  }
};

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Portal Ministerial - Demo')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * Ejecutar manualmente una vez desde el editor de Apps Script.
 * Crea una hoja de cálculo independiente y datos ficticios de demostración.
 */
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

  return {
    ok: true,
    spreadsheetUrl: ss.getUrl(),
    message: 'Base de datos de demostración preparada.'
  };
}

function crearHoja_(ss, nombre, headers, sampleRows) {
  let sh = ss.getSheetByName(nombre);
  if (!sh) sh = ss.insertSheet(nombre);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold').setBackground('#102a56').setFontColor('#ffffff');
    if (sampleRows && sampleRows.length) {
      sh.getRange(2, 1, sampleRows.length, headers.length).setValues(sampleRows);
    }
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
  validarTexto_(datos && datos.codigo, 'Código', 30);
  validarTexto_(datos && datos.actividad, 'Actividad', 80);
  const miembro = buscarMiembro_(datos.codigo);
  if (!miembro) return { ok: false, message: 'Código no encontrado o miembro inactivo.' };

  const now = new Date();
  const estado = clasificarPuntualidad_(datos.actividad, now);
  const sh = obtenerBase_().getSheetByName(APP.SHEETS.ATTENDANCE);
  sh.appendRow([now, Utilities.formatDate(now, Session.getScriptTimeZone(), 'HH:mm:ss'),
    miembro.codigo, miembro.nombre, datos.actividad, estado]);
  return { ok: true, message: 'Asistencia registrada.', member: miembro, status: estado };
}

function registrarPermiso(datos) {
  const miembro = validarMiembro_(datos && datos.codigo);
  validarTexto_(datos.fecha, 'Fecha de ausencia', 20);
  validarTexto_(datos.actividad, 'Actividad', 80);
  validarTexto_(datos.motivo, 'Motivo', 300);
  const sh = obtenerBase_().getSheetByName(APP.SHEETS.PERMISSIONS);
  sh.appendRow([new Date(), miembro.codigo, miembro.nombre, datos.fecha,
    datos.actividad, datos.motivo, String(datos.reemplazo || '').slice(0, 100), 'Pendiente']);
  return { ok: true, message: 'Solicitud de permiso registrada.', member: miembro };
}

function registrarAviso(datos) {
  const miembro = validarMiembro_(datos && datos.codigo);
  validarTexto_(datos.motivo, 'Motivo', 80);
  validarTexto_(datos.descripcion, 'Descripción', 300);
  const sh = obtenerBase_().getSheetByName(APP.SHEETS.NOTICES);
  sh.appendRow([new Date(), miembro.codigo, miembro.nombre, datos.motivo, datos.descripcion]);
  return { ok: true, message: 'Aviso registrado.', member: miembro };
}

function validarMiembro_(codigo) {
  validarTexto_(codigo, 'Código', 30);
  const member = buscarMiembro_(codigo);
  if (!member) throw new Error('Código no encontrado o miembro inactivo.');
  return member;
}

function validarTexto_(value, label, max) {
  const s = String(value == null ? '' : value).trim();
  if (!s || s.length > max) throw new Error(label + ' es obligatorio (máximo ' + max + ' caracteres).');
}

function clasificarPuntualidad_(actividad, date) {
  // La demo registra la asistencia sin clasificarla como puntual o tarde.
  // Para aplicar puntualidad real, defina horarios y tolerancias por actividad.
  return 'Registrado';
}

function iniciarSesionAdmin(pin) {
  const configured = PropertiesService.getScriptProperties().getProperty(APP.PROP_ADMIN_PIN);
  if (!configured) return { ok: false, message: 'El administrador debe configurar ADMIN_PIN en las propiedades del script.' };
  return { ok: String(pin || '') === configured, message: String(pin || '') === configured ? 'Acceso autorizado.' : 'PIN incorrecto.' };
}

function obtenerResumenAdmin(pin) {
  if (!iniciarSesionAdmin(pin).ok) throw new Error('Acceso administrativo no autorizado.');
  const ss = obtenerBase_();
  return {
    attendance: leerRegistros_(ss.getSheetByName(APP.SHEETS.ATTENDANCE)),
    permissions: leerRegistros_(ss.getSheetByName(APP.SHEETS.PERMISSIONS)),
    notices: leerRegistros_(ss.getSheetByName(APP.SHEETS.NOTICES))
  };
}

function leerRegistros_(sh) {
  const values = sh.getDataRange().getDisplayValues();
  if (values.length < 2) return [];
  const headers = values[0];
  return values.slice(1).reverse().slice(0, 100).map(row => {
    const obj = {};
    headers.forEach((h, i) => obj[h] = row[i]);
    return obj;
  });
}
