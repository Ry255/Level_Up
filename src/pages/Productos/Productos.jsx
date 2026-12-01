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
      <div className="text-center mt-5">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
        <h4 className="mt-3">Cargando productos...</h4>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-danger text-center mt-5" role="alert">
        {error}
      </div>
    );
  }

  return (
    <section id="prueba">
      {busqueda && (
        <h3 className="text-center mt-3">
          Resultados para: <span className="text-success">"{busqueda}"</span>
        </h3>
      )}
      {/* Si la lista esta vacia, mostramos un mensaje */}
      {lista.length === 0 ? (
        <h4 className="text-center mt-5 text-muted">No se encontraron productos.</h4>
      ) : (
        <ContenedorProductos productos={lista} />
      )}
    </section>
  );
}