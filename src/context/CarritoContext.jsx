import { createContext, useContext, useEffect, useState } from "react";

const LLAVE = "carrito_shop";
const CarritoContext = createContext();

export function CarritoProvider({ children }) {
  const [carrito, setCarrito] = useState(() => {
    const guardado = localStorage.getItem(LLAVE);
    return guardado ? JSON.parse(guardado) : [];
  });

  useEffect(() => {
    localStorage.setItem(LLAVE, JSON.stringify(carrito));
  }, [carrito]);

  const agregarProducto = (producto) => {
    setCarrito((prev) => {
      // Usamos el ID como identificador principal, si no existe, usamos el código
      const identificador = producto.id || producto.codigo;
      
      const existente = prev.find((p) => (p.id || p.codigo) === identificador);
      
      if (existente) {
        return prev.map((p) =>
          (p.id || p.codigo) === identificador ? { ...p, cantidad: p.cantidad + 1 } : p
        );
      }
      // Guardamos el producto entero (que ahora incluirá el ID de la BD)
      return [...prev, { ...producto, cantidad: 1 }];
    });
  };

  const quitarProducto = (identificador) => {
    setCarrito((prev) => prev.filter((p) => (p.id || p.codigo) !== identificador));
  };

  const cambiarCantidad = (identificador, delta) => {
    setCarrito((prev) => {
      const actualizado = prev.map((p) =>
        (p.id || p.codigo) === identificador ? { ...p, cantidad: p.cantidad + delta } : p
      );
      return actualizado.filter((p) => p.cantidad > 0);
    });
  };

  // Renombramos a vaciarCarrito para que coincida con el botón de pagar
  const vaciarCarrito = () => setCarrito([]);

  const totalItems = carrito.reduce((acc, p) => acc + p.cantidad, 0);

  const totalPrecio = carrito.reduce(
    (acc, p) => acc + p.precio * p.cantidad,
    0
  );

  return (
    <CarritoContext.Provider
      value={{
        carrito,
        agregarProducto,
        quitarProducto,
        cambiarCantidad,
        vaciarCarrito, // <-- Nombre actualizado
        totalItems,
        totalPrecio,
      }}
    >
      {children}
    </CarritoContext.Provider>
  );
}

export const useCarrito = () => useContext(CarritoContext);