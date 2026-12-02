// Lupa: subir la factura, verla leerse y revisarla.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cupo, leer } from "./api.js";
import Revision from "./Revision.jsx";

const EJEMPLOS = [
  { archivo: "factura-correcta.png", titulo: "Factura correcta", detalle: "Todo cuadra: debería salir limpia." },
  { archivo: "factura-error-suma.png", titulo: "Error de suma", detalle: "Una línea olvida su descuento. Foto torcida, como del celular." },
  { archivo: "factura-nit-errado.png", titulo: "NIT mal escrito", detalle: "El dígito de verificación no corresponde al NIT." },
];

export default function App() {
  const [estado, setEstado] = useState({ paso: "inicio" });
  const [restantes, setRestantes] = useState(null);

  useEffect(() => { cupo().then(setRestantes).catch(() => {}); }, []);

  // ?ejemplo=factura-error-suma.png abre directo esa factura de ejemplo (el portafolio enlaza así).
  useEffect(() => {
    const pedido = new URLSearchParams(location.search).get("ejemplo");
    const ej = EJEMPLOS.find((e) => e.archivo === pedido);
    if (ej) usarEjemplo(ej);
  }, []);

  async function procesar(archivo) {
    const vista = URL.createObjectURL(archivo);
    setEstado({ paso: "leyendo", vista, tipo: archivo.type, nombre: archivo.name });
    try {
      const lectura = await leer(archivo);
      setRestantes(lectura.restantes);
      setEstado({ paso: "revision", vista, tipo: archivo.type, nombre: archivo.name, lectura });
    } catch (e) {
      setEstado({ paso: "error", vista, mensaje: e.message, reintentable: e.reintentable, archivo });
    }
  }

  async function usarEjemplo(ej) {
    const r = await fetch(`/ejemplos/${ej.archivo}`);
    const blob = await r.blob();
    procesar(new File([blob], ej.archivo, { type: blob.type }));
  }

  const volver = () => setEstado({ paso: "inicio" });

  return (
    <>
      <header className="barra">
        <button type="button" className="barra__marca" onClick={volver} aria-label="Lupa, volver al inicio">
          <img src="/lupa.svg" alt="" width="30" height="30" />
          <span>Lupa</span>
        </button>
        <p className="barra__que">Lee facturas de proveedores con IA y revisa que las cuentas cuadren.</p>
        {restantes != null && <span className="barra__cupo">{restantes} lecturas con IA hoy</span>}
      </header>
      <main>
        <AnimatePresence mode="popLayout" initial={false}>
          {estado.paso === "inicio" && (
            <motion.div key="inicio" {...entrar}><Inicio onArchivo={procesar} onEjemplo={usarEjemplo} /></motion.div>
          )}
          {estado.paso === "leyendo" && (
            <motion.div key="leyendo" {...entrar}><Leyendo vista={estado.vista} tipo={estado.tipo} /></motion.div>
          )}
          {estado.paso === "error" && (
            <motion.div key="error" {...entrar} className="aviso">
              <h2>No se pudo leer la factura</h2>
              <p>{estado.mensaje}</p>
              <div className="acciones">
                {estado.reintentable && <button className="boton" type="button" onClick={() => procesar(estado.archivo)}>Intentar de nuevo</button>}
                <button className="boton boton--claro" type="button" onClick={volver}>Volver</button>
              </div>
            </motion.div>
          )}
          {estado.paso === "revision" && (
            <motion.div key="revision" {...entrar}>
              <Revision vista={estado.vista} tipo={estado.tipo} nombre={estado.nombre} lectura={estado.lectura} onOtra={volver} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      <footer className="pie">
        Demo de <a href="https://joseph-paredes.vercel.app">Joseph Paredes</a>. Las facturas no se guardan en el servidor; las de ejemplo son ficticias.
      </footer>
    </>
  );
}

const entrar = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -10 }, transition: { duration: 0.3 } };

function Inicio({ onArchivo, onEjemplo }) {
  const entrada = useRef(null);
  const camara = useRef(null);
  const [encima, setEncima] = useState(false);
  const elegir = (e) => { const a = e.target.files?.[0]; if (a) onArchivo(a); e.target.value = ""; };

  return (
    <div className="inicio">
      <section className="inicio__portada">
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          De la factura en papel al inventario, <mark>sin digitar</mark>.
        </motion.h1>
        <p>La IA lee la factura y Lupa revisa con aritmética que todo cuadre: el NIT y su dígito de verificación, cada producto, el IVA de cada tarifa y el total. Lo que no cuadra sale resaltado para corregirlo antes de guardar.</p>
      </section>

      <motion.div
        className={`soltar ${encima ? "soltar--encima" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setEncima(true); }}
        onDragLeave={() => setEncima(false)}
        onDrop={(e) => { e.preventDefault(); setEncima(false); const a = e.dataTransfer.files?.[0]; if (a) onArchivo(a); }}
        animate={{ scale: encima ? 1.02 : 1 }}
      >
        <svg viewBox="0 0 48 48" width="56" height="56" aria-hidden="true"><path d="M14 6h14l10 10v26H14z" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" /><path d="M28 6v10h10M20 26h12M20 33h8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
        <p><strong>Arrastra aquí la factura</strong><br />Foto (JPG, PNG, WebP) o PDF de hasta 5 páginas y 5 MB</p>
        <div className="acciones">
          <button className="boton" type="button" onClick={() => entrada.current.click()}>Elegir archivo</button>
          <button className="boton boton--claro solo-celular" type="button" onClick={() => camara.current.click()}>Tomar foto</button>
        </div>
        <input ref={entrada} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" hidden onChange={elegir} />
        <input ref={camara} type="file" accept="image/*" capture="environment" hidden onChange={elegir} />
      </motion.div>

      <section className="ejemplos">
        <h2>¿No tienes una factura a mano? Prueba con una de ejemplo</h2>
        <ul>
          {EJEMPLOS.map((ej, i) => (
            <motion.li key={ej.archivo} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.08 }}>
              <motion.button type="button" className="ejemplo" onClick={() => onEjemplo(ej)} whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }}>
                <img src={`/ejemplos/${ej.archivo}`} alt="" loading="lazy" />
                <strong>{ej.titulo}</strong>
                <span>{ej.detalle}</span>
              </motion.button>
            </motion.li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Mientras la IA lee: la lupa recorre la factura y los pasos avanzan. */
function Leyendo({ vista, tipo }) {
  const pasos = ["Enviando la factura", "La IA está leyendo cada renglón", "Revisando NIT, sumas, IVA y total"];
  const [paso, setPaso] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setPaso((p) => Math.min(p + 1, pasos.length - 1)), 2600);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="leyendo" role="status" aria-live="polite">
      <div className="leyendo__hoja">
        {tipo === "application/pdf"
          ? <div className="leyendo__pdf">PDF</div>
          : <img src={vista} alt="La factura que se está leyendo" />}
        <motion.div className="leyendo__linea" animate={{ top: ["4%", "92%", "4%"] }} transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }} />
        <motion.img src="/lupa.svg" alt="" className="leyendo__lupa"
          animate={{ x: ["10%", "70%", "30%", "80%", "10%"], y: ["10%", "30%", "60%", "75%", "10%"], rotate: [0, 8, -6, 4, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} />
      </div>
      <ol className="leyendo__pasos">
        {pasos.map((p, i) => (
          <li key={p} className={i < paso ? "hecho" : i === paso ? "actual" : ""}>
            <motion.span animate={{ scale: i === paso ? [1, 1.3, 1] : 1 }} transition={{ repeat: i === paso ? Infinity : 0, duration: 1.2 }} />
            {p}
          </li>
        ))}
      </ol>
      <p className="pista">Suele tardar entre 10 y 30 segundos. Si el servidor estaba dormido, el primer intento puede tardar un minuto más.</p>
    </div>
  );
}
