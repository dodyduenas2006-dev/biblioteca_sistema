// frontend/src/pages/Explorar.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import LibroCard from "../components/LibroCard";

function leerUsuario() {
  try {
    return JSON.parse(localStorage.getItem("usuario_murcielago") || "null");
  } catch {
    return null;
  }
}

export default function Explorar() {
  const navigate = useNavigate();
  const usuario = leerUsuario();

  const [recomendaciones, setRecomendaciones] = useState([]);
  const [destacados, setDestacados] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const cargar = async () => {
      setCargando(true);
      setError("");
      try {
        const resLibros = await api.get("/libros");
        const lista = Array.isArray(resLibros.data) ? resLibros.data : [];
        setDestacados(lista.slice(0, 6));

        if (usuario?.CODIGO_USU) {
          try {
            const { data } = await api.get(`/recomendaciones/usuario/${usuario.CODIGO_USU}`, {
              params: { limite: 6 },
            });
            setRecomendaciones(Array.isArray(data) ? data : []);
          } catch {
            setRecomendaciones([]);
          }
        }
      } catch (err) {
        setError(err.response?.data?.error || "Error al cargar Explorar.");
      } finally {
        setCargando(false);
      }
    };

    cargar();
  }, []);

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
      // No bloquear la navegación
    }
  };

  const handleAgregarCarrito = async (libro) => {
    setMensaje("");
    setError("");
    const actual = JSON.parse(localStorage.getItem("carrito_murcielago") || "[]");
    const idx = actual.findIndex((i) => i.FK_CODIGO_LIB === libro.CODIGO_LIB);

    if (idx >= 0) {
      actual[idx].CANTIDAD_DP += 1;
    } else {
      actual.push({
        FK_CODIGO_LIB: libro.CODIGO_LIB,
        TITULO_LIB: libro.TITULO_LIB,
        PRECIO_LIB: Number(libro.PRECIO_LIB),
        CANTIDAD_DP: 1,
      });
    }

    localStorage.setItem("carrito_murcielago", JSON.stringify(actual));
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

  return (
    <div className="d-flex flex-column gap-4 text-start">
      {mensaje && (
        <div
          className="alert py-2 px-3 small mb-0"
          style={{ backgroundColor: "#242424", border: "1px solid #444", color: "#F2F0EA" }}
        >
          {mensaje}
        </div>
      )}
      {error && (
        <div
          className="alert py-2 px-3 small mb-0"
          style={{ backgroundColor: "rgba(232,93,74,0.15)", border: "1px solid #E85D4A", color: "#F2F0EA" }}
        >
          {error}
        </div>
      )}

      <section
        className="p-4"
        style={{ backgroundColor: "#242424", border: "1px solid #303030", borderRadius: "14px" }}
      >
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h4 className="fw-bold mb-0">Recomendados para ti</h4>
          <button
            type="button"
            className="btn btn-sm"
            style={{ backgroundColor: "#2E2E2E", color: "#F2F0EA" }}
            onClick={() => navigate("/libros")}
          >
            Ver todo el catálogo
          </button>
        </div>

        {cargando ? (
          <p className="small mb-0" style={{ color: "#8C8C8C" }}>Cargando recomendaciones...</p>
        ) : recomendaciones.length > 0 ? (
          <div className="row g-3">
            {recomendaciones.map((rec) => (
              <div className="col-12 col-sm-6 col-lg-4" key={rec.CODIGO_REC}>
                <LibroCard
                  libro={rec}
                  puntaje={rec.PUNTAJE_PREDICCION}
                  algoritmo={rec.ALGORITMO_USADO}
                  onVerDetalle={async (lib) => {
                    await registrarInteraccion(lib.FK_CODIGO_LIB || lib.CODIGO_LIB, "clic_recomendacion");
                    navigate(`/libros/${lib.FK_CODIGO_LIB || lib.CODIGO_LIB}`);
                  }}
                  onAgregarCarrito={handleAgregarCarrito}
                  onAgregarDeseado={handleAgregarDeseado}
                />
              </div>
            ))}
          </div>
        ) : (
          <p className="small mb-0" style={{ color: "#8C8C8C" }}>
            {usuario?.CODIGO_USU
              ? "Aún no hay recomendaciones generadas para tu perfil. Interactúa con libros o califícalos para recibir sugerencias."
              : "Inicia sesión para ver recomendaciones personalizadas según tu perfil."}
          </p>
        )}
      </section>

      <section
        className="p-4"
        style={{ backgroundColor: "#242424", border: "1px solid #303030", borderRadius: "14px" }}
      >
        <h5 className="fw-bold mb-3">Selección Destacada</h5>
        {cargando ? (
          <p className="small mb-0" style={{ color: "#8C8C8C" }}>Cargando destacados...</p>
        ) : (
          <div className="row g-3">
            {destacados.map((libro) => (
              <div className="col-12 col-sm-6 col-lg-4" key={libro.CODIGO_LIB}>
                <LibroCard
                  libro={libro}
                  onVerDetalle={async (lib) => {
                    await registrarInteraccion(lib.CODIGO_LIB, "vista_detalle");
                    navigate(`/libros/${lib.CODIGO_LIB}`);
                  }}
                  onAgregarCarrito={handleAgregarCarrito}
                  onAgregarDeseado={handleAgregarDeseado}
                />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}