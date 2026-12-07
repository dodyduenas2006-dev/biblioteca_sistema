// src/components/Layout.jsx
import { Outlet, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import Sidebar from "./Sidebar";

export default function Layout() {
  const navigate = useNavigate();

  const handleIrLogin = () => {
    navigate("/login");
  };

  return (
    <div
      className="d-flex w-100 min-vh-100"
      style={{ backgroundColor: "#171717", color: "#F2F0EA" }}
    >
      {/* Sidebar estática */}
      <Sidebar />

      <div className="flex-grow-1 d-flex flex-column min-w-0">
        {/* Barra superior */}
        <header
          className="px-4 py-3 d-flex align-items-center justify-content-between"
          style={{
            backgroundColor: "#242424",
            borderBottom: "1px solid #333333",
          }}
        >
          <div>
            <span className="fw-semibold" style={{ color: "#F2F0EA" }}>
              Murciélago
            </span>
            <span className="ms-2 small" style={{ color: "#8C8C8C" }}>
              Sistema de Venta y Recomendación de Libros
            </span>
          </div>

          <button
            type="button"
            className="btn btn-sm d-flex align-items-center gap-1"
            style={{
              backgroundColor: "transparent",
              color: "#F2F0EA",
              border: "1px solid #444444",
            }}
            onClick={handleIrLogin}
          >
            <LogOut size={15} />
            <span>Ir a Login</span>
          </button>
        </header>

        {/* Área principal de cada vista */}
        <main className="flex-grow-1 p-3 p-md-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
}