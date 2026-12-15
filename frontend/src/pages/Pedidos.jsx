// frontend/src/pages/Pedidos.jsx
import { useEffect, useState } from "react";
import api from "../api/axios";
import {
  obtenerUsuarioActual,
  obtenerClaveCarrito,
  leerCarritoUsuario,
  guardarCarritoUsuario,
  vaciarCarritoUsuario,
} from "../utils/carrito";

function mensajeAmigableError(err, fallback) {
  const msg =
    err?.response?.data?.error ||
    err?.response?.data?.message ||
    "";

  if (!msg) return fallback;

  // Evita mostrar nombres técnicos de columnas de BD al usuario
  if (
    msg.includes("FK_CODIGO_USU") ||
    msg.includes("DIRECCION_ENVIO") ||
    msg.includes("CODIGO_") ||
    msg.includes("ER_")
  ) {
    return fallback;
  }

  return msg;
}

export default function Pedidos() {
  const [usuario, setUsuario] = useState(() => obtenerUsuarioActual());
  const [claveActiva, setClaveActiva] = useState(() => obtenerClaveCarrito());
  const [carrito, setCarrito] = useState(() => leerCarritoUsuario());
  const [pedidos, setPedidos] = useState([]);
  const [detalleSeleccionado, setDetalleSeleccionado] = useState(null);
  const [direccionEnvio, setDireccionEnvio] = useState("");
  const [metodoPago, setMetodoPago] = useState("Transferencia");
  const [cargandoPedidos, setCargandoPedidos] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const sync = () => {
      const nuevoUsuario = obtenerUsuarioActual();
      const nuevaClave = obtenerClaveCarrito();
      setUsuario(nuevoUsuario);
      setClaveActiva(nuevaClave);
      setCarrito(leerCarritoUsuario());
      setDetalleSeleccionado(null);
    };

    sync();
    window.addEventListener("sesion-actualizada", sync);
    window.addEventListener("carrito-actualizado", sync);
    window.addEventListener("storage", sync);

    return () => {
      window.removeEventListener("sesion-actualizada", sync);
      window.removeEventListener("carrito-actualizado", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const idUsuario = usuario?.CODIGO_USU ?? usuario?.codigo_usu ?? usuario?.id;

  const cargarPedidos = async (uid) => {
    if (!uid) {
      setPedidos([]);
      return;
    }
    setCargandoPedidos(true);
    try {
      const { data } = await api.get("/pedidos", {
        params: { usuario: uid },
      });
      setPedidos(Array.isArray(data) ? data : []);
    } catch {
      setPedidos([]);
    } finally {
      setCargandoPedidos(false);
    }
  };

  useEffect(() => {
    cargarPedidos(idUsuario);
  }, [idUsuario]);

  const cambiarCantidad = (idLibro, delta) => {
    const actual = leerCarritoUsuario();
    const actualizado = actual
      .map((item) => {
        if (Number(item.FK_CODIGO_LIB) !== Number(idLibro)) return item;
        const nuevaCantidad = Number(item.CANTIDAD_DP || 1) + delta;
        return { ...item, CANTIDAD_DP: nuevaCantidad };
      })
      .filter((item) => Number(item.CANTIDAD_DP) > 0);

    const guardados = guardarCarritoUsuario(actualizado);
    setCarrito(guardados);
  };

  const quitarItem = (idLibro) => {
    const actual = leerCarritoUsuario();
    const actualizado = actual.filter(
      (item) => Number(item.FK_CODIGO_LIB) !== Number(idLibro)
    );
    const guardados = guardarCarritoUsuario(actualizado);
    setCarrito(guardados);
  };

  const subtotal = carrito.reduce(
    (acc, item) =>
      acc + Number(item.PRECIO_LIB || 0) * Number(item.CANTIDAD_DP || 1),
    0
  );

  const handleConfirmarPedido = async (e) => {
    e.preventDefault();
    setMensaje("");
    setError("");

    if (!idUsuario) {
      setError("Debes iniciar sesión para confirmar tu compra.");
      return;
    }
    if (carrito.length === 0) {
      setError("Tu carrito está vacío.");
      return;
    }
    if (!direccionEnvio.trim()) {
      setError("Por favor ingresa una dirección de envío.");
      return;
    }

    setEnviando(true);
    try {
      const itemsPayload = carrito.map((item) => ({
        FK_CODIGO_LIB: Number(item.FK_CODIGO_LIB),
        CANTIDAD_DP: Number(item.CANTIDAD_DP || 1),
        PRECIO_UNITARIO_DP: Number(item.PRECIO_LIB || 0),
      }));

      await api.post("/pedidos", {
        FK_CODIGO_USU: Number(idUsuario),
        DIRECCION_ENVIO_PED: direccionEnvio.trim(),
        DIRECCION_ENVIO: direccionEnvio.trim(),
        METODO_PAGO_PED: metodoPago,
        items: itemsPayload,
      });

      vaciarCarritoUsuario();
      setCarrito([]);
      setDireccionEnvio("");
      setMensaje("Compra realizada con éxito.");
      await cargarPedidos(idUsuario);
    } catch (err) {
      setError(
        mensajeAmigableError(
          err,
          "No se pudo completar la compra. Revisa la dirección e inténtalo de nuevo."
        )
      );
    } finally {
      setEnviando(false);
    }
  };

  const handleVerDetallePedido = async (codigoPed) => {
    setError("");
    try {
      const { data } = await api.get(`/pedidos/${codigoPed}`);
      setDetalleSeleccionado(data);
    } catch (err) {
      setError(
        mensajeAmigableError(
          err,
          "No se pudo cargar el detalle del pedido."
        )
      );
    }
  };

  return (
    <div className="d-flex flex-column gap-4 text-start" key={claveActiva}>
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

      <section
        className="p-4"
        style={{
          backgroundColor: "#242424",
          border: "1px solid #303030",
          borderRadius: "14px",
        }}
      >
        <h4 className="fw-bold mb-3">Carrito y Compra</h4>

        {carrito.length === 0 ? (
          <p className="small mb-0" style={{ color: "#8C8C8C" }}>
            No hay libros en el carrito.
          </p>
        ) : (
          <>
            <div className="table-responsive mb-3">
              <table className="table table-dark table-sm align-middle mb-0">
                <thead>
                  <tr>
                    <th>Libro</th>
                    <th>Precio</th>
                    <th>Cantidad</th>
                    <th>Subtotal</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {carrito.map((item) => {
                    const cant = Number(item.CANTIDAD_DP || 1);
                    const precio = Number(item.PRECIO_LIB || 0);
                    return (
                      <tr key={item.FK_CODIGO_LIB}>
                        <td>{item.TITULO_LIB}</td>
                        <td>${precio.toFixed(2)}</td>
                        <td>
                          <div className="d-flex align-items-center gap-1">
                            <button
                              type="button"
                              className="btn btn-sm btn-murcielago-ghost px-2 py-0"
                              onClick={() =>
                                cambiarCantidad(item.FK_CODIGO_LIB, -1)
                              }
                            >
                              -
                            </button>
                            <span className="px-2 small">{cant}</span>
                            <button
                              type="button"
                              className="btn btn-sm btn-murcielago-ghost px-2 py-0"
                              onClick={() =>
                                cambiarCantidad(item.FK_CODIGO_LIB, 1)
                              }
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td>${(precio * cant).toFixed(2)}</td>
                        <td className="text-end">
                          <button
                            type="button"
                            className="btn btn-sm btn-murcielago-soft"
                            onClick={() => quitarItem(item.FK_CODIGO_LIB)}
                          >
                            Quitar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <form onSubmit={handleConfirmarPedido} className="row g-3">
              <div className="col-12 col-md-6">
                <label className="form-label small" style={{ color: "#8C8C8C" }}>
                  Dirección de envío
                </label>
                <input
                  type="text"
                  className="form-control form-control-sm dark-input"
                  placeholder="Ej. Av. Principal y Calle 10"
                  value={direccionEnvio}
                  onChange={(e) => setDireccionEnvio(e.target.value)}
                  required
                />
              </div>

              <div className="col-12 col-md-4">
                <label className="form-label small" style={{ color: "#8C8C8C" }}>
                  Método de pago
                </label>
                <select
                  className="form-select form-select-sm dark-input"
                  value={metodoPago}
                  onChange={(e) => setMetodoPago(e.target.value)}
                >
                  <option value="Transferencia">Transferencia</option>
                  <option value="Efectivo">Efectivo</option>
                  <option value="Tarjeta">Tarjeta</option>
                </select>
              </div>

              <div className="col-12 col-md-2 d-flex flex-column justify-content-end">
                <div className="small fw-bold mb-1">
                  Total: ${subtotal.toFixed(2)}
                </div>
                <button
                  type="submit"
                  className="btn btn-sm btn-murcielago w-100"
                  disabled={enviando}
                >
                  {enviando ? "Guardando..." : "Confirmar"}
                </button>
              </div>
            </form>
          </>
        )}
      </section>

      <section
        className="p-4"
        style={{
          backgroundColor: "#242424",
          border: "1px solid #303030",
          borderRadius: "14px",
        }}
      >
        <h5 className="fw-bold mb-3">Historial de Pedidos</h5>

        {!idUsuario ? (
          <p className="small mb-0" style={{ color: "#8C8C8C" }}>
            Inicia sesión para consultar tus pedidos realizados.
          </p>
        ) : cargandoPedidos ? (
          <p className="small mb-0" style={{ color: "#8C8C8C" }}>
            Cargando pedidos...
          </p>
        ) : pedidos.length === 0 ? (
          <p className="small mb-0" style={{ color: "#8C8C8C" }}>
            Aún no tienes pedidos registrados.
          </p>
        ) : (
          <div className="table-responsive">
            <table className="table table-dark table-sm align-middle mb-0">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th>Total</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {pedidos.map((ped) => (
                  <tr key={ped.CODIGO_PED}>
                    <td>#{ped.CODIGO_PED}</td>
                    <td>
                      {ped.FECHA_PED
                        ? new Date(ped.FECHA_PED).toLocaleDateString()
                        : "-"}
                    </td>
                    <td>{ped.ESTADO_PED}</td>
                    <td>${Number(ped.TOTAL_PED || 0).toFixed(2)}</td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-sm btn-murcielago-ghost"
                        onClick={() => handleVerDetallePedido(ped.CODIGO_PED)}
                      >
                        Ver detalle
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {detalleSeleccionado && (
          <div
            className="mt-3 p-3"
            style={{
              backgroundColor: "#1C1C1C",
              border: "1px solid #303030",
              borderRadius: "10px",
            }}
          >
            <div className="d-flex justify-content-between align-items-center mb-2">
              <strong className="small">
                Detalle del pedido #{detalleSeleccionado.CODIGO_PED}
              </strong>
              <button
                type="button"
                className="btn btn-sm btn-murcielago-ghost"
                onClick={() => setDetalleSeleccionado(null)}
              >
                Cerrar
              </button>
            </div>
            {Array.isArray(detalleSeleccionado.detalles) &&
            detalleSeleccionado.detalles.length > 0 ? (
              <ul className="list-unstyled small mb-0">
                {detalleSeleccionado.detalles.map((d) => (
                  <li key={d.CODIGO_DP} className="py-1">
                    {d.TITULO_LIB || `Libro #${d.FK_CODIGO_LIB}`} —{" "}
                    {d.CANTIDAD_DP} x ${Number(d.PRECIO_UNITARIO_DP || 0).toFixed(2)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="small mb-0" style={{ color: "#8C8C8C" }}>
                Sin líneas de detalle disponibles.
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}