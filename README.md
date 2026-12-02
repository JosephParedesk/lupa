# Lupa

Lector de facturas de proveedores con IA. Subes la foto o el PDF, la IA lo lee y el servidor revisa que las cuentas cuadren: el NIT y su dígito de verificación, cada producto, el IVA de cada tarifa y el total. Lo que no cuadra sale resaltado; lo corriges, se vuelve a revisar al instante y lo descargas en JSON o CSV.

**Demo:** https://lupa-joseph.vercel.app · **Backend:** [lupa-backend](https://github.com/JosephParedesk/lupa-backend) (Java, Spring Boot, Claude).

- **Tres facturas de ejemplo** ficticias para probar sin tener una a mano: una correcta, una con un error de suma (foto torcida, como del celular) y una con el NIT mal escrito. Se generan con `npm run ejemplos` desde `generar-ejemplos.cjs`.
- **En el celular** se puede tomar la foto directamente.
- **Revisión:** cada campo con un hallazgo se marca en rojo (no cuadra) o ámbar (revisar); al tocar un hallazgo el cursor va al campo.

```bash
npm install
VITE_API_URL=http://localhost:8080 npm run dev
```

React 19 · Vite · Motion. Las facturas no se guardan en el servidor.
