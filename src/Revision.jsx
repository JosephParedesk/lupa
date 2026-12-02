// Revisión de lo leído: cada campo se puede corregir y el servidor vuelve a validar al instante.
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { validar } from "./api.js";

const pesos = (n) => (n == null || Number.isNaN(n) ? "—" : "$" + Number(n).toLocaleString("es-CO", { maximumFractionDigits: 2 }));

/** Lee un monto escrito a mano: 1234567, 1.234.567, 1234567,50 o 1.234.567,50. */
export function numero(texto) {
  const t = String(texto).replace(/[$\s]/g, "");
  if (t === "") return null;
  let normal = t;
  if (t.includes(",")) normal = t.replace(/\./g, "").replace(",", ".");
  else if ((t.match(/\./g) || []).length > 1 || /\.\d{3}$/.test(t)) normal = t.replace(/\./g, "");
  const n = Number(normal);
  return Number.isFinite(n) ? n : texto; // si no es número se deja el texto: el servidor lo rechazará
}

const nuevaLinea = () => ({ descripcion: "", cantidad: 1, valorUnitario: null, descuento: 0, tarifaIva: 19, total: null });

export default function Revision({ vista, tipo, nombre, lectura, onOtra }) {
  const [factura, setFactura] = useState(lectura.factura);
  const [hallazgos, setHallazgos] = useState(lectura.hallazgos);
  const [validando, setValidando] = useState(false);
  const [error, setError] = useState("");
  const primera = useRef(true);

  // Cada cambio se valida en el servidor medio segundo después de dejar de escribir.
  useEffect(() => {
    if (primera.current) { primera.current = false; return; }
    setValidando(true);
    const t = setTimeout(() => {
      validar(factura).then((h) => { setHallazgos(h); setError(""); }).catch((e) => setError(e.message)).finally(() => setValidando(false));
    }, 500);
    return () => clearTimeout(t);
  }, [factura]);

  const porCampo = useMemo(() => {
    const m = new Map();
    hallazgos.forEach((h) => m.set(h.campo, [...(m.get(h.campo) ?? []), h]));
    return m;
  }, [hallazgos]);
  const errores = hallazgos.filter((h) => h.nivel === "ERROR").length;
  const avisos = hallazgos.length - errores;

  const cambiar = (ruta, valor) => setFactura((f) => poner(f, ruta, valor));
  const campo = (ruta, etiqueta, opciones = {}) => (
    <Campo ruta={ruta} etiqueta={etiqueta} valor={leerRuta(factura, ruta)} hallazgos={porCampo.get(ruta)} onCambio={(v) => cambiar(ruta, v)} {...opciones} />
  );
  const ir = (ruta) => document.getElementById(`campo-${ruta}`)?.focus();

  return (
    <div className="revision">
      <section className="revision__documento" aria-label="Factura original">
        <div className="revision__fija">
          {tipo === "application/pdf"
            ? <object data={vista} type="application/pdf" className="revision__pdf" aria-label="PDF de la factura" />
            : <img src={vista} alt="La factura original" />}
          <p className="pista">{nombre}{lectura.yaLeida ? " · lectura guardada, no gastó cupo" : ""}</p>
        </div>
      </section>

      <section className="revision__datos">
        <motion.div className={`resumen ${errores ? "resumen--mal" : "resumen--bien"}`} layout>
          <div>
            <strong>{errores ? `${errores} ${errores === 1 ? "cosa no cuadra" : "cosas no cuadran"}` : "Todo cuadra"}</strong>
            <span>{avisos ? `${avisos} ${avisos === 1 ? "aviso para revisar" : "avisos para revisar"}` : "Sin avisos"}{validando ? " · revisando…" : ""}</span>
          </div>
          <span className="resumen__total">{pesos(factura.total)}</span>
        </motion.div>
        {error && <p className="error">{error}</p>}

        <AnimatePresence initial={false}>
          {hallazgos.length > 0 && (
            <motion.ul className="hallazgos" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
              {hallazgos.map((h, i) => (
                <motion.li key={h.campo + h.mensaje} layout initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                  className={`hallazgo hallazgo--${h.nivel.toLowerCase()}`}>
                  <button type="button" onClick={() => ir(h.campo)}>
                    <b>{h.nivel === "ERROR" ? "No cuadra" : "Revisar"}</b> {h.mensaje}
                  </button>
                </motion.li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>

        <fieldset className="grupo">
          <legend>Proveedor</legend>
          {campo("proveedor.razonSocial", "Razón social", { ancho: true })}
          {campo("proveedor.nit", "NIT (sin dígito de verificación)")}
          {campo("proveedor.digitoVerificacion", "DV", { corto: true })}
        </fieldset>

        <fieldset className="grupo">
          <legend>Factura</legend>
          {campo("numero", "Número")}
          {campo("fecha", "Fecha de expedición", { tipo: "date" })}
          {campo("vencimiento", "Vencimiento", { tipo: "date" })}
          {campo("cufe", "CUFE", { ancho: true, mono: true })}
        </fieldset>

        <fieldset className="grupo grupo--tabla">
          <legend>Productos</legend>
          <MensajeDe hallazgos={porCampo.get("lineas")} />
          <div className="tabla">
            <div className="tabla__cabeza"><span>Descripción</span><span>Cant.</span><span>Valor unit.</span><span>Desc.</span><span>IVA %</span><span>Total</span><span /></div>
            <AnimatePresence initial={false}>
              {factura.lineas.map((_, i) => (
                <motion.div key={i} className="tabla__fila" layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                  {campo(`lineas[${i}].descripcion`, "Descripción", { oculta: true })}
                  {campo(`lineas[${i}].cantidad`, "Cantidad", { numero: true, oculta: true })}
                  {campo(`lineas[${i}].valorUnitario`, "Valor unitario", { numero: true, oculta: true })}
                  {campo(`lineas[${i}].descuento`, "Descuento", { numero: true, oculta: true })}
                  {campo(`lineas[${i}].tarifaIva`, "Tarifa de IVA", { numero: true, oculta: true })}
                  {campo(`lineas[${i}].total`, "Total de la línea", { numero: true, oculta: true })}
                  <button type="button" className="quitar" aria-label={`Quitar el producto ${i + 1}`}
                    onClick={() => setFactura((f) => ({ ...f, lineas: f.lineas.filter((__, j) => j !== i) }))}>×</button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          <button type="button" className="enlace" onClick={() => setFactura((f) => ({ ...f, lineas: [...f.lineas, nuevaLinea()] }))}>+ Agregar producto</button>
        </fieldset>

        <fieldset className="grupo">
          <legend>Totales</legend>
          {campo("subtotal", "Subtotal", { numero: true })}
          {factura.iva.map((_, i) => (
            <div key={i} className="trio">
              {campo(`iva[${i}].tarifa`, "IVA %", { numero: true, corto: true })}
              {campo(`iva[${i}].base`, "Base", { numero: true })}
              {campo(`iva[${i}].valor`, "Valor del IVA", { numero: true })}
            </div>
          ))}
          {factura.retenciones.map((_, i) => (
            <div key={i} className="trio">
              {campo(`retenciones[${i}].tipo`, "Retención")}
              {campo(`retenciones[${i}].valor`, "Valor retenido", { numero: true })}
            </div>
          ))}
          {campo("total", "Total a pagar", { numero: true })}
        </fieldset>

        <div className="acciones acciones--final">
          <button className="boton" type="button" onClick={() => descargar(`${base(factura)}.json`, JSON.stringify(factura, null, 2), "application/json")}>Descargar JSON</button>
          <button className="boton boton--claro" type="button" onClick={() => descargar(`${base(factura)}.csv`, csv(factura), "text/csv")}>Descargar CSV (Excel)</button>
          <button className="enlace" type="button" onClick={onOtra}>Leer otra factura</button>
        </div>
      </section>
    </div>
  );
}

function Campo({ ruta, etiqueta, valor, hallazgos, onCambio, numero: esNumero, tipo = "text", ancho, corto, mono, oculta }) {
  const nivel = hallazgos?.some((h) => h.nivel === "ERROR") ? "error" : hallazgos?.length ? "aviso" : "";
  return (
    <label className={`campo ${ancho ? "campo--ancho" : ""} ${corto ? "campo--corto" : ""} ${nivel ? `campo--${nivel}` : ""}`}>
      <span className={oculta ? "oculto" : ""}>{etiqueta}</span>
      <motion.input id={`campo-${ruta}`} type={tipo} value={valor ?? ""} inputMode={esNumero ? "decimal" : undefined}
        className={mono ? "mono" : ""} aria-invalid={nivel === "error"}
        animate={nivel === "error" ? { x: [0, -4, 4, 0] } : {}} transition={{ duration: 0.3 }}
        onChange={(e) => onCambio(esNumero ? numero(e.target.value) : e.target.value || null)} />
      {!oculta && <MensajeDe hallazgos={hallazgos} />}
    </label>
  );
}

const MensajeDe = ({ hallazgos }) => hallazgos?.length ? <small className="campo__msj">{hallazgos.map((h) => h.mensaje).join(" ")}</small> : null;

/* ---------- Rutas como "lineas[1].total" ---------- */
const pasos = (ruta) => ruta.replace(/\[(\d+)\]/g, ".$1").split(".");
const leerRuta = (o, ruta) => pasos(ruta).reduce((v, k) => (v == null ? undefined : v[k]), o);
function poner(o, ruta, valor) {
  const [k, ...resto] = pasos(ruta);
  const copia = Array.isArray(o) ? [...o] : { ...(o ?? {}) };
  copia[k] = resto.length ? poner(o?.[k], resto.join("."), valor) : valor;
  return copia;
}

/* ---------- Descargas ---------- */
const base = (f) => `factura-${(f.numero ?? "sin-numero").replace(/[^\w-]/g, "")}`;
function descargar(nombre, contenido, tipo) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const a = Object.assign(document.createElement("a"), { href: url, download: nombre });
  a.click();
  URL.revokeObjectURL(url);
}
/** Un renglón por producto con los datos de la factura repetidos; separado por ; para el Excel en español. */
function csv(f) {
  const celda = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const titulos = ["Proveedor", "NIT", "DV", "Factura", "Fecha", "Producto", "Cantidad", "Valor unitario", "Descuento", "IVA %", "Total línea"];
  const filas = f.lineas.map((l) => [f.proveedor?.razonSocial, f.proveedor?.nit, f.proveedor?.digitoVerificacion, f.numero, f.fecha,
    l.descripcion, l.cantidad, l.valorUnitario, l.descuento, l.tarifaIva, l.total]);
  return "﻿" + [titulos, ...filas].map((r) => r.map(celda).join(";")).join("\r\n");
}
