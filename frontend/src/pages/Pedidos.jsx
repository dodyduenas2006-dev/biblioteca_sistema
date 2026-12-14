// frontend/src/pages/Pedidos.jsx
import { useEffect, useState } from "react";
import api from "../api/axios";

function leerUsuario() {
  try {
    return JSON.parse(localStorage.getItem("usuario_murcielago") || "null");
  } catch {
    return null;
  }
}

export default function Pedidos() {
  const usuario = leerUsuario();
  const [carrito, setCarrito] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("carrito_murcielago") || "[]");
    } catch {
      return [];
    }
  });
  const [direccion, setDireccion] = useState("");
  const [pedidos, setPedidos] = useState([]);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  const cargarPedidos = async () => {
    try {
      const params = usuario?.ROL_USU === "Administrador" ? {} : usuario?.CODIGO_USU ? { usuario: usuario.CODIGO_USU } : {};
      const { data } = await api.get("/pedidos", { params });
      setPedidos(Array.isArray(data) ? data : []);
    } catch {
      setPedidos([]);
    }
  };

  useEffect(() => {
    cargarPedidos();
  }, []);

  const totalCarrito = carrito.reduce(
    (acc, item) => acc + Number(item.PRECIO_LIB || 0) * Number(item.CANTIDAD_DP || 1),
    0
  );

  const quitarDelCarrito = (idLibro) => {
    const actualizado = carrito.filter((i) => i.FK_CODIGO_LIB !== idLibro);
    setCarrito(actualizado);
    localStorage.setItem("carrito_murcielago", JSON.stringify(actualizado));
  };

  const handleConfirmarPedido = async (e) => {
    e.preventDefault();
    setMensaje("");
    setError("");

    if (!usuario?.CODIGO_USU) {
      setError("Debes iniciar sesión para confirmar un pedido.");
      return;
    }
    if (carrito.length === 0) {
      setError("Tu carrito está vacío.");
      return;
    }
    if (!direccion.trim()) {
      setError("Ingresa una dirección de envío.");
      return;
    }

    try {
      await api.post("/pedidos", {
        FK_CODIGO_USU: usuario.CODIGO_USU,
        DIRECCION_ENVIO: direccion.trim(),
        items: carrito.map((i) => ({
          FK_CODIGO_LIB: i.FK_CODIGO_LIB,
          CANTIDAD_DP: i.CANTIDAD_DP,
        })),
      });

      setCarrito([]);
      localStorage.removeItem("carrito_murcielago");
      setDireccion("");
      setMensaje("Pedido registrado exitosamente.");
      cargarPedidos();
    } catch (err) {
      setError(err.response?.data?.error || "Error al registrar el pedido.");
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="p-4" style={{ backgroundColor: "#242424", border: "1px solid #303030", borderRadius: "14px" }}>
        <h4 className="fw-bold mb-3">Carrito y Compra</h4>
        {mensaje && <div className="alert py-2 small">{mensaje}</div>}
        {error && <div className="alert py-2 small alert-danger">{error}</div>}

        {carrito.length === 0 ? (
          <p className="small mb-0" style={{ color: "#8C8C8C" }}>No hay libros en el carrito.</p>
        ) : (
          <form onSubmit={handleConfirmarPedido} className="d-flex flex-column gap-3">
            {carrito.map((item) => (
              <div key={item.FK_CODIGO_LIB} className="d-flex justify-content-between align-items-center p-2" style={{ backgroundColor: "#1C1C1C", borderRadius: "8px" }}>
                <div>
                  <strong>{item.TITULO_LIB}</strong> · Cant: {item.CANTIDAD_DP} · ${Number(item.PRECIO_LIB).toFixed(2)} c/u
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger"
                  onClick={() => quitarDelCarrito(item.FK_CODIGO_LIB)}
                >
                  Quitar
                </button>
              </div>
            ))}

            <div className="fw-bold">Total estimado: ${totalCarrito.toFixed(2)}</div>

            <input
              type="text"
              className="form-control form-control-sm"
              style={{ backgroundColor: "#1C1C1C", borderColor: "#363636", color: "#F2F0EA" }}
              placeholder="Dirección de envío..."
              value={direccion}
              onChange={(e) => setDireccion(e.target.value)}
              required
            />

            <button
              type="submit"
              className="btn btn-sm align-self-start"
              style={{ backgroundColor: "#E85D4A", borderColor: "#E85D4A", color: "#F2F0EA" }}
            >
              Confirmar pedido
            </button>
          </form>
        )}
      </div>

      <div className="p-4" style={{ backgroundColor: "#242424", border: "1px solid #303030", borderRadius: "14px" }}>
        <h5 className="fw-bold mb-3">Historial de Pedidos</h5>
        {pedidos.length === 0 ? (
          <p className="small mb-0" style={{ color: "#8C8C8C" }}>No hay pedidos registrados.</p>
        ) : (
          <div className="d-flex flex-column gap-2">
            {pedidos.map((p) => (
              <div key={p.CODIGO_PED} className="p-3 d-flex flex-wrap justify-content-between gap-2" style={{ backgroundColor: "#1C1C1C", borderRadius: "8px" }}>
                <div>
                  <strong>Pedido #{p.CODIGO_PED}</strong> · Estado: <span style={{ color: "#E85D4A" }}>{p.ESTADO_PED}</span>
                  <div className="small" style={{ color: "#8C8C8C" }}>Dirección: {p.DIRECCION_ENVIO}</div>
                </div>
                <div className="fw-bold">${Number(p.TOTAL_PED).toFixed(2)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}