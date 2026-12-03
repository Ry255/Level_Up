import { useCallback, useEffect, useState } from "react";
import { useAdminApi, mensajeError, formatoCLP } from "./adminApi";
import { AdminNav, Alerta, CardForm, CampoForm, TablaAdmin, BadgeEstado } from "./AdminUI";

const VACIO = { codigo: "", nombre: "", descripcion: "", precio: "", stock: "", imagen: "", categoriaId: "" };

export default function AdminProductos() {
  const api = useAdminApi();
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [editandoId, setEditandoId] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [aviso, setAviso] = useState(null);

  const cargar = useCallback(async () => {
    try {
      const [resProductos, resCategorias] = await Promise.all([
        api.get("/v1/productos"),
        api.get("/v1/categorias"),
      ]);
      setProductos(resProductos.data);
      setCategorias(resCategorias.data);
    } catch (err) {
      setAviso({ tipo: "danger", texto: mensajeError(err) });
    } finally {
      setCargando(false);
    }
  }, [api]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const cancelar = () => {
    setForm(VACIO);
    setEditandoId(null);
  };

  const guardar = async (e) => {
    e.preventDefault();
    const body = {
      codigo: form.codigo.trim(),
      nombre: form.nombre.trim(),
      descripcion: form.descripcion.trim() || null,
      precio: Number(form.precio),
      stock: Number(form.stock),
      imagen: form.imagen.trim() || null,
      categoriaId: Number(form.categoriaId),
    };
    try {
      if (editandoId) {
        await api.put(`/v1/productos/${editandoId}`, body);
        setAviso({ tipo: "success", texto: "Producto actualizado." });
      } else {
        await api.post("/v1/productos", body);
        setAviso({ tipo: "success", texto: "Producto creado." });
      }
      cancelar();
      cargar();
    } catch (err) {
      setAviso({ tipo: "danger", texto: mensajeError(err) });
    }
  };

  const editar = (p) => {
    setEditandoId(p.id);
    setForm({
      codigo: p.codigo,
      nombre: p.nombre,
      descripcion: p.descripcion || "",
      precio: p.precio,
      stock: p.stock,
      imagen: p.imagen || "",
      categoriaId: p.categoriaId,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const eliminar = async (p) => {
    if (!window.confirm(`¿Dar de baja "${p.nombre}"? Dejará de verse en la tienda.`)) return;
    try {
      await api.delete(`/v1/productos/${p.id}`);
      setAviso({ tipo: "success", texto: "Producto dado de baja." });
      cargar();
    } catch (err) {
      setAviso({ tipo: "danger", texto: mensajeError(err) });
    }
  };

  return (
    <section className="container py-4">
      <AdminNav />
      <Alerta aviso={aviso} onCerrar={() => setAviso(null)} />

      {/* Formulario en tarjeta */}
      <CardForm
        titulo={editandoId ? `Editar producto #${editandoId}` : "Nuevo producto"}
        icono="📦"
        onSubmit={guardar}
      >
        <CampoForm label="Código (máx. 10)" clase="md:w-1/4">
          <input
            className="w-full bg-[#1a1a1a] border border-[#333] rounded-lg px-4 py-3 text-[#e0e0e0] focus:border-[#39FF14] focus:outline-none focus:ring-2 focus:ring-[#39FF14]/20 transition-all"
            name="codigo"
            placeholder="Código del producto"
            value={form.codigo}
            onChange={cambiar}
            required
            maxLength={10}
          />
        </CampoForm>

        <CampoForm label="Nombre" clase="md:w-1/3">
          <input
            className="w-full bg-[#1a1a1a] border border-[#333] rounded-lg px-4 py-3 text-[#e0e0e0] focus:border-[#39FF14] focus:outline-none focus:ring-2 focus:ring-[#39FF14]/20 transition-all"
            name="nombre"
            placeholder="Nombre del producto"
            value={form.nombre}
            onChange={cambiar}
            required
            maxLength={120}
          />
        </CampoForm>

        <CampoForm label="Categoría" clase="md:w-1/4">
          <select
            className="w-full bg-[#1a1a1a] border border-[#333] rounded-lg px-4 py-3 text-[#e0e0e0] focus:border-[#39FF14] focus:outline-none focus:ring-2 focus:ring-[#39FF14]/20 transition-all"
            name="categoriaId"
            value={form.categoriaId}
            onChange={cambiar}
            required
          >
            <option value="">Seleccionar categoría...</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}</option>
            ))}
          </select>
        </CampoForm>

        <CampoForm label="Imagen (URL o ruta)" clase="md:w-1/3">
          <input
            className="w-full bg-[#1a1a1a] border border-[#333] rounded-lg px-4 py-3 text-[#e0e0e0] focus:border-[#39FF14] focus:outline-none focus:ring-2 focus:ring-[#39FF14]/20 transition-all"
            name="imagen"
            placeholder="https://ejemplo.com/imagen.jpg (opcional)"
            value={form.imagen}
            onChange={cambiar}
            maxLength={255}
          />
        </CampoForm>

        <CampoForm label="Precio (CLP)" clase="md:w-1/6">
          <input
            className="w-full bg-[#1a1a1a] border border-[#333] rounded-lg px-4 py-3 text-[#e0e0e0] focus:border-[#39FF14] focus:outline-none focus:ring-2 focus:ring-[#39FF14]/20 transition-all"
            type="number"
            name="precio"
            placeholder="0"
            value={form.precio}
            onChange={cambiar}
            required
            min={1}
          />
        </CampoForm>

        <CampoForm label="Stock" clase="md:w-1/6">
          <input
            className="w-full bg-[#1a1a1a] border border-[#333] rounded-lg px-4 py-3 text-[#e0e0e0] focus:border-[#39FF14] focus:outline-none focus:ring-2 focus:ring-[#39FF14]/20 transition-all"
            type="number"
            name="stock"
            placeholder="0"
            value={form.stock}
            onChange={cambiar}
            required
            min={0}
          />
        </CampoForm>

        <CampoForm label="Descripción (opcional)" clase="md:w-full">
          <input
            className="w-full bg-[#1a1a1a] border border-[#333] rounded-lg px-4 py-3 text-[#e0e0e0] focus:border-[#39FF14] focus:outline-none focus:ring-2 focus:ring-[#39FF14]/20 transition-all"
            name="descripcion"
            placeholder="Descripción del producto..."
            value={form.descripcion}
            onChange={cambiar}
            maxLength={500}
          />
        </CampoForm>

        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            className="flex-1 bg-[#39FF14] text-black font-bold py-3 rounded-lg hover:bg-[#2ecc71] hover:shadow-[0_0_20px_rgba(57,255,20,0.5)] transition-all"
          >
            {editandoId ? "Guardar cambios" : "Crear producto"}
          </button>
          {editandoId && (
            <button
              type="button"
              onClick={cancelar}
              className="px-6 py-3 rounded-lg border border-[#333] text-[#e0e0e0] hover:bg-[#1a1a1a] hover:text-[#39FF14] transition-all"
            >
              Cancelar
            </button>
          )}
        </div>
      </CardForm>

      {/* Advertencia si no hay categorías */}
      {categorias.length === 0 && !cargando && (
        <div className="max-w-2xl mx-auto mb-6 p-4 rounded-lg bg-[#2a2a1a] border border-[#ffcc00]/30 text-[#ffd966]">
          ⚠️ Primero crea una categoría (pestaña Gestión Categorías): todo producto necesita una.
        </div>
      )}

      {/* Tabla de productos con Bootstrap */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse mb-8">
          <thead>
            <tr className="bg-[#0a0a0a] text-[#39FF14] font-bold text-sm uppercase tracking-wider">
              <th className="px-4 py-3 border-b border-[#222]">ID</th>
              <th className="px-4 py-3 border-b border-[#222]">Código</th>
              <th className="px-4 py-3 border-b border-[#222]">Nombre</th>
              <th className="px-4 py-3 border-b border-[#222]">Categoría</th>
              <th className="px-4 py-3 border-b border-[#222] text-end">Precio</th>
              <th className="px-4 py-3 border-b border-[#222] text-end">Stock</th>
              <th className="px-4 py-3 border-b border-[#222] text-end">Estado</th>
              <th className="px-4 py-3 border-b border-[#222] text-end">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#222]">
            {cargando ? (
              <tr>
                <td colSpan="8" className="text-center py-20 text-[#666]">
                  Cargando productos...
                </td>
              </tr>
            ) : productos.length === 0 ? (
              <tr>
                <td colSpan="8" className="text-center py-20 text-[#666]">
                  No hay productos activos. Crea el primero arriba.
                </td>
              </tr>
            ) : (
              productos.map((p) => (
                <tr key={p.id} className="hover:bg-[#1a1a1a] transition-colors">
                  <td className="px-4 py-3 text-[#e0e0e0] border-b border-[#222]">{p.id}</td>
                  <td className="px-4 py-3 text-[#e0e0e0] border-b border-[#222] font-mono">{p.codigo}</td>
                  <td className="px-4 py-3 text-[#e0e0e0] border-b border-[#222] font-semibold">{p.nombre}</td>
                  <td className="px-4 py-3 text-[#e0e0e0] border-b border-[#222]">{p.categoriaNombre || "Sin categoría"}</td>
                  <td className="px-4 py-3 text-[#39FF14] border-b border-[#222] text-end font-bold">{formatoCLP(p.precio)}</td>
                  <td className="px-4 py-3 text-[#e0e0e0] border-b border-[#222] text-end">{p.stock}</td>
                  <td className="px-4 py-3 border-b border-[#222] text-end">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${p.activo ? "bg-[#39FF14] text-black" : "bg-[#ff4444] text-white"}`}>
                      {p.activo ? "Activo" : "De baja"}
                    </span>
                  </td>
                  <td className="px-4 py-3 border-b border-[#222] text-end">
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => editar(p)}
                        className="px-4 py-2 rounded bg-[#1a1a1a] border border-[#39FF14] text-[#39FF14] text-xs font-bold hover:bg-[#39FF14] hover:text-black transition-all"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => eliminar(p)}
                        className="px-4 py-2 rounded bg-[#1a1a1a] border border-[#ff4444] text-[#ff4444] text-xs font-bold hover:bg-[#ff4444] hover:text-white transition-all"
                      >
                        Baja
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
