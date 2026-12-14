// frontend/src/pages/Usuarios.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

export default function Usuarios() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    NOMBRE_USU: "",
    APELLIDO_USU: "",
    USERNAME_USU: "",
    EMAIL_USU: "",
    PASSWORD_USU: "",
    ROL_USU: "Lector",
  });
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMensaje("");
    setError("");
    setEnviando(true);

    try {
      await api.post("/usuarios", form);
      setForm({
        NOMBRE_USU: "",
        APELLIDO_USU: "",
        USERNAME_USU: "",
        EMAIL_USU: "",
        PASSWORD_USU: "",
        ROL_USU: "Lector",
      });
      setMensaje("Usuario creado exitosamente. Ya puedes iniciar sesión.");
    } catch (err) {
      setError(err.response?.data?.error || "No se pudo crear el usuario.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div
      className="p-4 d-flex flex-column gap-4 text-start"
      style={{
        backgroundColor: "#242424",
        border: "1px solid #303030",
        borderRadius: "14px",
      }}
    >
      <div className="d-flex justify-content-between align-items-center">
        <h4 className="fw-bold mb-0">Registro de Usuario</h4>
        <button
          type="button"
          className="btn btn-sm"
          style={{ backgroundColor: "#2E2E2E", color: "#F2F0EA" }}
          onClick={() => navigate("/login")}
        >
          Ir a Login
        </button>
      </div>

      {mensaje && (
        <div
          className="alert py-2 px-3 small mb-0"
          style={{
            backgroundColor: "rgba(46, 125, 50, 0.16)",
            border: "1px solid #4CAF50",
            color: "#F2F0EA",
          }}
        >
          {mensaje}
        </div>
      )}

      {error && (
        <div
          className="alert py-2 px-3 small mb-0"
          style={{
            backgroundColor: "rgba(232, 93, 74, 0.16)",
            border: "1px solid #E85D4A",
            color: "#F2F0EA",
          }}
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="row g-3">
        <div className="col-md-6">
          <input
            type="text"
            name="NOMBRE_USU"
            className="form-control form-control-sm"
            style={{
              backgroundColor: "#1C1C1C",
              borderColor: "#363636",
              color: "#F2F0EA",
            }}
            placeholder="Nombre"
            value={form.NOMBRE_USU}
            onChange={handleChange}
            required
          />
        </div>
        <div className="col-md-6">
          <input
            type="text"
            name="APELLIDO_USU"
            className="form-control form-control-sm"
            style={{
              backgroundColor: "#1C1C1C",
              borderColor: "#363636",
              color: "#F2F0EA",
            }}
            placeholder="Apellido"
            value={form.APELLIDO_USU}
            onChange={handleChange}
            required
          />
        </div>
        <div className="col-md-4">
          <input
            type="text"
            name="USERNAME_USU"
            className="form-control form-control-sm"
            style={{
              backgroundColor: "#1C1C1C",
              borderColor: "#363636",
              color: "#F2F0EA",
            }}
            placeholder="Usuario"
            value={form.USERNAME_USU}
            onChange={handleChange}
            required
          />
        </div>
        <div className="col-md-4">
          <input
            type="email"
            name="EMAIL_USU"
            className="form-control form-control-sm"
            style={{
              backgroundColor: "#1C1C1C",
              borderColor: "#363636",
              color: "#F2F0EA",
            }}
            placeholder="Correo electrónico"
            value={form.EMAIL_USU}
            onChange={handleChange}
            required
          />
        </div>
        <div className="col-md-4">
          <input
            type="password"
            name="PASSWORD_USU"
            className="form-control form-control-sm"
            style={{
              backgroundColor: "#1C1C1C",
              borderColor: "#363636",
              color: "#F2F0EA",
            }}
            placeholder="Contraseña"
            value={form.PASSWORD_USU}
            onChange={handleChange}
            required
          />
        </div>
        <div className="col-12">
          <button
            type="submit"
            disabled={enviando}
            className="btn btn-sm"
            style={{
              backgroundColor: "#E85D4A",
              borderColor: "#E85D4A",
              color: "#F2F0EA",
            }}
          >
            {enviando ? "Registrando..." : "Registrar usuario"}
          </button>
        </div>
      </form>
    </div>
  );
}