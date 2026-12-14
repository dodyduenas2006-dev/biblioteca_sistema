// frontend/src/pages/AdminPanel.jsx
import { useEffect, useState } from "react";
import { BookOpen, UserPlus, Tags } from "lucide-react";
import api from "../api/axios";

export default function AdminPanel() {
  const [pestana, setPestana] = useState("libros");
  const [generos, setGeneros] = useState([]);
  const [autores, setAutores] = useState([]);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  const [formGenero, setFormGenero] = useState({ NOMBRE_GEN: "", DESCRIPCION_GEN: "" });
  const [formAutor, setFormAutor] = useState({ NOMBRE_AUT: "", NACIONALIDAD_AUT: "", BIOGRAFIA_AUT: "" });
  const [formLibro, setFormLibro] = useState({
    TITULO_LIB: "",
    ISBN_LIB: "",
    PRECIO_LIB: "",
    STOCK_LIB: "10",
    ANIO_PUBLICACION: "",
    EDITORIAL_LIB: "",
    PORTADA_URL: "",
    SINOPSIS_LIB: "",
    generoId: "",
    autorId: "",
  });

  const cargarCatalogos = async () => {
    try {
      const [resGen, resAut] = await Promise.all([api.get("/generos"), api.get("/autores")]);
      setGeneros(Array.isArray(resGen.data) ? resGen.data : []);
      setAutores(Array.isArray(resAut.data) ? resAut.data : []);
    } catch {
      // Ignorar si aún no hay registros
    }
  };

  useEffect(() => {
    cargarCatalogos();
  }, []);

  const crearGenero = async (e) => {
    e.preventDefault();
    setMensaje("");
    setError("");
    try {
      await api.post("/generos", formGenero);
      setFormGenero({ NOMBRE_GEN: "", DESCRIPCION_GEN: "" });
      setMensaje("Género creado.");
      cargarCatalogos();
    } catch (err) {
      setError(err.response?.data?.error || "Error al crear género.");
    }
  };

  const crearAutor = async (e) => {
    e.preventDefault();
    setMensaje("");
    setError("");
    try {
      await api.post("/autores", formAutor);
      setFormAutor({ NOMBRE_AUT: "", NACIONALIDAD_AUT: "", BIOGRAFIA_AUT: "" });
      setMensaje("Autor creado.");
      cargarCatalogos();
    } catch (err) {
      setError(err.response?.data?.error || "Error al crear autor.");
    }
  };

  const crearLibro = async (e) => {
    e.preventDefault();
    setMensaje("");
    setError("");
    try {
      await api.post("/libros", {
        TITULO_LIB: formLibro.TITULO_LIB,
        ISBN_LIB: formLibro.ISBN_LIB || null,
        PRECIO_LIB: Number(formLibro.PRECIO_LIB),
        STOCK_LIB: Number(formLibro.STOCK_LIB),
        ANIO_PUBLICACION: formLibro.ANIO_PUBLICACION ? Number(formLibro.ANIO_PUBLICACION) : null,
        EDITORIAL_LIB: formLibro.EDITORIAL_LIB || null,
        PORTADA_URL: formLibro.PORTADA_URL || null,
        SINOPSIS_LIB: formLibro.SINOPSIS_LIB || null,
        generos: formLibro.generoId ? [Number(formLibro.generoId)] : [],
        autores: formLibro.autorId ? [Number(formLibro.autorId)] : [],
      });
      setFormLibro({
        TITULO_LIB: "",
        ISBN_LIB: "",
        PRECIO_LIB: "",
        STOCK_LIB: "10",
        ANIO_PUBLICACION: "",
        EDITORIAL_LIB: "",
        PORTADA_URL: "",
        SINOPSIS_LIB: "",
        generoId: "",
        autorId: "",
      });
      setMensaje("Libro creado exitosamente.");
    } catch (err) {
      setError(err.response?.data?.error || "Error al crear libro.");
    }
  };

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
        <h4 className="fw-bold mb-1">Panel de Administración</h4>
        <p className="small mb-0" style={{ color: "#8C8C8C" }}>
          Carga rápida de libros, géneros y autores para poblar el catálogo.
        </p>
      </div>

      {mensaje && <div className="alert py-2 small mb-0">{mensaje}</div>}
      {error && <div className="alert py-2 small alert-danger mb-0">{error}</div>}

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
              }}
              onClick={() => setPestana(id)}
            >
              <Icon size={16} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <div className="p-4" style={{ backgroundColor: "#1C1C1C", border: "1px solid #2E2E2E", borderRadius: "12px" }}>
        {pestana === "libros" && (
          <form onSubmit={crearLibro} className="row g-2">
            <div className="col-md-6">
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Título del libro *"
                value={formLibro.TITULO_LIB}
                onChange={(e) => setFormLibro({ ...formLibro, TITULO_LIB: e.target.value })}
                required
              />
            </div>
            <div className="col-md-3">
              <input
                type="number"
                step="0.01"
                className="form-control form-control-sm"
                placeholder="Precio *"
                value={formLibro.PRECIO_LIB}
                onChange={(e) => setFormLibro({ ...formLibro, PRECIO_LIB: e.target.value })}
                required
              />
            </div>
            <div className="col-md-3">
              <input
                type="number"
                className="form-control form-control-sm"
                placeholder="Stock"
                value={formLibro.STOCK_LIB}
                onChange={(e) => setFormLibro({ ...formLibro, STOCK_LIB: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <select
                className="form-select form-select-sm"
                value={formLibro.generoId}
                onChange={(e) => setFormLibro({ ...formLibro, generoId: e.target.value })}
              >
                <option value="">Género (opcional)</option>
                {generos.map((g) => (
                  <option key={g.CODIGO_GEN} value={g.CODIGO_GEN}>{g.NOMBRE_GEN}</option>
                ))}
              </select>
            </div>
            <div className="col-md-4">
              <select
                className="form-select form-select-sm"
                value={formLibro.autorId}
                onChange={(e) => setFormLibro({ ...formLibro, autorId: e.target.value })}
              >
                <option value="">Autor (opcional)</option>
                {autores.map((a) => (
                  <option key={a.CODIGO_AUT} value={a.CODIGO_AUT}>{a.NOMBRE_AUT}</option>
                ))}
              </select>
            </div>
            <div className="col-md-4">
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="URL portada (opcional)"
                value={formLibro.PORTADA_URL}
                onChange={(e) => setFormLibro({ ...formLibro, PORTADA_URL: e.target.value })}
              />
            </div>
            <div className="col-12">
              <textarea
                rows={2}
                className="form-control form-control-sm"
                placeholder="Sinopsis..."
                value={formLibro.SINOPSIS_LIB}
                onChange={(e) => setFormLibro({ ...formLibro, SINOPSIS_LIB: e.target.value })}
              />
            </div>
            <div className="col-12">
              <button
                type="submit"
                className="btn btn-sm"
                style={{ backgroundColor: "#E85D4A", borderColor: "#E85D4A", color: "#F2F0EA" }}
              >
                Guardar libro
              </button>
            </div>
          </form>
        )}

        {pestana === "autores" && (
          <div className="row g-4">
            <form onSubmit={crearGenero} className="col-md-6 d-flex flex-column gap-2">
              <h6 className="fw-bold mb-0">Nuevo Género</h6>
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Nombre del género *"
                value={formGenero.NOMBRE_GEN}
                onChange={(e) => setFormGenero({ ...formGenero, NOMBRE_GEN: e.target.value })}
                required
              />
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Descripción (opcional)"
                value={formGenero.DESCRIPCION_GEN}
                onChange={(e) => setFormGenero({ ...formGenero, DESCRIPCION_GEN: e.target.value })}
              />
              <button type="submit" className="btn btn-sm align-self-start" style={{ backgroundColor: "#E85D4A", color: "#F2F0EA" }}>
                Crear género
              </button>
            </form>

            <form onSubmit={crearAutor} className="col-md-6 d-flex flex-column gap-2">
              <h6 className="fw-bold mb-0">Nuevo Autor</h6>
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Nombre del autor *"
                value={formAutor.NOMBRE_AUT}
                onChange={(e) => setFormAutor({ ...formAutor, NOMBRE_AUT: e.target.value })}
                required
              />
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Nacionalidad (opcional)"
                value={formAutor.NACIONALIDAD_AUT}
                onChange={(e) => setFormAutor({ ...formAutor, NACIONALIDAD_AUT: e.target.value })}
              />
              <button type="submit" className="btn btn-sm align-self-start" style={{ backgroundColor: "#E85D4A", color: "#F2F0EA" }}>
                Crear autor
              </button>
            </form>
          </div>
        )}

        {pestana === "empleados" && (
          <p className="small mb-0" style={{ color: "#8C8C8C" }}>
            La creación y consulta de usuarios/lectores está disponible en la sección <strong>Usuarios</strong> del menú lateral[cite: 4].
          </p>
        )}
      </div>
    </div>
  );
}