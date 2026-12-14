// frontend/src/components/Layout.jsx
import { useEffect, useState } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { LogOut, LogIn } from "lucide-react";
import Sidebar from "./Sidebar";

function obtenerUsuarioActivo() {
  if (localStorage.getItem("modo_murcielago") === "invitado") return null;
  const raw = localStorage.getItem("usuario_murcielago");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [usuario, setUsuario] = useState(obtenerUsuarioActivo);

  useEffect(() => {
    const sync = () => setUsuario(obtenerUsuarioActivo());
    sync();
    window.addEventListener("sesion-actualizada", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("sesion-actualizada", sync);
      window.removeEventListener("storage", sync);
    };
  }, [location.pathname]);

  const handleCerrarSesion = () => {
    localStorage.removeItem("usuario_murcielago");
    localStorage.removeItem("modo_murcielago");
    window.dispatchEvent(new Event("sesion-actualizada"));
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

            {usuario ? (
              <div className="d-flex align-items-center gap-2">
                <span className="small" style={{ color: "#8C8C8C" }}>
                  {nombreUsuario}
                </span>
                <button
                  type="button"
                  className="btn btn-sm d-flex align-items-center gap-1 flex-shrink-0"
                  style={{
                    backgroundColor: "#2E2E2E",
                    borderColor: "#444444",
                    color: "#F2F0EA",
                    borderRadius: "8px",
                  }}
                  onClick={handleCerrarSesion}
                >
                  <LogOut size={15} />
                  <span>Salir</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-sm d-flex align-items-center gap-1 flex-shrink-0"
                style={{
                  backgroundColor: "#E85D4A",
                  borderColor: "#E85D4A",
                  color: "#F2F0EA",
                  borderRadius: "8px",
                }}
                onClick={() => navigate("/login")}
              >
                <LogIn size={15} />
                <span>Login</span>
              </button>
            )}
          </header>

          <main className="flex-grow-1 min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
