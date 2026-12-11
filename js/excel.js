// Generador mínimo de Excel (.xlsx) sin librerías: un .xlsx es un ZIP con archivos XML adentro.
const Excel = (() => {
  const escapar = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const letra = i => String.fromCharCode(65 + i);                       // columnas A…Z (los reportes usan menos de 26)

  // Estilos de celda: 0 normal, 1 título, 2 encabezado, 3 entero con miles, 4 un decimal, 5 nota
  const ESTILOS = `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.0"/></numFmts>
<fonts count="4"><font><sz val="11"/><name val="Calibri"/></font>
<font><b/><sz val="14"/><color rgb="FF4A2C1A"/><name val="Calibri"/></font>
<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
<font><i/><sz val="10"/><color rgb="FF7A5C47"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF4A2C1A"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

  function celda(valor, fila, col, estilo) {
    if (valor === null || valor === undefined || valor === "") return "";
    const ref = letra(col) + (fila + 1);
    if (typeof valor === "number") return `<c r="${ref}" s="${Number.isInteger(valor) ? 3 : 4}"><v>${valor}</v></c>`;
    return `<c r="${ref}" t="inlineStr" s="${estilo || 0}"><is><t xml:space="preserve">${escapar(valor)}</t></is></c>`;
  }
  // hoja: {nombre, titulo, nota, columnas: [textos], anchos: [números], filas: [[valores]]}
  function xmlHoja(h) {
    const filas = [[[h.titulo, 1]], [[h.nota, 5]], [], h.columnas.map(t => [t, 2]), ...h.filas.map(f => f.map(v => [v]))];
    const cuerpo = filas.map((f, i) => `<row r="${i + 1}">${f.map(([v, s], c) => celda(v, i, c, s)).join("")}</row>`).join("");
    const anchos = h.anchos.map((a, i) => `<col min="${i + 1}" max="${i + 1}" width="${a}" customWidth="1"/>`).join("");
    return `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${anchos}</cols><sheetData>${cuerpo}</sheetData></worksheet>`;
  }

  // Suma de verificación que exige el formato ZIP
  const TABLA_CRC = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (const b of bytes) c = TABLA_CRC[(c ^ b) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  // Arma un bloque binario a partir de campos [tamaño en bytes, valor]
  function bloque(...campos) {
    const v = new DataView(new ArrayBuffer(campos.reduce((s, [n]) => s + n, 0)));
    let p = 0;
    for (const [n, x] of campos) { if (n === 2) v.setUint16(p, x, true); else v.setUint32(p, x, true); p += n; }
    return new Uint8Array(v.buffer);
  }
  // ZIP sin compresión: encabezado + contenido de cada archivo, y al final el índice
  function zip(archivos) {
    const codificar = t => new TextEncoder().encode(t), partes = [], indice = [];
    let desde = 0;
    for (const [ruta, texto] of Object.entries(archivos)) {
      const nombre = codificar(ruta), datos = codificar('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + texto);
      const comun = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x21], [4, crc32(datos)], [4, datos.length], [4, datos.length], [2, nombre.length], [2, 0]];
      const cabecera = bloque([4, 0x04034b50], ...comun);
      partes.push(cabecera, nombre, datos);
      indice.push(bloque([4, 0x02014b50], [2, 20], ...comun, [2, 0], [2, 0], [2, 0], [4, 0], [4, desde]), nombre);
      desde += cabecera.length + nombre.length + datos.length;
    }
    const largo = indice.reduce((s, x) => s + x.length, 0), n = Object.keys(archivos).length;
    const cierre = bloque([4, 0x06054b50], [2, 0], [2, 0], [2, n], [2, n], [4, largo], [4, desde], [2, 0]);
    return new Blob([...partes, ...indice, cierre], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }

  function crear(hojas) {
    const BASE = "http://schemas.openxmlformats.org", REL = BASE + "/officeDocument/2006/relationships", PAQ = BASE + "/package/2006";
    const TIPO = "application/vnd.openxmlformats-officedocument.spreadsheetml";
    const archivos = {
      "[Content_Types].xml": `<Types xmlns="${PAQ}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${TIPO}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${TIPO}.styles+xml"/>${
        hojas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${TIPO}.worksheet+xml"/>`).join("")}</Types>`,
      "_rels/.rels": `<Relationships xmlns="${PAQ}/relationships"><Relationship Id="r1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
      "xl/workbook.xml": `<workbook xmlns="${BASE}/spreadsheetml/2006/main" xmlns:r="${REL}"><sheets>${
        hojas.map((h, i) => `<sheet name="${escapar(h.nombre)}" sheetId="${i + 1}" r:id="r${i + 1}"/>`).join("")}</sheets></workbook>`,
      "xl/_rels/workbook.xml.rels": `<Relationships xmlns="${PAQ}/relationships">${
        hojas.map((_, i) => `<Relationship Id="r${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="estilos" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
      "xl/styles.xml": ESTILOS,
    };
    hojas.forEach((h, i) => { archivos[`xl/worksheets/sheet${i + 1}.xml`] = xmlHoja(h); });
    return zip(archivos);
  }
  function descargar(nombre, hojas) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(crear(hojas));
    a.download = nombre;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  return { crear, descargar };
})();
