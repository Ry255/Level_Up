import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import ContenedorProductos from "../../components/ContenedorProductos";

export default function Productos() {
  const [searchParams] = useSearchParams();
  const categoria = searchParams.get("categoria") || "todos";
  const busqueda = searchParams.get("buscar") || "";

  const [productosDb, setProductosDb] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchProductos = async () => {
      try {
        const response = await axios.get("http://localhost:8080/v1/productos");
        setProductosDb(response.data);
        setCargando(false);
      } catch (err) {
        console.error("Error al traer productos:", err);
        setError("No se pudieron cargar los productos. Verifica que el backend esté corriendo.");
        setCargando(false);
      }
    };

    fetchProductos();
  }, []);

  let lista = productosDb;

  if (categoria !== "todos") {
    lista = lista.filter((p) => p.categoria === categoria || p.categoria?.nombre === categoria);
  }

  if (busqueda.trim() !== "") {
    const termino = busqueda.toLowerCase();
    lista = lista.filter((p) => p.nombre.toLowerCase().includes(termino));
  }

  if (cargando) {
    return (
      <section className="container py-20">
        <div className="text-center">
          <div className="spinner-border text-[#39FF14] mb-4" role="status" style={{ width: "4rem", height: "4rem" }}>
            <span className="visually-hidden">Cargando...</span>
          </div>
          <h4 className="text-[#e0e0e0]">Cargando productos...</h4>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="container py-20">
        <div className="max-w-md mx-auto p-6 rounded-xl bg-[#2a1a1a] border border-[#ff4444]/30 text-[#ff6b6b] text-center shadow-lg">
          <h3 className="font-bold mb-2">⚠️ Error al cargar productos</h3>
          <p className="text-[#b0b0b0]">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 bg-[#39FF14] text-black px-6 py-2 rounded-lg font-bold hover:bg-[#2ecc71] transition-all"
          >
            Reintentar
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="container py-8">
      {busqueda && (
        <h3 className="text-center mb-6 text-2xl font-bold text-[#39FF14]">
          Resultados para: <span className="text-[#e0e0e0]">"{busqueda}"</span>
        </h3>
      )}
      {lista.length === 0 ? (
        <div className="text-center py-20">
          <h4 className="text-[#666] text-xl">No se encontraron productos.</h4>
        </div>
      ) : (
        <ContenedorProductos productos={lista} />
      )}
    </section>
  );
}
