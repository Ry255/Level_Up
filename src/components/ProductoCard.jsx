import { useCarrito } from "../context/CarritoContext";

export default function ProductoCard({ producto }) {
  const { agregarProducto } = useCarrito();

  const precioFormateado = producto.precio.toLocaleString("es-CL");
  const categoriaNombre = producto.categoriaNombre || producto.categoria || "Sin categoría";

  return (
    <div className="card hover:shadow-[0_0_25px_rgba(57,255,20,0.2)] border-[#333]">
      <img
        src={producto.imagen || "https://via.placeholder.com/200x200?text=Sin+imagen"}
        alt={producto.nombre}
        className="w-full h-48 object-cover rounded-t-lg border-b border-[#222]"
      />
      <div className="p-4">
        <h1 className="text-xl font-bold text-[#e0e0e0] mb-1">{producto.nombre}</h1>
        <p className="text-[#b0b0b0] text-sm mb-3">{categoriaNombre}</p>
        <div className="flex justify-between items-center mb-3">
          <span className="text-2xl font-black text-[#39FF14]">${precioFormateado}</span>
          <span className="text-xs px-2 py-1 rounded bg-[#1a1a1a] border border-[#39FF14]/30 text-[#39FF14]">
            Stock: {producto.stock}
          </span>
        </div>
        <button
          className="w-full bg-[#39FF14] text-black font-bold py-3 rounded-lg hover:bg-[#2ecc71] hover:shadow-[0_0_15px_rgba(57,255,20,0.4)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={() => agregarProducto(producto)}
          disabled={producto.stock <= 0}
        >
          {producto.stock <= 0 ? "Sin stock" : "Agregar al carrito 🛒"}
        </button>
      </div>
    </div>
  );
}
