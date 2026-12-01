import { createBrowserRouter, Navigate, Outlet } from "react-router-dom";
import Layout from "./components/Layout";
import Inicio from "./pages/Inicio/Inicio";
import Productos from "./pages/Productos/Productos";
import Login from "./pages/Login/Login";
import Registro from "./pages/Registro/Registro";
import Contacto from "./pages/Contacto/Contacto";
import Carrito from "./pages/Carrito/Carrito";
import { useAuth } from "./context/AuthContext";

const RutaProtegida = ({ rolesPermitidos }) => {
  const { usuario } = useAuth();

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  const tienePermiso = rolesPermitidos.some((rolPermitido) => 
    usuario.rol.includes(rolPermitido)
  );

  if (!tienePermiso) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <Inicio /> },
      { path: "productos", element: <Productos /> },
      { path: "login", element: <Login /> },
      { path: "registro", element: <Registro /> },
      { path: "contacto", element: <Contacto /> },
      
      { 
        element: <RutaProtegida rolesPermitidos={["CLIENTE", "ADMINISTRADOR"]} />,
        children: [
          { path: "carrito", element: <Carrito /> }
        ]
      },

      { 
        element: <RutaProtegida rolesPermitidos={["VENDEDOR", "ADMINISTRADOR"]} />,
        children: [
        ]
      },
    ],
  },
]);