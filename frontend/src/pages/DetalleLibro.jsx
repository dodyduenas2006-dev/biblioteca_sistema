// frontend/src/pages/DetalleLibro.jsx
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

function leerUsuario() {
  try {
    return JSON.parse(localStorage.getItem("usuario_murcielago") || "null");
  } catch {
    return null;
  }
}

export default function DetalleLibro() {
  const { id } = useParams();
  const navigate = useNavigate();
  const usuario = leerUsuario();

  const [libro, setLibro] = useState(null);
  const [resenas, setResenas] = useState([]);
  const [puntuacion, setPuntuacion] = useState(5);
  const [comentario, setComentario] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  const cargarDetalle = async () => {
    setError("");
    try {
      const [resLibro, resCal] = await Promise.all([
        api.get(`/libros/${id}`),
        api.get(`/calificaciones/libro/${id}`),
      ]);
      setLibro(resLibro.data);
      setResenas(Array.isArray(resCal.data) ? resCal.data : []);
    } catch (err) {
      setError(
        err.response?.data?.error || "No se pudo cargar el detalle del libro."
      );
    }
  };

  useEffect(() => {
    cargarDetalle();
  }, [id]);

  const handleCalificar = async (e) => {
    e.preventDefault();
    setMensaje("");
    setError("");

    if (!usuario?.CODIGO_USU) {
      setError("Debes iniciar sesión para calificar un libro.");
      return;
    }

    try {
      await api.post("/calificaciones", {
        FK_CODIGO_USU: usuario.CODIGO_USU,
        FK_CODIGO_LIB: Number(id),
        PUNTUACION_CAL: Number(puntuacion),
        RESENA_CAL: comentario,
      });
      setComentario("");
      setMensaje("Calificación guardada.");
      cargarDetalle();
    } catch (err) {
      setError(
        err.response?.data?.error || "No se pudo guardar la calificación."
      );
    }
  };

  if (error && !libro) {
    return (
      <div
        className="p-4 text-start"
        style={{ backgroundColor: "#242424", borderRadius: "14px" }}
      >
        <p className="mb-3">{error}</p>
        <button
          className="btn btn-sm btn-secondary"
          onClick={() => navigate("/catalogo")}
        >
          Volver al catálogo
        </button>
      </div>
    );
  }

  if (!libro) {
    return (
      <div className="p-4 text-start" style={{ color: "#8C8C8C" }}>
        Cargando libro...
      </div>
    );
  }

  const autoresTexto =
    (libro.autores || []).map((a) => a.NOMBRE_AUT).join(", ") || "N/A";
  const generosTexto =
    (libro.generos || []).map((g) => g.NOMBRE_GEN).join(", ") || "N/A";

  return (
    <div className="d-flex flex-column gap-4 text-start">
      <div
        className="p-4"
        style={{
          backgroundColor: "#242424",
          border: "1px solid #303030",
          borderRadius: "14px",
        }}
      >
        <button
          type="button"
          className="btn btn-sm mb-3"
          style={{ backgroundColor: "#2E2E2E", color: "#F2F0EA" }}
          onClick={() => navigate(-1)}
        >
          ← Volver
        </button>

        <div className="row g-4 align-items-start">
          {/* Columna Izquierda: Portada */}
          <div className="col-12 col-md-4">
            <div
              className="d-flex align-items-center justify-content-center overflow-hidden mx-auto"
              style={{
                maxWidth: "280px",
                aspectRatio: "2 / 3",
                backgroundColor: "#1C1C1C",
                border: "1px solid #303030",
                borderRadius: "12px",
              }}
            >
              {libro.PORTADA_URL ? (
                <img
                  src={libro.PORTADA_URL}
                  alt={libro.TITULO_LIB}
                  className="w-100 h-100"
                  style={{ objectFit: "cover" }}
                />
              ) : (
                <span className="small" style={{ color: "#8C8C8C" }}>
                  Sin portada disponible
                </span>
              )}
            </div>
          </div>

          {/* Columna Derecha: Información del Libro */}
          <div className="col-12 col-md-8 d-flex flex-column gap-2">
            <h4 className="fw-bold mb-1">{libro.TITULO_LIB}</h4>

            <div className="small" style={{ color: "#8C8C8C" }}>
              <strong>Autor(es):</strong> {autoresTexto}
            </div>

            <div className="small" style={{ color: "#8C8C8C" }}>
              <strong>Género(s):</strong> {generosTexto}
            </div>

            <div className="small" style={{ color: "#8C8C8C" }}>
              Editorial: {libro.EDITORIAL_LIB || "N/A"} · Año:{" "}
              {libro.ANIO_PUBLICACION || "N/A"} · ISBN:{" "}
              {libro.ISBN_LIB || "N/A"}
            </div>

            <div className="fw-bold my-1" style={{ color: "#E85D4A" }}>
              Precio: ${Number(libro.PRECIO_LIB ?? 0).toFixed(2)} · Stock:{" "}
              {libro.STOCK_LIB} · Promedio:{" "}
              {libro.PROMEDIO_CALIFICACION ?? "Sin calificaciones"}
            </div>

            <div className="mt-1">
              <div className="small fw-semibold mb-1" style={{ color: "#F2F0EA" }}>
                Sinopsis
              </div>
              <p className="small mb-0" style={{ color: "#D4D2CC" }}>
                {libro.SINOPSIS_LIB || "Sin sinopsis registrada."}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div
        className="p-4"
        style={{
          backgroundColor: "#242424",
          border: "1px solid #303030",
          borderRadius: "14px",
        }}
      >
        <h5 className="fw-bold mb-3">Reseñas y Calificaciones</h5>
        {mensaje && <div className="alert py-2 small">{mensaje}</div>}
        {error && <div className="alert py-2 small alert-danger">{error}</div>}

        <form onSubmit={handleCalificar} className="mb-4 d-flex flex-column gap-2">
          <div className="d-flex align-items-center gap-2">
            <label className="small">Puntuación:</label>
            <select
              className="form-select form-select-sm"
              style={{
                width: "120px",
                backgroundColor: "#1C1C1C",
                borderColor: "#363636",
                color: "#F2F0EA",
              }}
              value={puntuacion}
              onChange={(e) => setPuntuacion(e.target.value)}
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} estrellas
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            className="form-control form-control-sm"
            style={{
              backgroundColor: "#1C1C1C",
              borderColor: "#363636",
              color: "#F2F0EA",
            }}
            placeholder="Escribe tu reseña (opcional)..."
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
          />
          <button
            type="submit"
            className="btn btn-sm align-self-start"
            style={{
              backgroundColor: "#E85D4A",
              borderColor: "#E85D4A",
              color: "#F2F0EA",
            }}
          >
            Publicar calificación
          </button>
        </form>

        {resenas.length === 0 ? (
          <p className="small mb-0" style={{ color: "#8C8C8C" }}>
            Aún no hay reseñas para este libro.
          </p>
        ) : (
          <div className="d-flex flex-column gap-2">
            {resenas.map((r) => (
              <div
                key={r.CODIGO_CAL}
                className="p-3"
                style={{ backgroundColor: "#1C1C1C", borderRadius: "8px" }}
              >
                <div className="d-flex justify-content-between small">
                  <strong>@{r.USERNAME_USU}</strong>
                  <span style={{ color: "#E85D4A" }}>
                    {r.PUNTUACION_CAL} / 5
                  </span>
                </div>
                {r.RESENA_CAL && (
                  <p className="small mt-1 mb-0">{r.RESENA_CAL}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}