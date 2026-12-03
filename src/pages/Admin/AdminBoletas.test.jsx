import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AdminBoletas from "./AdminBoletas";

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
}));

// Mock de useAuth
vi.mock("../../context/AuthContext", () => ({
  useAuth: () => ({ usuario: { rol: "ADMINISTRADOR" } }),
}));

import { useAdminApi } from "./adminApi";

describe("AdminBoletas", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("debe listar boletas al cargar", async () => {
    const api = useAdminApi();
    api.get.mockResolvedValue({
      data: [
        {
          id: 1,
          fecha: "2026-01-15T10:00:00",
          usuarioEmail: "cliente@test.com",
          subtotal: 50000,
          descuento: 0,
          total: 50000,
          estado: "EMITIDA",
        },
      ],
    });

    render(<AdminBoletas />);

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith("/v1/boletas");
    });

    await waitFor(() => {
      expect(screen.getByText("Boleta #1")).toBeInTheDocument();
    });
  });

  it("debe mostrar detalles de una boleta", async () => {
    const api = useAdminApi();
    api.get
      .mockResolvedValueOnce({ data: [] }) // listar boletas
      .mockResolvedValueOnce({ data: [{ productoNombre: "Carcassonne", cantidad: 2, precioUnitario: 24990, subtotal: 49980, id: 1 }] }); // detalles

    render(<AdminBoletas />);

    await waitFor(() => {
      expect(screen.getByText("Detalle")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Detalle"));

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith("/v1/boletas/1/detalles");
    });

    await waitFor(() => {
      expect(screen.getByText("Carcassonne")).toBeInTheDocument();
    });
  });

  it("debe marcar boleta como entregada", async () => {
    const api = useAdminApi();
    api.get.mockResolvedValue({
      data: [{ id: 1, estado: "EMITIDA", usuarioEmail: "c@test.com", fecha: "2026-01-15", subtotal: 50000, descuento: 0, total: 50000 }],
    });
    api.put.mockResolvedValue({});

    render(<AdminBoletas />);

    await waitFor(() => {
      expect(screen.getByText("Entregar")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Entregar"));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith("/v1/boletas/1", { estado: "ENTREGADA" });
    });
  });

  it("debe anular una boleta", async () => {
    const api = useAdminApi();
    api.get.mockResolvedValue({
      data: [{ id: 1, estado: "EMITIDA", usuarioEmail: "c@test.com", fecha: "2026-01-15", subtotal: 50000, descuento: 0, total: 50000 }],
    });
    api.delete.mockResolvedValue({});

    render(<AdminBoletas />);

    await waitFor(() => {
      expect(screen.getByText("Anular")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Anular"));

    // Confirmar el dialog
    vi.spyOn(window, "confirm").mockReturnValue(true);

    fireEvent.click(screen.getByText("Anular"));

    await waitFor(() => {
      expect(api.delete).toHaveBeenCalledWith("/v1/boletas/1");
    });
  });

  it("debe mostrar error al listar boletas", async () => {
    const api = useAdminApi();
    api.get.mockRejectedValue({
      response: { data: { message: "Error de servidor" } },
    });

    render(<AdminBoletas />);

    await waitFor(() => {
      expect(screen.getByText(/Error de servidor|Error/)).toBeInTheDocument();
    });
  });
});
