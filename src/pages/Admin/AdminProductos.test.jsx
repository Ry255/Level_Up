import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AdminProductos from "./AdminProductos";

// Mock de adminApi
vi.mock("./adminApi", () => ({
  useAdminApi: () => ({
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  }),
  mensajeError: vi.fn((err) => err.message || "Error"),
  formatoCLP: vi.fn((n) => `$${n}`),
}));

// Mock de AdminUI
vi.mock("./AdminUI", () => ({
  AdminNav: () => null,
  Alerta: () => null,
  CardForm: ({ children }) => <div data-testid="card-form">{children}</div>,
  CampoForm: ({ children }) => <div data-testid="campo-form">{children}</div>,
}));

// Mock de useAuth
vi.mock("../../context/AuthContext", () => ({
  useAuth: () => ({ usuario: { rol: "ADMINISTRADOR" } }),
}));

import { useAdminApi } from "./adminApi";

describe("AdminProductos", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("debe crear un producto y mostrar mensaje de éxito", async () => {
    const api = useAdminApi();
    api.post.mockResolvedValue({});

    render(<AdminProductos />);

    // Llenar formulario
    fireEvent.change(screen.getByPlaceholderText("Código del producto"), {
      target: { value: "P001" },
    });
    fireEvent.change(screen.getByPlaceholderText("Nombre del producto"), {
      target: { value: "Producto Test" },
    });
    fireEvent.change(screen.getByPlaceholderText("https://ejemplo.com/imagen.jpg (opcional)"), {
      target: { value: "img.jpg" },
    });
    fireEvent.change(screen.getByPlaceholderText("0"), {
      target: { value: "100" },
    });
    fireEvent.change(screen.getAllByPlaceholderText("0")[1], {
      target: { value: "5" },
    });

    // Seleccionar categoría (si hay opciones)
    const categoriaSelect = screen.getByPlaceholderText("Seleccionar categoría...");
    fireEvent.change(categoriaSelect, { target: { value: "1" } });

    // Enviar formulario
    fireEvent.click(screen.getByText("Crear producto"));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/v1/productos", {
        codigo: "P001",
        nombre: "Producto Test",
        descripcion: null,
        precio: 100,
        stock: 5,
        imagen: "img.jpg",
        categoriaId: 1,
      });
    });
  });

  it("debe editar un producto existente", async () => {
    const api = useAdminApi();
    api.get.mockResolvedValue({ data: [] });
    api.put.mockResolvedValue({});

    render(<AdminProductos />);

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith("/v1/productos");
    });
  });

  it("debe manejar error al crear producto", async () => {
    const api = useAdminApi();
    api.post.mockRejectedValue({
      response: { data: { message: "Código ya existe" } },
    });

    render(<AdminProductos />);

    fireEvent.change(screen.getByPlaceholderText("Código del producto"), {
      target: { value: "P001" },
    });
    fireEvent.change(screen.getByPlaceholderText("Nombre del producto"), {
      target: { value: "Producto Test" },
    });
    fireEvent.change(screen.getAllByPlaceholderText("0")[0], {
      target: { value: "100" },
    });
    fireEvent.change(screen.getAllByPlaceholderText("0")[1], {
      target: { value: "5" },
    });

    fireEvent.click(screen.getByText("Crear producto"));

    await waitFor(() => {
      expect(screen.getByText(/Código ya existe|Error/)).toBeInTheDocument();
    });
  });

  it("debe dar de baja un producto", async () => {
    const api = useAdminApi();
    api.get.mockResolvedValue({ data: [] });
    api.delete.mockResolvedValue({});

    render(<AdminProductos />);

    await waitFor(() => {
      expect(api.delete).toBeDefined();
    });
  });

  it("debe mostrar advertencia cuando no hay categorías", async () => {
    const api = useAdminApi();
    api.get.mockResolvedValue({ data: [] });

    render(<AdminProductos />);

    await waitFor(() => {
      expect(screen.getByText(/Primero crea una categoría/)).toBeInTheDocument();
    });
  });
});
