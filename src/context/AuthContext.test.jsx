import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useAuth } from "./AuthContext";

// Mock de axios
vi.mock("axios", () => ({
  default: {
    post: vi.fn(),
  },
}));

// Mock de jwt-decode
vi.mock("jwt-decode", () => ({
  default: vi.fn(() => ({
    sub: "usuario@test.com",
    rol: "CLIENTE",
    nombre: "Usuario Test",
  })),
}));

import axios from "axios";

describe("AuthContext", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("debe iniciar sesión y guardar el token", async () => {
    const mockResponse = {
      data: { token: "fake-jwt-token" },
    };
    vi.mocked(axios.post).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      const resultado = await result.current.login("usuario@test.com", "1234");
      expect(resultado.ok).toBe(true);
    });

    expect(axios.post).toHaveBeenCalledWith(
      "http://localhost:8080/v1/auth/login",
      { email: "usuario@test.com", password: "1234" },
      expect.any(Object)
    );
    expect(localStorage.getItem("token")).toBe("fake-jwt-token");
  });

  it("debe retornar ok:false cuando el login falla", async () => {
    vi.mocked(axios.post).mockRejectedValue({
      response: { data: { message: "Credenciales incorrectas" } },
    });

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      const resultado = await result.current.login("usuario@test.com", "wrong");
      expect(resultado.ok).toBe(false);
      expect(resultado.mensaje).toBe("Credenciales incorrectas");
    });
  });

  it("debe registrar un usuario nuevo", async () => {
    vi.mocked(axios.post).mockResolvedValue({ data: {} });

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      const resultado = await result.current.registrar({
        nombre: "Juan Pérez",
        email: "juan@test.com",
        password: "1234",
      });
      expect(resultado.ok).toBe(true);
    });

    expect(axios.post).toHaveBeenCalledWith(
      "http://localhost:8080/v1/auth/registro",
      { nombre: "Juan Pérez", email: "juan@test.com", password: "1234" },
      expect.any(Object)
    );
  });

  it("debe cerrar sesión y remover el token", () => {
    localStorage.setItem("token", "fake-token");

    const { result } = renderHook(() => useAuth());

    act(() => {
      result.current.logout();
    });

    expect(localStorage.getItem("token")).toBeNull();
  });

  it("debe validar que el nombre tenga al menos 4 caracteres", async () => {
    const { result } = renderHook(() => useAuth());

    await act(async () => {
      const resultado = await result.current.registrar({
        nombre: "Jo",
        email: "juan@test.com",
        password: "1234",
      });
      expect(resultado.ok).toBe(false);
      expect(resultado.mensaje).toContain("4 caracteres");
    });

    expect(axios.post).not.toHaveBeenCalled();
  });
});
