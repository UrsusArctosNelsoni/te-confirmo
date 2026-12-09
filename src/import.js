import Papa from "papaparse";
export async function matrix(file) {
  if (!file || file.size > 8e6) throw Error("Elige un archivo de hasta 8 MB.");
  let rows;
  if (/\.xlsx$/i.test(file.name)) {
    const { default: ExcelJS } = await import("exceljs");
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await file.arrayBuffer());
    const sheet = book.worksheets[0];
    rows = [];
    sheet?.eachRow((r) => {
      rows.push(
        Array.from({ length: r.cellCount }, (_, i) => r.getCell(i + 1).text),
      );
    });
  } else if (/\.(csv|tsv)$/i.test(file.name)) {
    const result = Papa.parse(await file.text(), { skipEmptyLines: "greedy" });
    if (result.errors.some((x) => x.type === "Quotes"))
      throw Error("Revisa las comillas del CSV.");
    rows = result.data;
  } else throw Error("Usa un archivo .xlsx, .csv o .tsv.");
  return bounds(rows);
}
export function bounds(rows) {
  rows = rows.filter((r) => r.some((v) => String(v ?? "").trim()));
  if (rows.length < 2 || rows.length > 5001 || rows[0].length > 100)
    throw Error(
      "Usa encabezados y entre 1 y 5,000 filas, con hasta 100 columnas.",
    );
  return rows;
}
export async function fromSheets(url, privateSheet = false) {
  const u = new URL(url);
  const id = u.pathname.match(/^\/spreadsheets\/d\/([\w-]+)/)?.[1];
  if (u.protocol !== "https:" || u.hostname !== "docs.google.com" || !id)
    throw Error("Pega un enlace de Google Sheets.");
  const gid =
    u.searchParams.get("gid") ||
    new URLSearchParams(u.hash.slice(1)).get("gid") ||
    "0";
  if (privateSheet) {
    const google = window.google;
    if (!google?.accounts?.oauth2)
      throw Error("El acceso de Google está cargando. Intenta de nuevo.");
    const token = await new Promise((resolve, reject) =>
      google.accounts.oauth2
        .initTokenClient({
          client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
          scope: "https://www.googleapis.com/auth/spreadsheets.readonly",
          callback: (v) =>
            v.access_token
              ? resolve(v.access_token)
              : reject(Error("Google no autorizó el acceso.")),
          error_callback: () => reject(Error("Se cerró el acceso de Google.")),
        })
        .requestAccessToken(),
    );
    const base = "https://sheets.googleapis.com/v4/spreadsheets/" + id;
    const request = async (path) => {
      const r = await fetch(base + path, {
        headers: { Authorization: "Bearer " + token },
      });
      if (!r.ok)
        throw Error("No se pudo leer esta hoja con la cuenta seleccionada.");
      return r.json();
    };
    const meta = await request("?fields=sheets(properties(sheetId,title))");
    const tab =
      meta.sheets.find((s) => String(s.properties.sheetId) === gid) ||
      meta.sheets[0];
    const range =
      "'" + tab.properties.title.replaceAll("'", "''") + "'!A1:CW5002";
    return bounds(
      (await request("/values/" + encodeURIComponent(range))).values || [],
    );
  }
  const res = await fetch(
    "https://docs.google.com/spreadsheets/d/" +
      id +
      "/export?format=csv&gid=" +
      encodeURIComponent(gid),
    { credentials: "omit" },
  );
  if (!res.ok || res.headers.get("content-type")?.includes("html"))
    throw Error(
      "Para una hoja privada, descarga Excel o CSV y sube el archivo.",
    );
  return matrix(new File([await res.blob()], "hoja.csv"));
}
