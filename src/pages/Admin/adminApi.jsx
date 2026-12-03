import axios from "axios";

const API_URL = "http://localhost:8080";

/** Crea una instancia de axios con la URL del backend y el token JWT en cada petición. */
export function useAdminApi() {
  const api = axios.create({
    baseURL: API_URL,
    headers: {
      "Content-Type": "application/json",
    },
  });

  // Adjunta el token JWT (Bearer) a cada petición para que el backend lo valide.
  api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  return api;
}

/** Extrae un mensaje de error legible de la respuesta del backend (o de axios).
 *  El backend responde con { ..., message: "..." }; el frontend lee mensaje ?? message. */
export function mensajeError(err) {
  if (!err) return "Error inesperado";
  const backendMsg =
    err.response?.data?.mensaje ??
    err.response?.data?.message ??
    err.response?.data?.error;
  if (backendMsg) return backendMsg;
  if (err.message) return err.message;
  return "Error inesperado al comunicarse con el servidor.";
}

/** Formatea un número como pesos chilenos (CLP). */
export function formatoCLP(numero) {
  if (numero == null) return "$0";
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(numero);
}
