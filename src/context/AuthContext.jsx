import { createContext, useContext, useState } from "react";
import axios from "axios";
import { jwtDecode } from "jwt-decode";

const AuthContext = createContext();

const API_URL = "http://localhost:8080";

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const decoded = jwtDecode(token);
        return { 
          email: decoded.sub, 
          rol: decoded.rol, 
          nombre: decoded.nombre || decoded.sub.split("@")[0], 
          token 
        };
      } catch (error) {
        console.error("Token inválido", error);
        localStorage.removeItem("token");
        return null;
      }
    }
    return null;
  });

  const registrar = async ({ nombre, email, password }) => {
    if (nombre.length < 4) return { ok: false, mensaje: "El nombre debe tener al menos 4 caracteres" };
    
    const emailValido = email.endsWith("@gmail.com") || email.endsWith("@duocuc.cl") || email.endsWith("@profesor.duocuc.cl");
    if (!emailValido) return { ok: false, mensaje: "El correo debe ser @gmail.com, @duocuc.cl o @profesor.duocuc.cl" };
    
    if (password.length < 4) return { ok: false, mensaje: "La contraseña debe tener al menos 4 caracteres" };

    try {
      await axios.post(`${API_URL}/v1/auth/registro`, {
        nombre: nombre,
        email: email,
        password: password
      });
      return { ok: true, mensaje: "Usuario registrado con éxito" };
    } catch (error) {
      return { 
        ok: false, 
        mensaje: (error.response?.data?.mensaje ?? error.response?.data?.message) || "Error al registrar usuario" 
      };
    }
  };

  const login = async (email, password) => {
    try {
      const response = await axios.post(`${API_URL}/v1/auth/login`, {
        email: email,
        password: password
      });

      const { token } = response.data; 
      const decoded = jwtDecode(token);
      
      const usuarioLogueado = {
        email: decoded.sub,
        rol: decoded.rol,
        nombre: decoded.nombre || email.split("@")[0],
        token: token
      };

      setUsuario(usuarioLogueado);
      localStorage.setItem("token", token); 

      let mensajeBienvenida = `Bienvenido ${usuarioLogueado.nombre}`;
      if (email.includes("@duocuc.cl") || email.includes("@profesor.duocuc.cl")) {
        mensajeBienvenida = `¡Bienvenido ${usuarioLogueado.nombre}! Recuerda que tienes 20% de descuento en tus compras`;
      }

      return { ok: true, mensaje: mensajeBienvenida };
    } catch (error) {
      return { 
        ok: false, 
        mensaje: (error.response?.data?.mensaje ?? error.response?.data?.message) || "Usuario y/o contraseña incorrectos!" 
      };
    }
  };

  const logout = () => {
    setUsuario(null);
    localStorage.removeItem("token");
  };

  return (
    <AuthContext.Provider value={{ usuario, registrar, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
