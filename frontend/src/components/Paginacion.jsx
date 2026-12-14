// frontend/src/components/Paginacion.jsx

export default function Paginacion({
  paginaActual,
  totalPaginas,
  totalItems,
  onCambiarPagina,
}) {
  if (totalPaginas <= 1) return null;

  return (
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-3 mt-2" style={{ borderTop: "1px solid #2E2E2E" }}>
      <span className="small" style={{ color: "#8C8C8C" }}>
        Página {paginaActual} de {totalPaginas} · {totalItems} registros
      </span>

      <div className="d-flex align-items-center gap-2">
        <button
          type="button"
          className="btn btn-sm"
          disabled={paginaActual <= 1}
          style={{
            backgroundColor: "#1C1C1C",
            borderColor: "#363636",
            color: "#F2F0EA",
          }}
          onClick={() => onCambiarPagina(paginaActual - 1)}
        >
          Anterior
        </button>

        <button
          type="button"
          className="btn btn-sm"
          disabled={paginaActual >= totalPaginas}
          style={{
            backgroundColor: "#E85D4A",
            borderColor: "#E85D4A",
            color: "#F2F0EA",
          }}
          onClick={() => onCambiarPagina(paginaActual + 1)}
        >
          Siguiente
        </button>
      </div>
    </div>
  );
}