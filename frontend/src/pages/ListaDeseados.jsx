// frontend/src/pages/ListaDeseados.jsx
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

export default function ListaDeseados() {
  const navigate = useNavigate();
  const usuario = leerUsuario();
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");

  const cargarDeseados = async () => {
    if (!usuario?.CODIGO_USU) return;
    try {
      const { data } = await api.get(`/lista-deseados/usuario/${usuario.CODIGO_USU}`);
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.error || "Error al cargar la lista de deseados.");
    }
  };

  useEffect(() => {
    cargarDeseados();
  }, []);

  const handleQuitar = async (item) => {
    try {
      await api.delete(`/lista-deseados/${item.CODIGO_LD}`);
      setItems((prev) => prev.filter((x) => x.CODIGO_LD !== item.CODIGO_LD));
    } catch (err) {
      setError(err.response?.data?.error || "No se pudo quitar de deseados.");
    }
  };

  if (!usuario?.CODIGO_USU) {
    return (
      <div className="p-4" style={{ backgroundColor: "#242424", borderRadius: "14px" }}>
        <p className="mb-0">Inicia sesión para ver y administrar tu lista de deseados.</p>
      </div>
    );
  }

  return (
    <div className="p-4 d-flex flex-column gap-3" style={{ backgroundColor: "#242424", border: "1px solid #303030", borderRadius: "14px" }}>
      <h4 className="fw-bold mb-0">Lista de Deseados</h4>
      {error && <div className="alert py-2 small mb-0 alert-danger">{error}</div>}

      {items.length === 0 ? (
        <p className="small mb-0" style={{ color: "#8C8C8C" }}>No tienes libros guardados en deseados.</p>
      ) : (
        <div className="row g-3">
          {items.map((item) => (
            <div className="col-12 col-sm-6 col-lg-4" key={item.CODIGO_LD}>
              <LibroCard
                libro={item}
                onVerDetalle={(lib) => navigate(`/libros/${lib.FK_CODIGO_LIB || lib.CODIGO_LIB}`)}
                onQuitarDeseado={() => handleQuitar(item)}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}