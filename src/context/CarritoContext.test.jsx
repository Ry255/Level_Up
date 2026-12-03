import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useCarrito } from "./CarritoContext";

const LLAVE = "carrito_shop";

describe("CarritoContext", () => {
  beforeEach(() => {
    localStorage.removeItem(LLAVE);
    vi.clearAllMocks();
  });

  afterEach(() => {
    localStorage.removeItem(LLAVE);
  });

  it("debe iniciar con carrito vacío", () => {
    const { result } = renderHook(() => useCarrito());

    expect(result.current.carrito).toEqual([]);
    expect(result.current.totalItems).toBe(0);
    expect(result.current.totalPrecio).toBe(0);
  });

  it("debe agregar un producto al carrito", () => {
    const producto = { id: 1, nombre: "Carcassonne", precio: 24990, cantidad: 1 };

    const { result } = renderHook(() => useCarrito());

    act(() => {
      result.current.agregarProducto(producto);
    });

    expect(result.current.carrito).toHaveLength(1);
    expect(result.current.carrito[0].nombre).toBe("Carcassonne");
    expect(result.current.totalItems).toBe(1);
    expect(result.current.totalPrecio).toBe(24990);
  });

  it("debe aumentar cantidad si el producto ya existe", () => {
    const producto = { id: 1, nombre: "Carcassonne", precio: 24990, cantidad: 1 };

    const { result } = renderHook(() => useCarrito());

    act(() => {
      result.current.agregarProducto(producto);
      result.current.agregarProducto(producto);
    });

    expect(result.current.carrito).toHaveLength(1);
    expect(result.current.carrito[0].cantidad).toBe(2);
    expect(result.current.totalItems).toBe(2);
  });

  it("debe quitar un producto del carrito", () => {
    const producto = { id: 1, nombre: "Carcassonne", precio: 24990, cantidad: 1 };

    const { result } = renderHook(() => useCarrito());

    act(() => {
      result.current.agregarProducto(producto);
      result.current.quitarProducto(1);
    });

    expect(result.current.carrito).toHaveLength(0);
  });

  it("debe cambiar la cantidad de un producto", () => {
    const producto = { id: 1, nombre: "Carcassonne", precio: 10000, cantidad: 1 };

    const { result } = renderHook(() => useCarrito());

    act(() => {
      result.current.agregarProducto(producto);
      result.current.cambiarCantidad(1, 2); // +2
    });

    expect(result.current.carrito[0].cantidad).toBe(3);
  });

  it("debe eliminar producto cuando cantidad llega a 0", () => {
    const producto = { id: 1, nombre: "Carcassonne", precio: 10000, cantidad: 1 };

    const { result } = renderHook(() => useCarrito());

    act(() => {
      result.current.agregarProducto(producto);
      result.current.cambiarCantidad(1, -1); // -1 -> queda 0
    });

    expect(result.current.carrito).toHaveLength(0);
  });

  it("debe vaciar el carrito completamente", () => {
    const producto1 = { id: 1, nombre: "Producto 1", precio: 10000, cantidad: 2 };
    const producto2 = { id: 2, nombre: "Producto 2", precio: 20000, cantidad: 1 };

    const { result } = renderHook(() => useCarrito());

    act(() => {
      result.current.agregarProducto(producto1);
      result.current.agregarProducto(producto2);
      result.current.vaciarCarrito();
    });

    expect(result.current.carrito).toHaveLength(0);
    expect(result.current.totalItems).toBe(0);
    expect(result.current.totalPrecio).toBe(0);
  });

  it("debe persistir el carrito en localStorage", () => {
    const producto = { id: 1, nombre: "Carcassonne", precio: 24990, cantidad: 1 };

    const { result } = renderHook(() => useCarrito());

    act(() => {
      result.current.agregarProducto(producto);
    });

    const guardado = localStorage.getItem(LLAVE);
    expect(guardado).not.toBeNull();
    const parsed = JSON.parse(guardado!);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].nombre).toBe("Carcassonne");
  });
});
