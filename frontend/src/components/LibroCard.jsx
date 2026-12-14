// frontend/src/components/LibroCard.jsx

export default function LibroCard({
  libro,
  puntaje,
  algoritmo,
  onVerDetalle,
  onAgregarCarrito,
  onAgregarDeseado,
  onQuitarDeseado,
  textoBotonQuitar = "Quitar",
}) {
  const titulo = libro.TITULO_LIB || "Sin título";
  const precio = Number(libro.PRECIO_LIB ?? 0).toFixed(2);
  const stock = Number(libro.STOCK_LIB ?? 0);
  const disponible = Number(libro.ESTADO_LIB ?? 1) === 1 && stock > 0;

  return (
    <div
      className="card h-100"
      style={{
        backgroundColor: "#242424",
        border: "1px solid #303030",
        borderRadius: "12px",
        color: "#F2F0EA",
      }}
    >
      <div
        className="d-flex align-items-center justify-content-center overflow-hidden"
        style={{
          height: "190px",
          backgroundColor: "#1C1C1C",
          borderTopLeftRadius: "12px",
          borderTopRightRadius: "12px",
        }}
      >
        {libro.PORTADA_URL ? (
          <img
            src={libro.PORTADA_URL}
            alt={titulo}
            className="w-100 h-100"
            style={{ objectFit: "cover" }}
          />
        ) : (
          <span className="small" style={{ color: "#8C8C8C" }}>
            Sin portada
          </span>
        )}
      </div>

      <div className="card-body d-flex flex-column gap-2">
        <div className="d-flex justify-content-between align-items-start gap-2">
          <h6 className="card-title fw-bold mb-0">{titulo}</h6>
          <span className="fw-bold" style={{ color: "#E85D4A" }}>
            ${precio}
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

        {puntaje !== undefined && puntaje !== null && (
          <div className="small" style={{ color: "#E85D4A" }}>
            Afinidad: {Number(puntaje).toFixed(2)}
            {algoritmo ? ` · ${algoritmo}` : ""}
          </div>
        )}

        <div className="small" style={{ color: disponible ? "#9CA3AF" : "#E85D4A" }}>
          {disponible ? `Stock disponible: ${stock}` : "No disponible / Agotado"}
        </div>

        <div className="mt-auto pt-2 d-flex flex-wrap gap-2">
          {onVerDetalle && (
            <button
              type="button"
              className="btn btn-sm flex-grow-1"
              style={{
                backgroundColor: "#2E2E2E",
                borderColor: "#444444",
                color: "#F2F0EA",
              }}
              onClick={() => onVerDetalle(libro)}
            >
              Detalle
            </button>
          )}

          {onAgregarCarrito && (
            <button
              type="button"
              className="btn btn-sm flex-grow-1"
              disabled={!disponible}
              style={{
                backgroundColor: "#E85D4A",
                borderColor: "#E85D4A",
                color: "#F2F0EA",
              }}
              onClick={() => onAgregarCarrito(libro)}
            >
              + Carrito
            </button>
          )}

          {onAgregarDeseado && (
            <button
              type="button"
              className="btn btn-sm"
              style={{
                backgroundColor: "#1C1C1C",
                borderColor: "#363636",
                color: "#F2F0EA",
              }}
              onClick={() => onAgregarDeseado(libro)}
            >
              Deseados
            </button>
          )}

          {onQuitarDeseado && (
            <button
              type="button"
              className="btn btn-sm"
              style={{
                backgroundColor: "rgba(232, 93, 74, 0.16)",
                borderColor: "#E85D4A",
                color: "#F2F0EA",
              }}
              onClick={() => onQuitarDeseado(libro)}
            >
              {textoBotonQuitar}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}