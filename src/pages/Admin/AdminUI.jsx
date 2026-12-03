import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

/** Barra de navegación del panel de administración (pestañas estilo imagen). */
export function AdminNav() {
  const { usuario } = useAuth();
  const esAdmin = usuario?.rol?.includes("ADMINISTRADOR");
  const esVendedor = usuario?.rol?.includes("VENDEDOR");
  const location = useLocation();

  const rutaActiva = (ruta) => location.pathname === ruta;

  const clase = (ruta) =>
    `px-4 py-3 rounded-lg text-lg font-medium transition-all duration-200 ${
      rutaActiva(ruta)
        ? "bg-[#39FF14] text-black shadow-[0_0_15px_rgba(57,255,20,0.4)]"
        : "text-[#e0e0e0] hover:text-[#39FF14] hover:bg-[#1a1a1a] border border-[#333]"
    }`;

  return (
    <div className="admin-nav-container mb-5">
      <h2 className="mb-4 text-3xl font-bold">
        Administración <span className="text-[#39FF14]">Level UP</span>
      </h2>

      <div className="flex flex-wrap gap-2 justify-center">
        {esAdmin && (
          <>
            <Link to="/admin/productos" className={clase("/admin/productos")}>
              📦 Gestión Productos
            </Link>
            <Link to="/admin/categorias" className={clase("/admin/categorias")}>
              🏷️ Gestión Categorías
            </Link>
            <Link to="/admin/usuarios" className={clase("/admin/usuarios")}>
              👥 Gestión Usuarios
            </Link>
          </>
        )}
        {(esVendedor || esAdmin) && (
          <Link to="/admin/boletas" className={clase("/admin/boletas")}>
            🧾 Órdenes (Ventas)
          </Link>
        )}
      </div>
    </div>
  );
}

/** Mensaje de éxito o error. aviso = { tipo: "success" | "danger" | "warning", texto } */
export function Alerta({ aviso, onCerrar }) {
  if (!aviso) return null;

  const colores = {
    success: "bg-[#1a2a1a] border-l-4 border-[#39FF14] text-[#6bff6b]",
    danger: "bg-[#2a1a1a] border-l-4 border-[#ff4444] text-[#ff6b6b]",
    warning: "bg-[#2a2a1a] border-l-4 border-[#ffcc00] text-[#ffd966]",
  };

  return (
    <div
      className={`p-4 rounded-lg flex items-start justify-between gap-4 mb-6 border shadow-lg ${colores[aviso.tipo] || colores.danger} animate-slideIn`}
      role="alert"
    >
      <span className="text-sm leading-relaxed">{aviso.texto}</span>
      {onCerrar && (
        <button
          type="button"
          className="text-lg opacity-60 hover:opacity-100 transition-opacity"
          aria-label="Cerrar"
          onClick={onCerrar}
        >
          ✕
        </button>
      )}
    </div>
  );
}

/** Alerta especial para errores de token (estilo imagen 3) */
export function AlertaToken({ mensaje }) {
  if (!mensaje) return null;
  return (
    <div
      className="p-4 rounded-lg bg-gradient-to-r from-[#ff6b6b] to-[#ee5253] text-white mb-6 shadow-lg animate-slideIn border border-[#ff4444]"
      role="alert"
    >
      <span className="font-semibold">{mensaje}</span>
    </div>
  );
}

/** Tarjeta de formulario admin */
export function CardForm({ titulo, icono, onSubmit, children }) {
  return (
    <section className="max-w-6xl mx-auto">
      <div className="bg-[#141414] border border-[#333] rounded-2xl p-8 shadow-2xl mb-8">
        <div className="flex items-center gap-3 mb-6">
          <span className="text-2xl">{icono}</span>
          <h2 className="text-2xl font-bold text-[#39FF14]">{titulo}</h2>
        </div>
        <form className="space-y-6" onSubmit={onSubmit}>
          {children}
        </form>
      </div>
    </section>
  );
}

/** Campo de formulario estilizado */
export function CampoForm({ label, children, clase = "w-full" }) {
  return (
    <div className={`flex flex-col gap-2 ${clase}`}>
      <label className="text-sm font-medium text-[#b0b0b0]">{label}</label>
      {children}
    </div>
  );
}

/** Tabla admin estilizada con Bootstrap */
export function TablaAdmin({ columnas, filas }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-[#0a0a0a] text-[#39FF14] font-bold text-sm uppercase tracking-wider">
            {columnas.map((col) => (
              <th key={col} className="px-4 py-3 border-b border-[#222]">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#222]">
          {filas.map((fila) => (
            <tr key={fila.key} className="hover:bg-[#1a1a1a] transition-colors">
              {fila.celdas.map((celda, i) => (
                <td key={i} className="px-4 py-3 text-[#e0e0e0] border-b border-[#222]">
                  {celda}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Badge de estado */
export function BadgeEstado({ estado }) {
  const colores = {
    EMITIDA: "bg-[#ffcc00] text-black",
    ENTREGADA: "bg-[#39FF14] text-black",
    ANULADA: "bg-[#ff4444] text-white",
    Activo: "bg-[#39FF14] text-black",
    "De baja": "bg-[#ff4444] text-white",
  };
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-bold ${colores[estado] || "bg-[#666] text-white"}`}>
      {estado}
    </span>
  );
}

/** Badge de rol */
export function BadgeRol({ rol }) {
  const colores = {
    ADMINISTRADOR: "text-[#ff4444]",
    VENDEDOR: "text-[#ffcc00]",
    CLIENTE: "text-[#39FF14]",
  };
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-bold ${colores[rol] || "text-[#666]"}`}>
      {rol}
    </span>
  );
}
