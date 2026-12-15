// frontend/src/pages/Catalogo.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import LibroCard from "../components/LibroCard";
import Paginacion from "../components/Paginacion";
import { leerCarritoUsuario, guardarCarritoUsuario } from "../utils/carrito";

const POR_PAGINA = 6;

function leerUsuario() {
  if (localStorage.getItem("modo_murcielago") === "invitado") return null;
  try {
    return JSON.parse(localStorage.getItem("usuario_murcielago") || "null");
  } catch {
    return null;
  }
}

export default function Catalogo() {
  const navigate = useNavigate();
  const [usuario, setUsuario] = useState(leerUsuario);

  const [libros, setLibros] = useState([]);
  const [generos, setGeneros] = useState([]);
  const [recomendaciones, setRecomendaciones] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [generoSeleccionado, setGeneroSeleccionado] = useState("");
  const [paginaActual, setPaginaActual] = useState(1);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const syncUsuario = () => setUsuario(leerUsuario());
    window.addEventListener("sesion-actualizada", syncUsuario);
    window.addEventListener("storage", syncUsuario);
    return () => {
      window.removeEventListener("sesion-actualizada", syncUsuario);
      window.removeEventListener("storage", syncUsuario);
    };
  }, []);

  const cargarGeneros = async () => {
    try {
      const { data } = await api.get("/generos");
      const lista = Array.isArray(data) ? data : [];
      setGeneros(lista);
      return lista;
    } catch {
      return [];
    }
  };

  const cargarLibros = async (
    termino = "",
    idGenero = "",
    registrarHistorial = false,
    listaGenerosRef = generos
  ) => {
    setCargando(true);
    setError("");
    try {
      const params = {};
      if (termino.trim()) params.busqueda = termino.trim();
      if (idGenero) params.genero = idGenero;

      const { data } = await api.get("/libros", { params });
      const listaLibros = Array.isArray(data) ? data : [];
      setLibros(listaLibros);
      setPaginaActual(1);

      if (registrarHistorial && (termino.trim() || idGenero)) {
        const nombreGenero =
          listaGenerosRef.find((g) => String(g.CODIGO_GEN) === String(idGenero))
            ?.NOMBRE_GEN || null;

        await api.post("/historial-busqueda", {
          TERMINO_BUSQUEDA: termino.trim() || `Filtro género #${idGenero}`,
          FILTRO_GENERO: nombreGenero,
          RESULTADOS_ENCONTRADOS: listaLibros.length,
          FK_CODIGO_USU: usuario?.CODIGO_USU || null,
        });
      }
    } catch (err) {
      setError(err.response?.data?.error || "Error al cargar el catálogo.");
    } finally {
      setCargando(false);
    }
  };

  const cargarRecomendaciones = async (idUsuario) => {
    if (!idUsuario) {
      setRecomendaciones([]);
      return;
    }
    try {
      const { data } = await api.get(`/recomendaciones/usuario/${idUsuario}`, {
        params: { limite: 6 },
      });
      setRecomendaciones(Array.isArray(data) ? data : []);
    } catch {
      setRecomendaciones([]);
    }
  };

  useEffect(() => {
    (async () => {
      const listaGen = await cargarGeneros();
      await cargarLibros("", "", false, listaGen);
      await cargarRecomendaciones(usuario?.CODIGO_USU);
    })();
  }, [usuario?.CODIGO_USU]);

  const totalPaginas = Math.max(1, Math.ceil(libros.length / POR_PAGINA));
  const inicio = (paginaActual - 1) * POR_PAGINA;
  const librosPaginados = libros.slice(inicio, inicio + POR_PAGINA);

  const handleBuscar = (e) => {
    e.preventDefault();
    cargarLibros(busqueda, generoSeleccionado, true, generos);
  };

  const handleLimpiarFiltros = () => {
    setBusqueda("");
    setGeneroSeleccionado("");
    cargarLibros("", "", false, generos);
  };

  const registrarInteraccion = async (idLibro, tipoInteraccion) => {
    if (!usuario?.CODIGO_USU) return;
    try {
      await api.post("/interacciones", {
        TIPO_INTERACCION: tipoInteraccion,
        DURACION_SEGUNDOS: 15,
        FK_CODIGO_USU: usuario.CODIGO_USU,
        FK_CODIGO_LIB: idLibro,
      });
    } catch {
      // No bloquear la navegación si falla el registro analítico
    }
  };

  const handleAgregarCarrito = async (libro) => {
    setMensaje("");
    setError("");
    const actual = leerCarritoUsuario();
    const idx = actual.findIndex((i) => i.FK_CODIGO_LIB === libro.CODIGO_LIB);

    if (idx >= 0) {
      actual[idx] = {
        ...actual[idx],
        CANTIDAD_DP: Number(actual[idx].CANTIDAD_DP || 1) + 1,
      };
    } else {
      actual.push({
        FK_CODIGO_LIB: libro.CODIGO_LIB,
        TITULO_LIB: libro.TITULO_LIB,
        PRECIO_LIB: Number(libro.PRECIO_LIB),
        CANTIDAD_DP: 1,
      });
    }

    guardarCarritoUsuario(actual);
    await registrarInteraccion(libro.CODIGO_LIB, "agregar_carrito");
    setMensaje(`"${libro.TITULO_LIB}" agregado al carrito.`);
  };

  const handleAgregarDeseado = async (libro) => {
    setMensaje("");
    setError("");
    if (!usuario?.CODIGO_USU) {
      setError("Inicia sesión para guardar libros en tu lista de deseados.");
      return;
    }
    try {
      await api.post("/lista-deseados", {
        FK_CODIGO_USU: usuario.CODIGO_USU,
        FK_CODIGO_LIB: libro.CODIGO_LIB,
      });
      setMensaje(`"${libro.TITULO_LIB}" guardado en lista de deseados.`);
    } catch (err) {
      setError(err.response?.data?.error || "No se pudo guardar en deseados.");
    }
  };

  const handleVerDetalle = async (libro) => {
    await registrarInteraccion(libro.CODIGO_LIB, "vista_detalle");
    navigate(`/libros/${libro.CODIGO_LIB}`);
  };

  const hayFiltrosActivos = Boolean(busqueda.trim() || generoSeleccionado);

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

      {recomendaciones.length > 0 && (
        <section
          className="p-4"
          style={{
            backgroundColor: "#242424",
            border: "1px solid #303030",
            borderRadius: "14px",
          }}
        >
          <h5 className="fw-bold mb-3">Recomendados para ti</h5>
          <div className="row g-3">
            {recomendaciones.map((rec) => (
              <div className="col-12 col-sm-6 col-lg-4" key={rec.CODIGO_REC}>
                <LibroCard
                  libro={rec}
                  puntaje={rec.PUNTAJE_PREDICCION}
                  algoritmo={rec.ALGORITMO_USADO}
                  onVerDetalle={async (lib) => {
                    await registrarInteraccion(
                      lib.FK_CODIGO_LIB || lib.CODIGO_LIB,
                      "clic_recomendacion"
                    );
                    navigate(`/libros/${lib.FK_CODIGO_LIB || lib.CODIGO_LIB}`);
                  }}
                  onAgregarCarrito={handleAgregarCarrito}
                  onAgregarDeseado={handleAgregarDeseado}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      <section
        className="p-4"
        style={{
          backgroundColor: "#242424",
          border: "1px solid #303030",
          borderRadius: "14px",
        }}
      >
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div>
            <h4 className="fw-bold mb-0">Catálogo de Libros</h4>
            <span className="small" style={{ color: "#8C8C8C" }}>
              {libros.length} libro(s) encontrado(s)
            </span>
          </div>

          <form onSubmit={handleBuscar} className="d-flex flex-wrap gap-2">
            <input
              type="text"
              className="form-control form-control-sm dark-input"
              style={{ width: "210px" }}
              placeholder="Buscar título, autor o ISBN..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            <select
              className="form-select form-select-sm dark-input"
              style={{ width: "175px" }}
              value={generoSeleccionado}
              onChange={(e) => {
                const nuevoGenero = e.target.value;
                setGeneroSeleccionado(nuevoGenero);
                cargarLibros(busqueda, nuevoGenero, Boolean(nuevoGenero), generos);
              }}
            >
              <option value="">Todos los géneros</option>
              {generos.map((g) => (
                <option key={g.CODIGO_GEN} value={g.CODIGO_GEN}>
                  {g.NOMBRE_GEN}
                </option>
              ))}
            </select>
            <button type="submit" className="btn btn-sm btn-murcielago">
              Buscar
            </button>
            {hayFiltrosActivos && (
              <button
                type="button"
                className="btn btn-sm btn-murcielago-ghost"
                onClick={handleLimpiarFiltros}
              >
                Limpiar
              </button>
            )}
          </form>
        </div>

        {cargando ? (
          <p className="small mb-0" style={{ color: "#8C8C8C" }}>
            Cargando libros...
          </p>
        ) : librosPaginados.length === 0 ? (
          <div className="d-flex flex-wrap align-items-center gap-2">
            <p className="small mb-0" style={{ color: "#8C8C8C" }}>
              No se encontraron libros con los filtros actuales.
            </p>
            {hayFiltrosActivos && (
              <button
                type="button"
                className="btn btn-sm btn-murcielago-ghost"
                onClick={handleLimpiarFiltros}
              >
                Ver todos
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="row g-3">
              {librosPaginados.map((libro) => (
                <div className="col-12 col-sm-6 col-lg-4" key={libro.CODIGO_LIB}>
                  <LibroCard
                    libro={libro}
                    onVerDetalle={handleVerDetalle}
                    onAgregarCarrito={handleAgregarCarrito}
                    onAgregarDeseado={handleAgregarDeseado}
                  />
                </div>
              ))}
            </div>

            <Paginacion
              paginaActual={paginaActual}
              totalPaginas={totalPaginas}
              totalItems={libros.length}
              onCambiarPagina={setPaginaActual}
            />
          </>
        )}
      </section>
    </div>
  );
}