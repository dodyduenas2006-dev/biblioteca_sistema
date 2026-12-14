// frontend/src/pages/Calificaciones.jsx
import { useEffect, useState } from "react";
import api from "../api/axios";
import Paginacion from "../components/Paginacion";

const POR_PAGINA = 5;

function leerUsuario() {
  try {
    return JSON.parse(localStorage.getItem("usuario_murcielago") || "null");
  } catch {
    return null;
  }
}

export default function Calificaciones() {
  const usuario = leerUsuario();
  const [calificaciones, setCalificaciones] = useState([]);
  const [libros, setLibros] = useState([]);
  const [idLibro, setIdLibro] = useState("");
  const [puntuacion, setPuntuacion] = useState(5);
  const [resena, setResena] = useState("");
  const [paginaActual, setPaginaActual] = useState(1);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const cargarDatos = async () => {
    try {
      const [resCal, resLib] = await Promise.all([
        api.get("/calificaciones"),
        api.get("/libros"),
      ]);
      const listaCal = Array.isArray(resCal.data) ? resCal.data : [];
      setCalificaciones(listaCal);

      const listaLib = Array.isArray(resLib.data) ? resLib.data : [];
      setLibros(listaLib);
      if (listaLib.length > 0 && !idLibro) {
        setIdLibro(String(listaLib[0].CODIGO_LIB));
      }
    } catch (err) {
      setError(err.response?.data?.error || "Error al cargar calificaciones.");
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const totalPaginas = Math.max(1, Math.ceil(calificaciones.length / POR_PAGINA));
  const inicio = (paginaActual - 1) * POR_PAGINA;
  const calificacionesPaginadas = calificaciones.slice(inicio, inicio + POR_PAGINA);

  const handleCrear = async (e) => {
    e.preventDefault();
    setError("");
    setMensaje("");

    if (!usuario?.CODIGO_USU) {
      setError("Inicia sesión para registrar una calificación.");
      return;
    }

    try {
      await api.post("/calificaciones", {
        FK_CODIGO_USU: usuario.CODIGO_USU,
        FK_CODIGO_LIB: Number(idLibro),
        PUNTUACION_CAL: Number(puntuacion),
        RESENA_CAL: resena,
      });
      setResena("");
      setMensaje("Calificación registrada.");
      setPaginaActual(1);
      cargarDatos();
    } catch (err) {
      setError(err.response?.data?.error || "No se pudo registrar la calificación.");
    }
  };

  const handleEliminar = async (codigoCal) => {
    setError("");
    setMensaje("");
    try {
      await api.delete(`/calificaciones/${codigoCal}`);
      setMensaje("Calificación eliminada.");
      cargarDatos();
    } catch (err) {
      setError(err.response?.data?.error || "No se pudo eliminar.");
    }
  };

  return (
    <div className="p-4 d-flex flex-column gap-4 text-start" style={{ backgroundColor: "#242424", border: "1px solid #303030", borderRadius: "14px" }}>
      <h4 className="fw-bold mb-0">Calificaciones de Lectores</h4>
      {mensaje && <div className="alert py-2 small mb-0">{mensaje}</div>}
      {error && <div className="alert py-2 small alert-danger mb-0">{error}</div>}

      <form onSubmit={handleCrear} className="row g-2 align-items-end">
        <div className="col-md-4">
          <label className="form-label small">Libro</label>
          <select
            className="form-select form-select-sm"
            style={{ backgroundColor: "#1C1C1C", borderColor: "#363636", color: "#F2F0EA" }}
            value={idLibro}
            onChange={(e) => setIdLibro(e.target.value)}
          >
            {libros.map((l) => (
              <option key={l.CODIGO_LIB} value={l.CODIGO_LIB}>{l.TITULO_LIB}</option>
            ))}
          </select>
        </div>
        <div className="col-md-2">
          <label className="form-label small">Puntuación</label>
          <select
            className="form-select form-select-sm"
            style={{ backgroundColor: "#1C1C1C", borderColor: "#363636", color: "#F2F0EA" }}
            value={puntuacion}
            onChange={(e) => setPuntuacion(e.target.value)}
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
        <div className="col-md-4">
          <label className="form-label small">Reseña</label>
          <input
            type="text"
            className="form-control form-control-sm"
            style={{ backgroundColor: "#1C1C1C", borderColor: "#363636", color: "#F2F0EA" }}
            placeholder="Opcional..."
            value={resena}
            onChange={(e) => setResena(e.target.value)}
          />
        </div>
        <div className="col-md-2">
          <button
            type="submit"
            className="btn btn-sm w-100"
            style={{ backgroundColor: "#E85D4A", borderColor: "#E85D4A", color: "#F2F0EA" }}
          >
            Guardar
          </button>
        </div>
      </form>

      <div className="d-flex flex-column gap-2">
        {calificacionesPaginadas.map((c) => (
          <div key={c.CODIGO_CAL} className="p-3 d-flex justify-content-between align-items-center" style={{ backgroundColor: "#1C1C1C", borderRadius: "8px" }}>
            <div>
              <div className="fw-semibold">{c.TITULO_LIB} · <span style={{ color: "#E85D4A" }}>{c.PUNTUACION_CAL}/5</span></div>
              <div className="small" style={{ color: "#8C8C8C" }}>Por @{c.USERNAME_USU}</div>
              {c.RESENA_CAL && <div className="small mt-1">{c.RESENA_CAL}</div>}
            </div>
            {usuario?.CODIGO_USU === c.FK_CODIGO_USU && (
              <button
                type="button"
                className="btn btn-sm btn-outline-danger"
                onClick={() => handleEliminar(c.CODIGO_CAL)}
              >
                Eliminar
              </button>
            )}
          </div>
        ))}
      </div>

      <Paginacion
        paginaActual={paginaActual}
        totalPaginas={totalPaginas}
        totalItems={calificaciones.length}
        onCambiarPagina={setPaginaActual}
      />
    </div>
  );
}