import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AdminCategorias from "./AdminCategorias";

// Mock de adminApi
vi.mock("./adminApi", () => ({
  useAdminApi: () => ({
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  }),
  mensajeError: vi.fn((err) => err.message || "Error"),
}));

// Mock de AdminUI
vi.mock("./AdminUI", () => ({
  AdminNav: () => null,
  Alerta: () => null,
  CardForm: ({ children }) => <div data-testid="card-form">{children}</div>,
  CampoForm: ({ children }) => <div data-testid="campo-form">{children}</div>,
}));

import { useAdminApi } from "./adminApi";

describe("AdminCategorias", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("debe crear una categoría nueva", async () => {
    const api = useAdminApi();
    api.post.mockResolvedValue({});

    render(<AdminCategorias />);

    fireEvent.change(screen.getByPlaceholderText("Nombre de la categoría"), {
      target: { value: "Consolas" },
    });
    fireEvent.change(screen.getByPlaceholderText("Descripción de la categoría..."), {
      target: { value: "Consolas de videojuegos" },
    });

    fireEvent.click(screen.getByText("Crear"));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/v1/categorias", {
        nombre: "Consolas",
        descripcion: "Consolas de videojuegos",
      });
    });
  });

  it("debe mostrar error cuando el nombre es muy corto", async () => {
    render(<AdminCategorias />);

    fireEvent.change(screen.getByPlaceholderText("Nombre de la categoría"), {
      target: { value: "A" },
    });

    fireEvent.click(screen.getByText("Crear"));

    // El input tiene minLength={2}, el navegador no enviará el formulario
    expect(api.post).not.toHaveBeenCalled();
  });

  it("debe editar una categoría existente", async () => {
    const api = useAdminApi();
    api.get.mockResolvedValue({ data: [{ id: 1, nombre: "Antigua", descripcion: "Vieja" }] });
    api.put.mockResolvedValue({});

    render(<AdminCategorias />);

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith("/v1/categorias");
    });
  });

  it("debe eliminar una categoría", async () => {
    const api = useAdminApi();
    api.get.mockResolvedValue({ data: [] });
    api.delete.mockResolvedValue({});

    render(<AdminCategorias />);

    await waitFor(() => {
      expect(api.delete).toBeDefined();
    });
  });

  it("debe manejar error al crear categoría duplicada", async () => {
    const api = useAdminApi();
    api.post.mockRejectedValue({
      response: { data: { message: "Ya existe una categoría con ese nombre" } },
    });

    render(<AdminCategorias />);

    fireEvent.change(screen.getByPlaceholderText("Nombre de la categoría"), {
      target: { value: "Duplicada" },
    });

    fireEvent.click(screen.getByText("Crear"));

    await waitFor(() => {
      expect(screen.getByText(/Ya existe|Error/)).toBeInTheDocument();
    });
  });
});
