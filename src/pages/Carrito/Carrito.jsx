import { useState } from "react";
import { useCarrito } from "../../context/CarritoContext";
import { useAuth } from "../../context/AuthContext";
import axios from "axios";
import { useNavigate } from "react-router-dom";

export default function Carrito() {
  const { carrito, cambiarCantidad, quitarProducto, totalPrecio, vaciarCarrito } = useCarrito();
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const [procesando, setProcesando] = useState(false);

  const formatearPrecio = (numero) => numero.toLocaleString("es-CL");

  const handleComprar = async () => {
    if (carrito.length === 0) return alert("El carrito está vacío");
    
    if (!usuario) {
      alert("Debes iniciar sesión para comprar");
      return navigate("/login");
    }

    setProcesando(true);

    try {
      const items = carrito.map((prod) => ({
        productoId: prod.id,
        cantidad: prod.cantidad
      }));

      const response = await axios.post(
        "http://localhost:8080/v1/boletas", 
        { items },
        {
          headers: {
            Authorization: `Bearer ${usuario.token}`
          }
        }
      );

      alert(`¡Compra exitosa! Boleta N° ${response.data.id || 'generada'}`);
      vaciarCarrito();
      navigate("/");
      
    } catch (error) {
      console.error(error);
      const mensajeError = error.response?.data?.mensaje || "Error al procesar la compra. Revisa el stock.";
      alert(mensajeError);
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="container mt-4">
      <h2>Resumen del carrito</h2>

      <table className="table table-dark table-striped">
        <thead>
          <tr>
            <th>Producto</th>
            <th>Categoría</th>
            <th>Precio unitario</th>
            <th>Cantidad</th>
            <th>Subtotal</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {carrito.length === 0 ? (
            <tr>
              <td colSpan="6" className="text-center">
                El carrito está vacío
              </td>
            </tr>
          ) : (
            carrito.map((producto) => {
              const subtotal = producto.precio * producto.cantidad;
              return (
                <tr key={producto.codigo || producto.id}>
                  <td>{producto.nombre}</td>
                  <td>{producto.categoria?.nombre || producto.categoria}</td>
                  <td>${formatearPrecio(producto.precio)}</td>
                  <td>
                    <div className="d-flex align-items-center justify-content-center gap-2">
                      <button
                        className="btn btn-sm btn-outline-light"
                        onClick={() => cambiarCantidad(producto.codigo || producto.id, -1)}
                      >
                        -
                      </button>
                      <span>{producto.cantidad}</span>
                      <button
                        className="btn btn-sm btn-outline-light"
                        onClick={() => cambiarCantidad(producto.codigo || producto.id, 1)}
                      >
                        +
                      </button>
                    </div>
                  </td>
                  <td>${formatearPrecio(subtotal)}</td>
                  <td>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => quitarProducto(producto.codigo || producto.id)}
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      <div className="d-flex justify-content-between align-items-center mt-4">
        <h4>Total: ${formatearPrecio(totalPrecio)}</h4>
        
        {/* 5. Botón de Pagar */}
        <button 
          className="btn btn-success btn-lg" 
          onClick={handleComprar}
          disabled={carrito.length === 0 || procesando}
        >
          {procesando ? "Procesando compra..." : "Pagar y Emitir Boleta"}
        </button>
      </div>
    </div>
  );
}