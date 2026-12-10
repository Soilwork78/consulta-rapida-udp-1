// Google Apps Script: registro de señales en una planilla (opcional).
// 1) Crea una Google Sheet -> Extensiones -> Apps Script -> pega este código.
// 2) Implementar -> Nueva implementación -> Aplicación web -> Acceso: "Cualquier usuario".
// 3) Copia la URL /exec en SHEETS_WEBHOOK_URL (Vercel).
const COLS = ["ts","bar_time","symbol","tf","side","score","decision","confidence","entry","sl","tp1","tp2","rr1","overridden","model","input_tokens","output_tokens","ms"];

function doPost(e) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sheet.getLastRow() === 0) sheet.appendRow(COLS.concat(["resultado (llenar a mano)"]));
  const row = JSON.parse(e.postData.contents);
  sheet.appendRow(COLS.map((k) => (row[k] === undefined ? "" : row[k])));
  return ContentService.createTextOutput("ok");
}
