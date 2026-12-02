// Genera tres facturas de ejemplo FICTICIAS (empresas, NIT, CUFE y cifras inventados) como HTML;
// luego Edge sin ventana las convierte en imagen. Cada una trae exactamente un caso para la demo.
const fs = require("fs");
const crypto = require("crypto");
const salida = process.argv[2];
fs.mkdirSync(salida, { recursive: true });

const pesos = (n) => "$" + Math.round(n).toLocaleString("es-CO");
const cufe = (semilla) => crypto.createHash("sha384").update(semilla).digest("hex"); // 96 hex

const facturas = [
  {
    archivo: "factura-correcta",
    proveedor: "Distribuciones El Trigal S.A.S.", nit: "900.123.456", dv: "8", direccion: "Cra. 15 # 78-40, Bogotá D.C.",
    numero: "FE-1042", fecha: "2026-11-26", vence: "2026-12-26",
    lineas: [["Arroz blanco 500 g x 24 und", 2, 38000, 0, 19, 76000], ["Aceite vegetal 1 L x 12 und", 1, 96000, 6000, 19, 90000], ["Huevo AA x 30 und", 4, 15000, 0, 0, 60000]],
    subtotal: 226000, iva: [[19, 166000, 31540], [0, 60000, 0]], rete: 5650, total: 251890,
  },
  {
    archivo: "factura-error-suma",
    proveedor: "Distribuciones El Trigal S.A.S.", nit: "900.123.456", dv: "8", direccion: "Cra. 15 # 78-40, Bogotá D.C.",
    numero: "FE-1057", fecha: "2026-11-27", vence: "2026-12-27", foto: true,
    // El aceite trae $6.000 de descuento pero la línea suma como si no lo tuviera.
    lineas: [["Arroz blanco 500 g x 24 und", 2, 38000, 0, 19, 76000], ["Aceite vegetal 1 L x 12 und", 1, 96000, 6000, 19, 96000], ["Huevo AA x 30 und", 4, 15000, 0, 0, 60000]],
    subtotal: 232000, iva: [[19, 172000, 32680], [0, 60000, 0]], rete: 5800, total: 258880,
  },
  {
    archivo: "factura-nit-errado",
    // El dígito de verificación correcto de 901.234.567 es 7; la factura dice 2.
    proveedor: "Lácteos La Pradera S.A.S.", nit: "901.234.567", dv: "2", direccion: "Km 4 vía Zipaquirá, Cajicá",
    numero: "LP-3318", fecha: "2026-11-28", vence: "2026-12-13",
    lineas: [["Leche entera 1 L x 12 und", 3, 36000, 0, 0, 108000], ["Arequipe 250 g x 24 und", 1, 84000, 0, 5, 84000]],
    subtotal: 192000, iva: [[0, 108000, 0], [5, 84000, 4200]], rete: 4800, total: 191400,
  },
];

for (const f of facturas) {
  const filas = f.lineas.map(([d, c, u, desc, t, tot]) =>
    `<tr><td>${d}</td><td class="n">${c}</td><td class="n">${pesos(u)}</td><td class="n">${desc ? pesos(desc) : "—"}</td><td class="n">${t} %</td><td class="n">${pesos(tot)}</td></tr>`).join("");
  const ivas = f.iva.map(([t, b, v]) => `<tr><td>IVA ${t} % sobre ${pesos(b)}</td><td class="n">${pesos(v)}</td></tr>`).join("");
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
    body{margin:0;background:${f.foto ? "#6b6258" : "#fff"};font:13px/1.4 "Segoe UI",Arial,sans-serif;color:#1d1d1d}
    .hoja{width:780px;margin:${f.foto ? "40px auto" : "0 auto"};padding:36px 40px;background:#fff;${f.foto ? "transform:rotate(-1.6deg);box-shadow:0 18px 40px rgba(0,0,0,.45);" : ""}}
    .cab{display:flex;justify-content:space-between;border-bottom:3px solid #1f4e79;padding-bottom:14px}
    h1{margin:0;font-size:20px;color:#1f4e79} .tit{text-align:right} .tit b{font-size:16px;display:block;color:#1f4e79}
    .datos{display:grid;grid-template-columns:1fr 1fr;gap:4px 24px;margin:16px 0;font-size:12.5px}
    table{width:100%;border-collapse:collapse;margin-top:8px} th{background:#1f4e79;color:#fff;text-align:left;padding:6px;font-weight:600}
    td{padding:6px;border-bottom:1px solid #ddd} .n{text-align:right;white-space:nowrap}
    .tot{width:340px;margin:14px 0 0 auto} .tot td{border:0;padding:3px 6px} .tot .g td{font-weight:700;font-size:15px;border-top:2px solid #1f4e79}
    .pie{margin-top:22px;font-size:10.5px;color:#555;word-break:break-all;display:flex;gap:16px;align-items:center}
    .qr{width:86px;height:86px;flex:none;background:repeating-conic-gradient(#222 0 25%,#fff 0 50%) 0 0/12px 12px;border:4px solid #fff;outline:1px solid #222}
  </style></head><body><div class="hoja">
    <div class="cab"><div><h1>${f.proveedor}</h1>NIT ${f.nit}-${f.dv}<br>${f.direccion}<br>Responsable de IVA · Régimen común</div>
      <div class="tit"><b>FACTURA ELECTRÓNICA DE VENTA</b>No. ${f.numero}</div></div>
    <div class="datos"><div><b>Cliente:</b> Tienda La Esquina S.A.S.</div><div><b>Fecha de expedición:</b> ${f.fecha}</div>
      <div><b>NIT cliente:</b> 901.555.210-0</div><div><b>Fecha de vencimiento:</b> ${f.vence}</div>
      <div><b>Forma de pago:</b> Crédito 30 días</div><div><b>Moneda:</b> COP</div></div>
    <table><thead><tr><th>Descripción</th><th class="n">Cant.</th><th class="n">Valor unit.</th><th class="n">Descuento</th><th class="n">IVA</th><th class="n">Total</th></tr></thead><tbody>${filas}</tbody></table>
    <table class="tot"><tbody><tr><td>Subtotal</td><td class="n">${pesos(f.subtotal)}</td></tr>${ivas}
      <tr><td>ReteFuente 2,5 %</td><td class="n">−${pesos(f.rete)}</td></tr><tr class="g"><td>Total a pagar</td><td class="n">${pesos(f.total)}</td></tr></tbody></table>
    <div class="pie"><div class="qr"></div><div><b>CUFE:</b> ${cufe(f.numero)}<br>Documento de ejemplo ficticio generado para la demostración de Lupa. Las empresas, NIT y valores no existen.</div></div>
  </div></body></html>`;
  fs.writeFileSync(`${salida}/${f.archivo}.html`, html);
}
console.log(facturas.map((f) => f.archivo).join(" "));
