// Conversación con lupa-backend. Todos los errores llegan con un mensaje listo para mostrar.
const API = (import.meta.env.VITE_API_URL ?? "http://localhost:8080").replace(/\/$/, "");

async function pedir(ruta, opciones) {
  let r;
  try {
    r = await fetch(API + ruta, opciones);
  } catch {
    throw new Error("No hay conexión con el servidor. Si es la primera lectura en un rato, el servidor puede estar despertando: intenta de nuevo en un minuto.");
  }
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(datos.mensaje ?? "El servidor no pudo procesar la factura.");
    e.reintentable = datos.reintentable ?? r.status >= 500;
    throw e;
  }
  return datos;
}

/** Sube la factura; devuelve { factura, hallazgos, yaLeida, restantes }. */
export function leer(archivo) {
  const forma = new FormData();
  forma.append("archivo", archivo);
  return pedir("/api/facturas/leer", { method: "POST", body: forma });
}

/** Valida una factura corregida a mano. No usa la IA. */
export function validar(factura) {
  return pedir("/api/facturas/validar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(factura),
  }).then((d) => d.hallazgos);
}

export const cupo = () => pedir("/api/facturas/cupo").then((d) => d.restantes);
