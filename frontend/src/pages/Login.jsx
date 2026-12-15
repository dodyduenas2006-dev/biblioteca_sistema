// frontend/src/pages/Login.jsx
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { BookOpen, Mail, Lock, Eye, EyeOff, Sparkles } from "lucide-react";
import api from "../api/axios";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setCargando(true);

    try {
      const { data } = await api.post("/usuarios/login", {
        identificador: email.trim(),
        password,
      });

      const usuarioAutenticado = data?.usuario;
      if (!usuarioAutenticado || !usuarioAutenticado.CODIGO_USU) {
        setError("Respuesta inválida del servidor al iniciar sesión.");
        setCargando(false);
        return;
      }

      localStorage.removeItem("modo_murcielago");
      localStorage.setItem(
        "usuario_murcielago",
        JSON.stringify(usuarioAutenticado)
      );
      window.dispatchEvent(new Event("sesion-actualizada"));

      navigate("/catalogo", { replace: true });
    } catch (err) {
      const mensaje =
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Correo, usuario o contraseña incorrectos.";
      setError(mensaje);
    } finally {
      setCargando(false);
    }
  };

  const entrarComoInvitado = () => {
    localStorage.removeItem("usuario_murcielago");
    localStorage.setItem("modo_murcielago", "invitado");
    window.dispatchEvent(new Event("sesion-actualizada"));
    navigate("/catalogo", { replace: true });
  };

  return (
    <div
      className="min-vh-100 d-flex align-items-center justify-content-center p-3 p-md-4"
      style={{ backgroundColor: "#171717", color: "#F2F0EA" }}
    >
      <div
        className="w-100 overflow-hidden shadow-lg"
        style={{
          maxWidth: "1040px",
          backgroundColor: "#1C1C1C",
          border: "1px solid #2E2E2E",
          borderRadius: "14px",
        }}
      >
        <div className="row g-0">
          {/* Columna Izquierda */}
          <div
            className="col-lg-5 d-flex flex-column justify-content-between p-4 p-md-5"
            style={{
              backgroundColor: "#242424",
              borderRight: "1px solid #2E2E2E",
            }}
          >
            <div className="d-flex align-items-center gap-2 small" style={{ color: "#8C8C8C" }}>
              <Sparkles size={15} style={{ color: "#E85D4A" }} />
              <span>Recomendación inteligente por segmentación</span>
            </div>

            <div className="d-flex align-items-end justify-content-center gap-3 my-4">
              <div
                className="d-flex flex-column align-items-center justify-content-center text-center p-3"
                style={{
                  width: "155px",
                  height: "225px",
                  backgroundColor: "#2F2F2F",
                  border: "1px dashed #4A4A4A",
                  borderRadius: "8px",
                  color: "#8C8C8C",
                }}
              >
                <BookOpen size={28} style={{ color: "#E85D4A" }} className="mb-2" />
                <span style={{ fontSize: "0.75rem" }}>Portada 01</span>
              </div>

              <div
                className="d-flex flex-column align-items-center justify-content-center text-center p-3"
                style={{
                  width: "125px",
                  height: "180px",
                  backgroundColor: "#2A2A2A",
                  border: "1px dashed #4A4A4A",
                  borderRadius: "8px",
                  color: "#8C8C8C",
                }}
              >
                <BookOpen size={22} style={{ color: "#8C8C8C" }} className="mb-2" />
                <span style={{ fontSize: "0.72rem" }}>Portada 02</span>
              </div>
            </div>

            <div>
              <h2
                className="fw-bold mb-1"
                style={{
                  fontFamily: "Georgia, serif",
                  fontSize: "1.65rem",
                  lineHeight: 1.2,
                  color: "#F2F0EA",
                }}
              >
                LAS HISTORIAS
                <br />
                NO TERMINAN
              </h2>
              <h2
                className="fw-bold mb-3"
                style={{
                  fontFamily: "Georgia, serif",
                  fontSize: "1.65rem",
                  lineHeight: 1.2,
                  color: "#E85D4A",
                }}
              >
                EN LA ÚLTIMA PÁGINA.
              </h2>
              <p className="mb-0 small" style={{ color: "#8C8C8C" }}>
                Encuentra, compra y descubre recomendaciones de libros hechas a tu medida.
              </p>
            </div>
          </div>

          {/* Columna Derecha */}
          <div className="col-lg-7 d-flex flex-column justify-content-center p-4 p-md-5">
            <div className="mx-auto w-100" style={{ maxWidth: "400px" }}>
              <div className="mb-4">
                <div
                  className="fw-bold text-uppercase mb-1"
                  style={{
                    color: "#E85D4A",
                    fontSize: "1.6rem",
                    letterSpacing: "0.08em",
                  }}
                >
                  MURCIÉLAGO
                </div>
                <h1 className="h4 fw-bold mb-1" style={{ color: "#F2F0EA" }}>
                  Qué bueno verte de nuevo.
                </h1>
                <p className="small mb-0" style={{ color: "#8C8C8C" }}>
                  Ingresa tus credenciales para acceder a tu perfil lector.
                </p>
              </div>

              {error && (
                <div
                  className="alert py-2 px-3 small mb-3"
                  style={{
                    backgroundColor: "rgba(232, 93, 74, 0.16)",
                    border: "1px solid #E85D4A",
                    color: "#F2F0EA",
                  }}
                  role="alert"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label
                    className="form-label text-uppercase fw-semibold"
                    style={{
                      fontSize: "0.7rem",
                      letterSpacing: "0.06em",
                      color: "#8C8C8C",
                    }}
                  >
                    Correo electrónico o usuario
                  </label>
                  <div className="input-group">
                    <span
                      className="input-group-text"
                      style={{
                        backgroundColor: "#242424",
                        borderColor: "#363636",
                        color: "#8C8C8C",
                      }}
                    >
                      <Mail size={16} />
                    </span>
                    <input
                      type="text"
                      className="form-control dark-input shadow-none"
                      placeholder="nombre@correo.com o usuario"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="username"
                      required
                    />
                  </div>
                </div>

                <div className="mb-4">
                  <label
                    className="form-label text-uppercase fw-semibold"
                    style={{
                      fontSize: "0.7rem",
                      letterSpacing: "0.06em",
                      color: "#8C8C8C",
                    }}
                  >
                    Contraseña
                  </label>
                  <div className="input-group">
                    <span
                      className="input-group-text"
                      style={{
                        backgroundColor: "#242424",
                        borderColor: "#363636",
                        color: "#8C8C8C",
                      }}
                    >
                      <Lock size={16} />
                    </span>
                    <input
                      type={mostrarPassword ? "text" : "password"}
                      className="form-control dark-input shadow-none"
                      placeholder="••••••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                      required
                    />
                    <button
                      type="button"
                      className="btn btn-murcielago-ghost d-flex align-items-center justify-content-center px-3"
                      onClick={() => setMostrarPassword((prev) => !prev)}
                      aria-label={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                    >
                      {mostrarPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-murcielago w-100 fw-semibold py-2"
                  disabled={cargando}
                >
                  {cargando ? "Verificando..." : "Iniciar sesión"}
                </button>
              </form>

              <div className="d-flex align-items-center my-3">
                <div
                  className="flex-grow-1"
                  style={{ height: "1px", backgroundColor: "#2E2E2E" }}
                />
                <span
                  className="px-2 text-uppercase"
                  style={{
                    fontSize: "0.68rem",
                    color: "#8C8C8C",
                    letterSpacing: "0.06em",
                  }}
                >
                  O continúa como invitado
                </span>
                <div
                  className="flex-grow-1"
                  style={{ height: "1px", backgroundColor: "#2E2E2E" }}
                />
              </div>

              <button
                type="button"
                className="btn btn-murcielago-ghost w-100 py-2 small fw-medium"
                onClick={entrarComoInvitado}
              >
                Explorar catálogo de Murciélago
              </button>

              <div className="text-center mt-4 small" style={{ color: "#8C8C8C" }}>
                ¿Todavía no tienes cuenta?{" "}
                <Link
                  to="/usuarios"
                  className="fw-semibold text-decoration-none"
                  style={{ color: "#E85D4A" }}
                >
                  Crea una
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}