// src/pages/AdminPanel.jsx
import { useState } from "react";
import { BookOpen, UserPlus, Tags } from "lucide-react";

export default function AdminPanel() {
  const [pestana, setPestana] = useState("libros");

  const pestanas = [
    { id: "libros", label: "Libros", icon: BookOpen },
    { id: "autores", label: "Autores y Géneros", icon: Tags },
    { id: "empleados", label: "Usuarios / Empleados", icon: UserPlus },
  ];

  return (
    <div
      className="h-100 p-4 d-flex flex-column gap-4"
      style={{
        backgroundColor: "#242424",
        color: "#F2F0EA",
        border: "1px solid #303030",
        borderRadius: "14px",
      }}
    >
      <div>
        <h4 className="fw-bold mb-1" style={{ color: "#F2F0EA" }}>
          Panel de Administración
        </h4>
        <p className="small mb-0" style={{ color: "#8C8C8C" }}>
          Gestiona el catálogo de libros, autores, géneros y cuentas de empleados
          o lectores.
        </p>
      </div>

      <div className="d-flex flex-wrap gap-2">
        {pestanas.map(({ id, label, icon: Icon }) => {
          const activa = pestana === id;
          return (
            <button
              key={id}
              type="button"
              className="btn btn-sm d-flex align-items-center gap-2 px-3 py-2"
              style={{
                backgroundColor: activa ? "#E85D4A" : "#1C1C1C",
                borderColor: activa ? "#E85D4A" : "#363636",
                color: activa ? "#F2F0EA" : "#8C8C8C",
                borderRadius: "8px",
                fontWeight: activa ? 600 : 500,
              }}
              onClick={() => setPestana(id)}
            >
              <Icon size={16} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <div
        className="flex-grow-1 p-4"
        style={{
          backgroundColor: "#1C1C1C",
          border: "1px solid #2E2E2E",
          borderRadius: "12px",
        }}
      >
        {pestana === "libros" && (
          <div>
            <h6 className="fw-bold mb-1" style={{ color: "#F2F0EA" }}>
              Gestión de Libros (libros)
            </h6>
            <p className="small mb-0" style={{ color: "#8C8C8C" }}>
              Aquí conectarás el formulario y tabla para crear, editar y listar
              libros.
            </p>
          </div>
        )}

        {pestana === "autores" && (
          <div>
            <h6 className="fw-bold mb-1" style={{ color: "#F2F0EA" }}>
              Autores y Géneros (autores, generos)
            </h6>
            <p className="small mb-0" style={{ color: "#8C8C8C" }}>
              Aquí conectarás el registro de autores, géneros y relaciones con
              libros.
            </p>
          </div>
        )}

        {pestana === "empleados" && (
          <div>
            <h6 className="fw-bold mb-1" style={{ color: "#F2F0EA" }}>
              Usuarios y Empleados (usuarios)
            </h6>
            <p className="small mb-0" style={{ color: "#8C8C8C" }}>
              Aquí podrás registrar nuevos empleados o lectores y administrar
              cuentas.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}