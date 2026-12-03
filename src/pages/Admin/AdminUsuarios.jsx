import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useAdminApi, mensajeError } from "./adminApi";
import { AdminNav, Alerta, CardForm, CampoForm, TablaAdmin, BadgeRol } from "./AdminUI";

const ROLES = ["ADMINISTRADOR", "VENDEDOR", "CLIENTE"];
const VACIO = { nombre: "", email: "", password: "", rol: "CLIENTE" };

export default function AdminUsuarios() {
  const api = useAdminApi();
  const { usuario } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [editandoId, setEditandoId] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [aviso, setAviso] = useState(null);

  const cargar = useCallback(async () => {
    try {
      const respuesta = await api.get("/v1/usuarios");
      setUsuarios(respuesta.data);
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
    try {
      if (editandoId) {
        await api.put(`/v1/usuarios/${editandoId}`, {
          nombre: form.nombre.trim(),
          email: form.email.trim(),
          rol: form.rol,
        });
        setAviso({ tipo: "success", texto: "Usuario actualizado." });
      } else {
        await api.post("/v1/usuarios", {
          nombre: form.nombre.trim(),
          email: form.email.trim(),
          password: form.password,
          rol: form.rol,
        });
        setAviso({ tipo: "success", texto: "Usuario creado." });
      }
      cancelar();
      cargar();
    } catch (err) {
      setAviso({ tipo: "danger", texto: mensajeError(err) });
    }
  };

  const editar = (u) => {
    setEditandoId(u.id);
    setForm({ nombre: u.nombre, email: u.email, password: "", rol: u.rol });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const darDeBaja = async (u) => {
    if (!window.confirm(`¿Dar de baja a ${u.email}? Ya no podrá iniciar sesión.`)) return;
    try {
      await api.delete(`/v1/usuarios/${u.id}`);
      setAviso({ tipo: "success", texto: "Usuario dado de baja." });
      cargar();
    } catch (err) {
      setAviso({ tipo: "danger", texto: mensajeError(err) });
    }
  };

  const columnas = ["ID", "Nombre", "Correo", "Rol", "Duoc", "Estado", "Acciones"];

  const filas = usuarios.map((u) => {
    const esYo = u.email === usuario?.email;
    return {
      key: u.id,
      celdas: [
        u.id,
        u.nombre,
        u.email,
        <BadgeRol rol={u.rol} />,
        u.esDuoc ? "🎓 Sí" : "No",
        (
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${u.activo ? "bg-[#39FF14] text-black" : "bg-[#ff4444] text-white"}`}>
            {u.activo ? "Activo" : "De baja"}
          </span>
        ),
        (
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => editar(u)}
              className="px-4 py-2 rounded bg-[#1a1a1a] border border-[#39FF14] text-[#39FF14] text-xs font-bold hover:bg-[#39FF14] hover:text-black transition-all"
            >
              Editar / rol
            </button>
            <button
              onClick={() => darDeBaja(u)}
              disabled={esYo || !u.activo}
              className={`px-4 py-2 rounded bg-[#1a1a1a] border border-[#ff4444] text-[#ff4444] text-xs font-bold ${esYo || !u.activo ? "opacity-50 cursor-not-allowed" : "hover:bg-[#ff4444] hover:text-white transition-all"}`}
              title={esYo ? "No puedes darte de baja a ti mismo" : ""}
            >
              Dar de baja
            </button>
          </div>
        ),
      ],
    };
  });

  return (
    <section className="container py-4">
      <AdminNav />
      <Alerta aviso={aviso} onCerrar={() => setAviso(null)} />

      {/* Formulario en tarjeta */}
      <CardForm
        titulo={editandoId ? `Editar usuario #${editandoId}` : "Nuevo usuario"}
        icono="👤"
        onSubmit={guardar}
      >
        <CampoForm label="Nombre (mín. 4)" clase="md:w-1/4">
          <input
            className="w-full bg-[#1a1a1a] border border-[#333] rounded-lg px-4 py-3 text-[#e0e0e0] focus:border-[#39FF14] focus:outline-none focus:ring-2 focus:ring-[#39FF14]/20 transition-all"
            name="nombre"
            placeholder="Nombre completo"
            value={form.nombre}
            onChange={cambiar}
            required
            minLength={4}
            maxLength={80}
          />
        </CampoForm>

        <CampoForm label="Correo" clase="md:w-1/3">
          <input
            className="w-full bg-[#1a1a1a] border border-[#333] rounded-lg px-4 py-3 text-[#e0e0e0] focus:border-[#39FF14] focus:outline-none focus:ring-2 focus:ring-[#39FF14]/20 transition-all"
            type="email"
            name="email"
            placeholder="correo@ejemplo.com"
            value={form.email}
            onChange={cambiar}
            required
            maxLength={120}
          />
        </CampoForm>

        {!editandoId && (
          <CampoForm label="Contraseña" clase="md:w-1/6">
            <input
              className="w-full bg-[#1a1a1a] border border-[#333] rounded-lg px-4 py-3 text-[#e0e0e0] focus:border-[#39FF14] focus:outline-none focus:ring-2 focus:ring-[#39FF14]/20 transition-all"
              type="password"
              name="password"
              placeholder="Contraseña"
              value={form.password}
              onChange={cambiar}
              required
              minLength={4}
              maxLength={72}
            />
          </CampoForm>
        )}

        <CampoForm label="Rol" clase="md:w-1/6">
          <select
            className="w-full bg-[#1a1a1a] border border-[#333] rounded-lg px-4 py-3 text-[#e0e0e0] focus:border-[#39FF14] focus:outline-none focus:ring-2 focus:ring-[#39FF14]/20 transition-all"
            name="rol"
            value={form.rol}
            onChange={cambiar}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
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
              X
            </button>
          )}
        </div>
      </CardForm>

      {/* Tabla de usuarios con Bootstrap */}
      {cargando ? (
        <div className="text-center py-20 text-[#666]">
          Cargando usuarios...
        </div>
      ) : (
        <div className="overflow-x-auto">
          <TablaAdmin columnas={columnas} filas={filas} />
        </div>
      )}

      <div className="mt-6 max-w-2xl mx-auto p-4 rounded-lg bg-[#1a1a1a] border border-[#333] text-[#b0b0b0] text-sm">
        Correos permitidos: @gmail.com, @duocuc.cl o @profesor.duocuc.cl. Los correos Duoc reciben 20% de descuento.
      </div>
    </section>
  );
}
