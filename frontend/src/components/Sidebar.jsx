// frontend/src/components/Sidebar.jsx
import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Compass,
  BookOpen,
  Star,
  Bookmark,
  ShoppingBag,
  Users,
  ShieldCheck,
  BarChart3,
} from "lucide-react";

const itemsMenu = [
  {
    to: "/catalogo",
    label: "Explorar",
    icon: Compass,
    seccion: "Murciélago",
    roles: ["Invitado", "Lector", "Empleado", "Administrador"],
  },
  {
    to: "/libros",
    label: "Libros",
    icon: BookOpen,
    seccion: "Catálogo",
    roles: ["Invitado", "Lector", "Empleado", "Administrador"],
  },
  {
    to: "/calificaciones",
    label: "Calificaciones",
    icon: Star,
    seccion: "Recomendación",
    roles: ["Invitado", "Lector", "Empleado", "Administrador"],
  },
  {
    to: "/lista-deseados",
    label: "Lista de deseados",
    icon: Bookmark,
    seccion: "Recomendación",
    roles: ["Lector", "Empleado", "Administrador"],
  },
  {
    to: "/pedidos",
    label: "Pedidos",
    icon: ShoppingBag,
    seccion: "Tienda",
    roles: ["Invitado", "Lector", "Empleado", "Administrador"],
  },
  {
    to: "/admin",
    label: "Panel Admin",
    icon: ShieldCheck,
    seccion: "Administración",
    roles: ["Administrador", "Empleado"],
  },
  {
    to: "/dashboard",
    label: "Dashboard Analítico",
    icon: BarChart3,
    seccion: "Administración",
    roles: ["Administrador", "Empleado"],
  },
  {
    to: "/usuarios",
    label: "Usuarios",
    icon: Users,
    seccion: "Sistema",
    roles: ["Administrador"],
  },
];

function leerEstadoSesion() {
  if (localStorage.getItem("modo_murcielago") === "invitado") {
    return { rol: "Invitado", nombre: "Invitado" };
  }

  const raw = localStorage.getItem("usuario_murcielago");
  if (!raw) {
    return { rol: "Invitado", nombre: "Invitado" };
  }

  try {
    const usuario = JSON.parse(raw);
    const rol = usuario.ROL_USU || "Lector";
    const nombre =
      [usuario.NOMBRE_USU, usuario.APELLIDO_USU]
        .filter(Boolean)
        .join(" ")
        .trim() ||
      usuario.USERNAME_USU ||
      usuario.EMAIL_USU ||
      "Usuario";

    return { rol, nombre };
  } catch {
    return { rol: "Invitado", nombre: "Invitado" };
  }
}

export default function Sidebar() {
  const location = useLocation();
  const [sesion, setSesion] = useState(leerEstadoSesion);

  useEffect(() => {
    const actualizar = () => setSesion(leerEstadoSesion());
    actualizar();
    window.addEventListener("sesion-actualizada", actualizar);
    window.addEventListener("storage", actualizar);
    return () => {
      window.removeEventListener("sesion-actualizada", actualizar);
      window.removeEventListener("storage", actualizar);
    };
  }, [location.pathname]);

  const itemsPermitidos = itemsMenu.filter((item) =>
    item.roles.includes(sesion.rol)
  );
  const secciones = [...new Set(itemsPermitidos.map((item) => item.seccion))];

  return (
    <aside
      className="d-flex flex-column flex-shrink-0 align-self-stretch"
      style={{
        width: "clamp(210px, 20vw, 270px)",
        backgroundColor: "#242424",
        color: "#F2F0EA",
        border: "1px solid #303030",
        borderRadius: "14px",
      }}
    >
      <div
        className="px-4 pt-4 pb-3"
        style={{ borderBottom: "1px solid #2F2F2F" }}
      >
        <div
          className="fw-bold text-uppercase"
          style={{
            color: "#E85D4A",
            fontSize: "1.15rem",
            letterSpacing: "0.08em",
            lineHeight: 1.1,
          }}
        >
          MURCIÉLAGO
        </div>
        <div
          className="text-uppercase mt-1"
          style={{
            color: "#8C8C8C",
            fontSize: "0.65rem",
            letterSpacing: "0.08em",
          }}
        >
          VENTA Y RECOMENDACIONES
        </div>
      </div>

      <nav className="flex-grow-1 px-3 py-3">
        {secciones.map((seccion) => (
          <div key={seccion} className="mb-3">
            <div
              className="px-2 mb-2 text-uppercase fw-semibold"
              style={{
                color: "#8C8C8C",
                fontSize: "0.65rem",
                letterSpacing: "0.08em",
              }}
            >
              {seccion}
            </div>

            <ul className="nav flex-column gap-1">
              {itemsPermitidos
                .filter((item) => item.seccion === seccion)
                .map(({ to, label, icon: Icon }) => (
                  <li className="nav-item" key={to}>
                    <NavLink
                      to={to}
                      className="nav-link d-flex align-items-center gap-2 px-3 py-2 text-decoration-none"
                      style={({ isActive }) => ({
                        borderRadius: "8px",
                        backgroundColor: isActive
                          ? "rgba(232, 93, 74, 0.16)"
                          : "transparent",
                        color: isActive ? "#E85D4A" : "#8C8C8C",
                        fontWeight: isActive ? 600 : 500,
                        fontSize: "0.9rem",
                        transition: "all 0.15s ease",
                      })}
                    >
                      <Icon size={17} />
                      <span className="text-truncate">{label}</span>
                    </NavLink>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </nav>

      <div
        className="px-4 py-3"
        style={{
          borderTop: "1px solid #2F2F2F",
          color: "#8C8C8C",
          fontSize: "0.72rem",
        }}
      >
        <div className="text-truncate" style={{ color: "#F2F0EA" }}>
          {sesion.nombre}
        </div>
        <div className="mt-1">Perfil: {sesion.rol} · Sin token</div>
      </div>
    </aside>
  );
}