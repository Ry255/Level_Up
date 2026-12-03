import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useAdminApi, mensajeError, formatoCLP } from "./adminApi";
import { AdminNav, Alerta, TablaAdmin } from "./AdminUI";

const COLOR_ESTADO = { EMITIDA: "warning", ENTREGADA: "success", ANULADA: "danger" };

export default function AdminBoletas() {
  const api = useAdminApi();
  const { usuario } = useAuth();
  const esAdmin = usuario?.rol?.includes("ADMINISTRADOR");

  const [boletas, setBoletas] = useState([]);
  const [abierta, setAbierta] = useState(null);
  const [detalles, setDetalles] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [aviso, setAviso] = useState(null);

  const cargar = useCallback(async () => {
    try {
      const respuesta = await api.get("/v1/boletas");
      setBoletas([...respuesta.data].sort((a, b) => b.id - a.id));
    } catch (err) {
      setAviso({ tipo: "danger", texto: mensajeError(err) });
    } finally {
      setCargando(false);
    }
  }, [api]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const verDetalles = async (id) => {
    if (abierta === id) {
      setAbierta(null);
      return;
    }
    try {
      const respuesta = await api.get(`/v1/boletas/${id}/detalles`);
      setDetalles(respuesta.data);
      setAbierta(id);
    } catch (err) {
      setAviso({ tipo: "danger", texto: mensajeError(err) });
    }
  };

  const marcarEntregada = async (b) => {
    try {
      await api.put(`/v1/boletas/${b.id}`, { estado: "ENTREGADA" });
      setAviso({ tipo: "success", texto: `Boleta #${b.id} marcada como entregada.` });
      cargar();
    } catch (err) {
      setAviso({ tipo: "danger", texto: mensajeError(err) });
    }
  };

  const anular = async (b) => {
    if (!window.confirm(`¿Anular la boleta #${b.id}? Se devolverá el stock de sus productos.`)) return;
    try {
      await api.delete(`/v1/boletas/${b.id}`);
      setAviso({ tipo: "success", texto: `Boleta #${b.id} anulada y stock devuelto.` });
      setAbierta(null);
      cargar();
    } catch (err) {
      setAviso({ tipo: "danger", texto: mensajeError(err) });
    }
  };

  const columnas = ["N°", "Cliente", "Fecha", "Subtotal", "Desc.", "Total", "Estado", "Acciones"];

  const filas = boletas.map((b) => ({
    key: b.id,
    celdas: [
      `Boleta #${b.id}`,
      b.usuarioEmail,
      new Date(b.fecha).toLocaleDateString("es-CL"),
      formatoCLP(b.subtotal),
      formatoCLP(b.descuento),
      formatoCLP(b.total),
      (
        <span className={`px-3 py-1 rounded-full text-xs font-bold ${b.estado === "EMITIDA" ? "bg-[#ffcc00] text-black" : b.estado === "ENTREGADA" ? "bg-[#39FF14] text-black" : "bg-[#ff4444] text-white"}`}>
          {b.estado}
        </span>
      ),
      (
        <div className="flex gap-2 justify-end">
          <button
            onClick={() => verDetalles(b.id)}
            className="px-4 py-2 rounded bg-[#1a1a1a] border border-[#333] text-[#e0e0e0] text-sm hover:bg-[#333] transition-all"
          >
            {abierta === b.id ? "Ocultar" : "Detalle"}
          </button>
          {esAdmin && b.estado === "EMITIDA" && (
            <button
              onClick={() => marcarEntregada(b)}
              className="px-4 py-2 rounded bg-[#1a1a1a] border border-[#39FF14] text-[#39FF14] text-sm font-bold hover:bg-[#39FF14] hover:text-black transition-all"
            >
              Entregar
            </button>
          )}
          {esAdmin && b.estado !== "ANULADA" && (
            <button
              onClick={() => anular(b)}
              className="px-4 py-2 rounded bg-[#1a1a1a] border border-[#ff4444] text-[#ff4444] text-sm font-bold hover:bg-[#ff4444] hover:text-white transition-all"
            >
              Anular
            </button>
          )}
        </div>
      ),
    ],
  }));

  return (
    <section className="container py-4">
      <AdminNav />
      <Alerta aviso={aviso} onCerrar={() => setAviso(null)} />

      {cargando ? (
        <div className="text-center py-20 text-[#666]">
          Cargando boletas...
        </div>
      ) : boletas.length === 0 ? (
        <div className="text-center py-20 text-[#666]">
          Aún no hay boletas.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <TablaAdmin columnas={columnas} filas={filas} />
        </div>
      )}

      {/* Detalle abierto */}
      {abierta && (
        <div className="max-w-2xl mx-auto mt-8">
          <div className="bg-[#0a0a0a] border border-[#333] rounded-xl p-6 shadow-2xl mb-6">
            <h3 className="text-xl font-bold text-[#39FF14] mb-4">Detalle de Boleta #{abierta}</h3>
            <table className="w-full text-left border-collapse divide-y divide-[#222]">
              <thead>
                <tr className="text-[#39FF14] font-bold text-sm uppercase">
                  <th className="px-4 py-3">Producto</th>
                  <th className="px-4 py-3 text-right">Cant.</th>
                  <th className="px-4 py-3 text-right">Precio Unit.</th>
                  <th className="px-4 py-3 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {detalles.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-3 text-[#e0e0e0]">{d.productoNombre}</td>
                    <td className="px-4 py-3 text-right text-[#b0b0b0]">{d.cantidad}</td>
                    <td className="px-4 py-3 text-right text-[#b0b0b0]">{formatoCLP(d.precioUnitario)}</td>
                    <td className="px-4 py-3 text-right text-[#e0e0e0] font-bold">{formatoCLP(d.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
