// frontend/src/pages/DetalleLibro.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import {
  obtenerUsuarioActual,
  agregarLibroAlCarrito,
} from "../utils/carrito";

function obtenerIdLibroCalificacion(cal) {
  return (
    cal?.FK_CODIGO_LIB ??
    cal?.fk_codigo_lib ??
    cal?.CODIGO_LIB ??
    cal?.codigo_lib ??
    cal?.idLibro ??
    null
  );
}

function obtenerAutorCalificacion(cal) {
  const nombreCompleto = [cal?.NOMBRE_USU, cal?.APELLIDO_USU]
    .filter(Boolean)
    .join(" ")
    .trim();

  if (cal?.USERNAME_USU) {
    return nombreCompleto
      ? `${nombreCompleto} (@${cal.USERNAME_USU})`
      : `@${cal.USERNAME_USU}`;
  }
  return nombreCompleto || cal?.USUARIO || "Lector";
}

export default function DetalleLibro() {
  const { id } = useParams();
  const navigate = useNavigate();
  const idLibroActual = Number(id);

  const [usuario, setUsuario] = useState(() => obtenerUsuarioActual());
  const [libro, setLibro] = useState(null);
  const [calificaciones, setCalificaciones] = useState([]);
  const [puntuacion, setPuntuacion] = useState(5);
  const [resena, setResena] = useState("");
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const syncUsuario = () => setUsuario(obtenerUsuarioActual());
    window.addEventListener("sesion-actualizada", syncUsuario);
    window.addEventListener("storage", syncUsuario);
    return () => {
      window.removeEventListener("sesion-actualizada", syncUsuario);
      window.removeEventListener("storage", syncUsuario);
    };
  }, []);

  const cargarDatos = async () => {
    if (!idLibroActual) return;
    setCargando(true);
    setError("");

    try {
      const [resLibro, resCal] = await Promise.all([
        api.get(`/libros/${idLibroActual}`),
        api.get("/calificaciones", { params: { libro: idLibroActual } }),
      ]);

      setLibro(resLibro.data || null);

      const listaBruta = Array.isArray(resCal.data) ? resCal.data : [];
      // Garantiza que solo se muestren calificaciones del libro que se está viendo
      const filtradas = listaBruta.filter(
        (item) => Number(obtenerIdLibroCalificacion(item)) === idLibroActual
      );

      setCalificaciones(filtradas);
    } catch (err) {
      setError(
        err.response?.data?.error || "No se pudo cargar el detalle del libro."
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, [idLibroActual]);

  const resumenCalificaciones = useMemo(() => {
    if (!calificaciones.length) {
      return { promedio: 0, total: 0 };
    }
    const suma = calificaciones.reduce(
      (acc, item) => acc + Number(item.PUNTUACION_CAL ?? item.puntuacion ?? 0),
      0
    );
    return {
      promedio: suma / calificaciones.length,
      total: calificaciones.length,
    };
  }, [calificaciones]);

  const idUsuario = usuario?.CODIGO_USU ?? usuario?.codigo_usu ?? usuario?.id;

  const handleAgregarCarrito = () => {
    if (!libro) return;
    setMensaje("");
    setError("");
    agregarLibroAlCarrito(libro);
    setMensaje(`"${libro.TITULO_LIB}" agregado al carrito.`);
  };

  const handleAgregarDeseado = async () => {
    if (!libro) return;
    setMensaje("");
    setError("");

    if (!idUsuario) {
      setError("Inicia sesión para agregar a tu lista de deseados.");
      return;
    }

    try {
      await api.post("/lista-deseados", {
        FK_CODIGO_USU: Number(idUsuario),
        FK_CODIGO_LIB: Number(libro.CODIGO_LIB ?? idLibroActual),
      });
      setMensaje(`"${libro.TITULO_LIB}" agregado a deseados.`);
    } catch (err) {
      setError(
        err.response?.data?.error || "No se pudo guardar en deseados."
      );
    }
  };

  const handleEnviarCalificacion = async (e) => {
    e.preventDefault();
    setMensaje("");
    setError("");

    if (!idUsuario) {
      setError("Debes iniciar sesión para calificar este libro.");
      return;
    }

    setEnviando(true);
    try {
      await api.post("/calificaciones", {
        PUNTUACION_CAL: Number(puntuacion),
        RESENA_CAL: resena.trim() || null,
        FK_CODIGO_USU: Number(idUsuario),
        FK_CODIGO_LIB: idLibroActual,
      });
      setResena("");
      setPuntuacion(5);
      setMensaje("Calificación publicada para este libro.");
      await cargarDatos();
    } catch (err) {
      setError(
        err.response?.data?.error || "No se pudo guardar la calificación."
      );
    } finally {
      setEnviando(false);
    }
  };

  if (cargando) {
    return (
      <p className="small mb-0" style={{ color: "#8C8C8C" }}>
        Cargando detalle...
      </p>
    );
  }

  if (!libro) {
    return (
      <div className="d-flex flex-column gap-2">
        <p className="small mb-0" style={{ color: "#E85D4A" }}>
          {error || "Libro no encontrado."}
        </p>
        <button
          type="button"
          className="btn btn-sm btn-murcielago-ghost align-self-start"
          onClick={() => navigate("/libros")}
        >
          Volver al catálogo
        </button>
      </div>
    );
  }

  const disponible =
    Number(libro.ESTADO_LIB ?? 1) === 1 && Number(libro.STOCK_LIB ?? 0) > 0;

  return (
    <div className="d-flex flex-column gap-4 text-start">
      {mensaje && (
        <div
          className="alert py-2 px-3 small mb-0"
          style={{
            backgroundColor: "#242424",
            border: "1px solid #444",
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
            backgroundColor: "rgba(232,93,74,0.16)",
            border: "1px solid #E85D4A",
            color: "#F2F0EA",
          }}
        >
          {error}
        </div>
      )}

      {/* Información principal del libro */}
      <section
        className="p-4"
        style={{
          backgroundColor: "#242424",
          border: "1px solid #303030",
          borderRadius: "14px",
        }}
      >
        <button
          type="button"
          className="btn btn-sm btn-murcielago-ghost mb-3"
          onClick={() => navigate(-1)}
        >
          Volver
        </button>

        <div className="row g-4">
          <div className="col-12 col-md-4">
            <div
              className="d-flex align-items-center justify-content-center overflow-hidden"
              style={{
                height: "280px",
                backgroundColor: "#1C1C1C",
                borderRadius: "12px",
                border: "1px solid #303030",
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
                  Sin portada
                </span>
              )}
            </div>
          </div>

          <div className="col-12 col-md-8 d-flex flex-column gap-2">
            <h3 className="fw-bold mb-0">{libro.TITULO_LIB}</h3>
            <div className="fw-bold fs-5" style={{ color: "#E85D4A" }}>
              ${Number(libro.PRECIO_LIB || 0).toFixed(2)}
            </div>

            <div className="small" style={{ color: "#C8C5BC" }}>
              Calificación promedio:{" "}
              <strong style={{ color: "#E85D4A" }}>
                {resumenCalificaciones.total > 0
                  ? `${resumenCalificaciones.promedio.toFixed(1)} / 5`
                  : "Sin calificaciones"}
              </strong>{" "}
              <span style={{ color: "#8C8C8C" }}>
                ({resumenCalificaciones.total}{" "}
                {resumenCalificaciones.total === 1 ? "reseña" : "reseñas"})
              </span>
            </div>

            {libro.AUTORES && (
              <div className="small" style={{ color: "#8C8C8C" }}>
                Autor(es): {libro.AUTORES}
              </div>
            )}
            {libro.GENEROS && (
              <div className="small" style={{ color: "#8C8C8C" }}>
                Género(s): {libro.GENEROS}
              </div>
            )}
            <div className="small" style={{ color: "#8C8C8C" }}>
              Stock: {Number(libro.STOCK_LIB ?? 0)}
            </div>
            <p className="small mt-2 mb-3">
              {libro.SINOPSIS_LIB || "Sin sinopsis disponible."}
            </p>

            <div className="d-flex flex-wrap gap-2 mt-auto">
              <button
                type="button"
                className="btn btn-sm btn-murcielago"
                disabled={!disponible}
                onClick={handleAgregarCarrito}
              >
                Agregar al carrito
              </button>
              <button
                type="button"
                className="btn btn-sm btn-murcielago-ghost"
                onClick={handleAgregarDeseado}
              >
                Agregar a deseados
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Calificaciones y reseñas del libro actual */}
      <section
        className="p-4"
        style={{
          backgroundColor: "#242424",
          border: "1px solid #303030",
          borderRadius: "14px",
        }}
      >
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h5 className="fw-bold mb-0">
            Calificaciones y Reseñas de "{libro.TITULO_LIB}"
          </h5>
          <span className="small" style={{ color: "#8C8C8C" }}>
            {resumenCalificaciones.total}{" "}
            {resumenCalificaciones.total === 1 ? "calificación" : "calificaciones"}
          </span>
        </div>

        <form onSubmit={handleEnviarCalificacion} className="row g-2 mb-4">
          <div className="col-12 col-sm-3">
            <select
              className="form-select form-select-sm dark-input"
              value={puntuacion}
              onChange={(e) => setPuntuacion(e.target.value)}
            >
              <option value={5}>5 estrellas</option>
              <option value={4}>4 estrellas</option>
              <option value={3}>3 estrellas</option>
              <option value={2}>2 estrellas</option>
              <option value={1}>1 estrella</option>
            </select>
          </div>
          <div className="col-12 col-sm-7">
            <input
              type="text"
              className="form-control form-control-sm dark-input"
              placeholder="Escribe una reseña breve (opcional)..."
              value={resena}
              onChange={(e) => setResena(e.target.value)}
            />
          </div>
          <div className="col-12 col-sm-2">
            <button
              type="submit"
              className="btn btn-sm btn-murcielago w-100"
              disabled={enviando}
            >
              {enviando ? "Guardando..." : "Publicar"}
            </button>
          </div>
        </form>

        {calificaciones.length === 0 ? (
          <p className="small mb-0" style={{ color: "#8C8C8C" }}>
            Aún no hay calificaciones para este libro.
          </p>
        ) : (
          <div className="d-flex flex-column gap-2">
            {calificaciones.map((c, index) => {
              const puntos = Number(c.PUNTUACION_CAL ?? c.puntuacion ?? 0);
              const textoResena = c.RESENA_CAL ?? c.resena ?? "";
              const fecha = c.FECHA_CAL ?? c.fecha_cal ?? c.FECHA_REGISTRO;

              return (
                <div
                  key={c.CODIGO_CAL ?? c.id ?? `${idLibroActual}-${index}`}
                  className="p-3"
                  style={{
                    backgroundColor: "#1C1C1C",
                    border: "1px solid #303030",
                    borderRadius: "10px",
                  }}
                >
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div className="small fw-bold" style={{ color: "#E85D4A" }}>
                      {puntos} / 5{" "}
                      <span style={{ color: "#F2F0EA", fontWeight: 500 }}>
                        · {obtenerAutorCalificacion(c)}
                      </span>
                    </div>
                    {fecha && (
                      <span className="small" style={{ color: "#8C8C8C" }}>
                        {new Date(fecha).toLocaleDateString()}
                      </span>
                    )}
                  </div>

                  <div className="small mt-1" style={{ color: "#C8C5BC" }}>
                    {textoResena || "Sin reseña escrita."}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}