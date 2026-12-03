import { useCallback, useEffect, useState } from "react";
import { useAdminApi, mensajeError } from "./adminApi";
import { CardForm, CampoForm, AdminNav, Alerta, TablaAdmin } from "./AdminUI";

const VACIO = { nombre: "", descripcion: "" };

export default function AdminCategorias() {
  const api = useAdminApi();
  const [categorias, setCategorias] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [editandoId, setEditandoId] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [aviso, setAviso] = useState(null);

  const cargar = useCallback(async () => {
    try {
      const respuesta = await api.get("/v1/categorias");
      setCategorias(respuesta.data);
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
    const body = { nombre: form.nombre.trim(), descripcion: form.descripcion.trim() || null };
    try {
      if (editandoId) {
        await api.put(`/v1/categorias/${editandoId}`, body);
        setAviso({ tipo: "success", texto: "Categoría actualizada." });
      } else {
        await api.post("/v1/categorias", body);
        setAviso({ tipo: "success", texto: "Categoría creada." });
      }
      cancelar();
      cargar();
    } catch (err) {
      setAviso({ tipo: "danger", texto: mensajeError(err) });
    }
  };

  const editar = (c) => {
    setEditandoId(c.id);
    setForm({ nombre: c.nombre, descripcion: c.descripcion || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const eliminar = async (c) => {
    if (!window.confirm(`¿Eliminar la categoría "${c.nombre}"?`)) return;
    try {
      await api.delete(`/v1/categorias/${c.id}`);
      setAviso({ tipo: "success", texto: "Categoría eliminada." });
      cargar();
    } catch (err) {
      setAviso({ tipo: "danger", texto: mensajeError(err) });
    }
  };

  const columnas = ["ID", "Nombre", "Descripción", "Acciones"];

  const filas = categorias.map((c) => ({
    key: c.id,
    celdas: [
      c.id,
      c.nombre,
      c.descripcion || "Sin descripción",
      (
        <div className="flex gap-2 justify-end">
          <button
            onClick={() => editar(c)}
            className="px-4 py-2 rounded bg-[#1a1a1a] border border-[#39FF14] text-[#39FF14] text-xs font-bold hover:bg-[#39FF14] hover:text-black transition-all"
          >
            Editar
          </button>
          <button
            onClick={() => eliminar(c)}
            className="px-4 py-2 rounded bg-[#1a1a1a] border border-[#ff4444] text-[#ff4444] text-xs font-bold hover:bg-[#ff4444] hover:text-white transition-all"
          >
            Eliminar
          </button>
        </div>
      ),
    ],
  }));

  return (
    <section className="container py-4">
      <AdminNav />
      <Alerta aviso={aviso} onCerrar={() => setAviso(null)} />

      {/* Formulario en tarjeta */}
      <CardForm
        titulo={editandoId ? `Editar categoría #${editandoId}` : "Nueva categoría"}
        icono="🏷️"
        onSubmit={guardar}
      >
        <CampoForm label="Nombre (2 a 60 caracteres)" clase="md:w-1/2">
          <input
            className="w-full bg-[#1a1a1a] border border-[#333] rounded-lg px-4 py-3 text-[#e0e0e0] focus:border-[#39FF14] focus:outline-none focus:ring-2 focus:ring-[#39FF14]/20 transition-all"
            name="nombre"
            placeholder="Nombre de la categoría"
            value={form.nombre}
            onChange={cambiar}
            required
            minLength={2}
            maxLength={60}
          />
        </CampoForm>

        <CampoForm label="Descripción (opcional)" clase="md:w-1/2">
          <input
            className="w-full bg-[#1a1a1a] border border-[#333] rounded-lg px-4 py-3 text-[#e0e0e0] focus:border-[#39FF14] focus:outline-none focus:ring-2 focus:ring-[#39FF14]/20 transition-all"
            name="descripcion"
            placeholder="Descripción de la categoría..."
            value={form.descripcion}
            onChange={cambiar}
            maxLength={255}
          />
        </CampoForm>

        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            className="flex-1 bg-[#39FF14] text-black font-bold py-3 rounded-lg hover:bg-[#2ecc71] hover:shadow-[0_0_20px_rgba(57,255,20,0.5)] transition-all"
          >
            {editandoId ? "Guardar" : "Crear"}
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

      {/* Tabla de categorías con Bootstrap */}
      {cargando ? (
        <div className="text-center py-20 text-[#666]">
          Cargando categorías...
        </div>
      ) : categorias.length === 0 ? (
        <div className="text-center py-20 text-[#666]">
          No hay categorías. Crea la primera arriba.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <TablaAdmin columnas={columnas} filas={filas} />
        </div>
      )}
    </section>
  );
}
