// frontend/src/components/Layout.jsx
import { useEffect, useState } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { LogOut, LogIn, ShoppingBag } from "lucide-react";
import Sidebar from "./Sidebar";
import {
  obtenerUsuarioActual,
  obtenerCantidadCarritoUsuario,
} from "../utils/carrito";

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [usuario, setUsuario] = useState(() => obtenerUsuarioActual());
  const [cantidadCarrito, setCantidadCarrito] = useState(() =>
    obtenerCantidadCarritoUsuario()
  );

  useEffect(() => {
    const sync = () => {
      setUsuario(obtenerUsuarioActual());
      setCantidadCarrito(obtenerCantidadCarritoUsuario());
    };

    sync();
    window.addEventListener("sesion-actualizada", sync);
    window.addEventListener("carrito-actualizado", sync);
    window.addEventListener("storage", sync);

    return () => {
      window.removeEventListener("sesion-actualizada", sync);
      window.removeEventListener("carrito-actualizado", sync);
      window.removeEventListener("storage", sync);
    };
  }, [location.pathname]);

  const handleCerrarSesion = () => {
    localStorage.removeItem("usuario_murcielago");
    localStorage.removeItem("modo_murcielago");
    window.dispatchEvent(new Event("sesion-actualizada"));
    window.dispatchEvent(new Event("carrito-actualizado"));
    navigate("/login", { replace: true });
  };

  const nombreUsuario = usuario
    ? [usuario.NOMBRE_USU, usuario.APELLIDO_USU]
        .filter(Boolean)
        .join(" ")
        .trim() ||
      usuario.USERNAME_USU ||
      usuario.EMAIL_USU
    : "";

  return (
    <div
      className="w-100 min-vh-100 overflow-x-hidden p-2 p-sm-3 p-md-4 d-flex flex-column"
      style={{ backgroundColor: "#171717", color: "#F2F0EA" }}
    >
      <div
        className="flex-grow-1 w-100 d-flex flex-column flex-md-row gap-3 gap-md-4 p-3 p-md-4"
        style={{
          backgroundColor: "#1C1C1C",
          border: "1px solid #2C2C2C",
          borderRadius: "18px",
        }}
      >
        <Sidebar />

        <div className="flex-grow-1 d-flex flex-column min-w-0 gap-3">
          <header
            className="px-3 px-md-4 py-3 d-flex flex-wrap align-items-center justify-content-between gap-2"
            style={{
              backgroundColor: "#242424",
              border: "1px solid #303030",
              borderRadius: "14px",
            }}
          >
            <div className="min-w-0">
              <span className="fw-bold" style={{ color: "#F2F0EA" }}>
                Murciélago
              </span>
              <span
                className="d-block d-sm-inline ms-sm-2 small"
                style={{ color: "#8C8C8C" }}
              >
                Sistema de Venta y Recomendación de Libros
              </span>
            </div>

            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn btn-sm btn-murcielago-ghost d-flex align-items-center gap-1 flex-shrink-0"
                onClick={() => navigate("/pedidos")}
                title="Ir a pedidos y carrito"
              >
                <ShoppingBag size={15} />
                <span>Carrito</span>
                {cantidadCarrito > 0 && (
                  <span
                    className="badge ms-1"
                    style={{ backgroundColor: "#E85D4A", color: "#F2F0EA" }}
                  >
                    {cantidadCarrito}
                  </span>
                )}
              </button>

              {usuario ? (
                <>
                  <span
                    className="small d-none d-lg-inline px-2 py-1"
                    style={{
                      color: "#C8C5BC",
                      backgroundColor: "#1C1C1C",
                      borderRadius: "8px",
                      border: "1px solid #303030",
                    }}
                  >
                    {nombreUsuario}
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm btn-murcielago-ghost d-flex align-items-center gap-1 flex-shrink-0"
                    onClick={handleCerrarSesion}
                  >
                    <LogOut size={15} />
                    <span>Salir</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm btn-murcielago d-flex align-items-center gap-1 flex-shrink-0"
                  onClick={() => navigate("/login")}
                >
                  <LogIn size={15} />
                  <span>Login</span>
                </button>
              )}
            </div>
          </header>

          <main className="flex-grow-1 min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}