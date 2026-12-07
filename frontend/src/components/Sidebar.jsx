// src/components/Sidebar.jsx
import { NavLink } from "react-router-dom";
import {
  Compass,
  BookOpen,
  Star,
  Bookmark,
  ShoppingBag,
  Users,
  Sparkles,
} from "lucide-react";

const itemsMenu = [
  {
    to: "/catalogo",
    label: "Explorar",
    icon: Compass,
    seccion: "Murciélago",
  },
  {
    to: "/libros",
    label: "Libros",
    icon: BookOpen,
    seccion: "Catálogo",
  },
  {
    to: "/calificaciones",
    label: "Calificaciones",
    icon: Star,
    seccion: "Recomendación",
  },
  {
    to: "/lista-deseados",
    label: "Lista de deseados",
    icon: Bookmark,
    seccion: "Recomendación",
  },
  {
    to: "/pedidos",
    label: "Pedidos",
    icon: ShoppingBag,
    seccion: "Tienda",
  },
  {
    to: "/usuarios",
    label: "Usuarios",
    icon: Users,
    seccion: "Sistema",
  },
];

export default function Sidebar() {
  const secciones = [...new Set(itemsMenu.map((item) => item.seccion))];

  return (
    <aside
      className="d-flex flex-column flex-shrink-0"
      style={{
        width: "250px",
        minHeight: "100vh",
        backgroundColor: "#242424",
        color: "#F2F0EA",
        borderRight: "1px solid #333333",
      }}
    >
      {/* Cabecera de marca */}
      <div
        className="px-4 py-4"
        style={{ borderBottom: "1px solid #333333" }}
      >
        <div className="d-flex align-items-center gap-2 mb-1">
          <Sparkles size={18} style={{ color: "#E85D4A" }} />
          <span
            className="fw-bold tracking-wider"
            style={{ color: "#E85D4A", letterSpacing: "0.08em", fontSize: "0.95rem" }}
          >
            MURCIÉLAGO
          </span>
        </div>
        <div style={{ color: "#8C8C8C", fontSize: "0.75rem" }}>
          Librería y Recomendaciones
        </div>
      </div>

      {/* Navegación estática por secciones */}
      <nav className="flex-grow-1 px-3 py-3 overflow-auto">
        {secciones.map((seccion) => (
          <div key={seccion} className="mb-4">
            <div
              className="px-2 mb-2 text-uppercase fw-semibold"
              style={{ color: "#8C8C8C", fontSize: "0.7rem", letterSpacing: "0.06em" }}
            >
              {seccion}
            </div>

            <ul className="nav flex-column gap-1">
              {itemsMenu
                .filter((item) => item.seccion === seccion)
                .map(({ to, label, icon: Icon }) => (
                  <li className="nav-item" key={to}>
                    <NavLink
                      to={to}
                      className="nav-link d-flex align-items-center gap-2 px-3 py-2 rounded text-decoration-none"
                      style={({ isActive }) => ({
                        backgroundColor: isActive ? "#E85D4A" : "transparent",
                        color: isActive ? "#F2F0EA" : "#8C8C8C",
                        fontWeight: isActive ? 600 : 500,
                        transition: "all 0.15s ease",
                      })}
                    >
                      <Icon size={17} />
                      <span>{label}</span>
                    </NavLink>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Pie de barra lateral */}
      <div
        className="px-4 py-3"
        style={{ borderTop: "1px solid #333333", color: "#8C8C8C", fontSize: "0.75rem" }}
      >
        Modo ágil · Sin validación de token
      </div>
    </aside>
  );
}