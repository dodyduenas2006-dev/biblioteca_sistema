// frontend/src/pages/DashboardAnalitico.jsx
import { useEffect, useState } from "react";
import api from "../api/axios";

export default function DashboardAnalitico() {
  const [resumen, setResumen] = useState(null);
  const [tendencias, setTendencias] = useState(null);
  const [alertas, setAlertas] = useState(null);
  const [modelos, setModelos] = useState(null);
  const [modoModelos, setModoModelos] = useState("mysql");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargarDatos = async (modo = modoModelos) => {
    setCargando(true);
    setError("");
    try {
      const [resRes, resTend, resAlert, resMod] = await Promise.all([
        api.get("/analitica/resumen"),
        api.get("/analitica/tendencias"),
        api.get("/analitica/alertas"),
        api.get(`/analitica/modelos?modo=${modo}`),
      ]);
      setResumen(resRes.data);
      setTendencias(resTend.data);
      setAlertas(resAlert.data);
      setModelos(resMod.data);
    } catch (err) {
      console.error(err);
      setError("No se pudo cargar la información analítica del servidor.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos(modoModelos);
  }, [modoModelos]);

  const cardStyle = {
    backgroundColor: "#242424",
    border: "1px solid #303030",
    borderRadius: "14px",
    color: "#F2F0EA",
  };

  const metricas = modelos?.metricas || {};
  const rf = metricas?.random_forest || {};
  const apriori = metricas?.asociacion || {};
  const clustering = metricas?.clustering || {};

  const maxInteraccion = Math.max(
    1,
    ...(tendencias?.interaccionesTipo?.map((i) => Number(i.total)) || [1])
  );

  return (
    <div className="d-flex flex-column gap-4 text-start">
      {/* Encabezado */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div>
          <h4 className="fw-bold mb-1">Dashboard Analítico y Minería de Datos</h4>
          <p className="small mb-0" style={{ color: "#8C8C8C" }}>
            Segmentación de lectores, reglas de recomendación, tendencias y alertas tempranas.
          </p>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <div className="btn-group" role="group">
            <button
              type="button"
              className="btn btn-sm"
              style={{
                backgroundColor: modoModelos === "mysql" ? "#E85D4A" : "#242424",
                color: "#F2F0EA",
                border: "1px solid #363636",
              }}
              onClick={() => setModoModelos("mysql")}
            >
              Datos Reales (Aiven)
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{
                backgroundColor: modoModelos === "demo" ? "#E85D4A" : "#242424",
                color: "#F2F0EA",
                border: "1px solid #363636",
              }}
              onClick={() => setModoModelos("demo")}
            >
              Simulación Demo
            </button>
          </div>

          <button
            type="button"
            className="btn btn-sm"
            style={{
              backgroundColor: "#242424",
              color: "#F2F0EA",
              border: "1px solid #363636",
            }}
            onClick={() => cargarDatos(modoModelos)}
            disabled={cargando}
          >
            Actualizar
          </button>
        </div>
      </div>

      {error && (
        <div
          className="alert py-2 px-3 small mb-0"
          style={{
            backgroundColor: "rgba(232,93,74,0.15)",
            border: "1px solid #E85D4A",
            color: "#F2F0EA",
          }}
        >
          {error}
        </div>
      )}

      {cargando ? (
        <div className="p-4 small" style={{ color: "#8C8C8C" }}>
          Cargando métricas y resultados analíticos...
        </div>
      ) : (
        <>
          {/* BLOQUE 1: KPIs principales */}
          <div className="row g-3">
            {[
              {
                titulo: "Lectores Activos",
                valor: resumen?.lectores_activos ?? 0,
                sub: `${resumen?.total_interacciones ?? 0} interacciones`,
              },
              {
                titulo: "Catálogo Activo",
                valor: resumen?.libros_activos ?? 0,
                sub: `${resumen?.stock_total ?? 0} unidades en stock`,
              },
              {
                titulo: "Pedidos Válidos",
                valor: resumen?.pedidos_validos ?? 0,
                sub: `$${Number(resumen?.ingresos_totales || 0).toFixed(2)} acumulados`,
              },
              {
                titulo: "Recomendaciones",
                valor: resumen?.total_recomendaciones ?? 0,
                sub: `${resumen?.total_busquedas ?? 0} búsquedas registradas`,
              },
            ].map((kpi, idx) => (
              <div className="col-12 col-sm-6 col-xl-3" key={idx}>
                <div className="p-3 h-100" style={cardStyle}>
                  <div className="small" style={{ color: "#8C8C8C" }}>
                    {kpi.titulo}
                  </div>
                  <h4 className="fw-bold my-1">{kpi.valor}</h4>
                  <div className="small" style={{ color: "#9CA3AF" }}>
                    {kpi.sub}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Origen de métricas */}
          <div
            className="p-3 d-flex flex-wrap justify-content-between align-items-center gap-2"
            style={{
              backgroundColor: "#242424",
              border: "1px solid #303030",
              borderLeft: "4px solid #E85D4A",
              borderRadius: "12px",
            }}
          >
            <div className="small">
              <strong>Origen de métricas: </strong>
              <span
                className="badge"
                style={{
                  backgroundColor:
                    modelos?.origenEfectivo === "demo" ? "#D97706" : "#15803D",
                }}
              >
                {modelos?.origenEfectivo === "demo"
                  ? "Sintético (--demo)"
                  : "Aiven (Solo lectura)"}
              </span>
              {metricas?.origen && (
                <span className="ms-2" style={{ color: "#8C8C8C" }}>
                  ({metricas.origen})
                </span>
              )}
            </div>
            <div className="small" style={{ color: "#8C8C8C" }}>
              Ejecuta <code>python mineria_datos/ejecutar.py</code> para actualizar métricas.
            </div>
          </div>

          {/* BLOQUE 2: Clustering y Algoritmos */}
          <div className="row g-3">
            <div className="col-12 col-lg-7">
              <div className="p-4 h-100" style={cardStyle}>
                <h6 className="fw-bold mb-3">
                  Segmentación de Lectores (K-Means Clustering)
                </h6>

                {clustering?.entrenado && clustering?.segmentos?.length > 0 ? (
                  <div className="table-responsive">
                    <table className="table table-dark table-hover align-middle mb-0 small">
                      <thead>
                        <tr style={{ color: "#8C8C8C" }}>
                          <th>Segmento</th>
                          <th className="text-center">Lectores</th>
                          <th className="text-center">Pedidos Prom.</th>
                          <th className="text-center">Interacc. Prom.</th>
                          <th className="text-end">Gasto Prom.</th>
                        </tr>
                      </thead>
                      <tbody>
                        {clustering.segmentos.map((seg, i) => (
                          <tr key={i}>
                            <td>
                              <div className="fw-semibold">{seg.segmento}</div>
                              <div
                                className="progress mt-1"
                                style={{ height: "5px", backgroundColor: "#171717" }}
                              >
                                <div
                                  className="progress-bar"
                                  style={{
                                    width: `${seg.porcentaje}%`,
                                    backgroundColor: "#E85D4A",
                                  }}
                                />
                              </div>
                            </td>
                            <td className="text-center">
                              {seg.cantidad_lectores} ({seg.porcentaje}%)
                            </td>
                            <td className="text-center">{seg.pedidos_promedio}</td>
                            <td className="text-center">
                              {seg.interacciones_promedio}
                            </td>
                            <td className="text-end">
                              ${Number(seg.gasto_promedio || 0).toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="small mb-0" style={{ color: "#8C8C8C" }}>
                    {clustering?.motivo ||
                      "No hay datos de segmentación disponibles aún."}
                  </p>
                )}
              </div>
            </div>

            <div className="col-12 col-lg-5">
              <div className="p-4 h-100 d-flex flex-column gap-3" style={cardStyle}>
                <h6 className="fw-bold mb-0">Modelos de Recomendación</h6>

                <div
                  className="p-3"
                  style={{ backgroundColor: "#1C1C1C", borderRadius: "10px" }}
                >
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="fw-semibold small">
                      Clasificación (Random Forest)
                    </span>
                    <span
                      className="badge"
                      style={{
                        backgroundColor:
                          rf?.estado === "ok" ? "#15803D" : "#404040",
                      }}
                    >
                      {rf?.estado || "sin ejecutar"}
                    </span>
                  </div>
                  {rf?.estado === "ok" ? (
                    <div className="small mt-2" style={{ color: "#D4D2CC" }}>
                      ROC-AUC: <strong>{Number(rf.roc_auc).toFixed(4)}</strong> ·
                      F1 Clase 1:{" "}
                      <strong>
                        {Number(
                          rf.reporte_clasificacion?.["1"]?.["f1-score"] || 0
                        ).toFixed(4)}
                      </strong>{" "}
                      · Pares: <strong>{rf.pares}</strong>
                    </div>
                  ) : (
                    <div className="small mt-1" style={{ color: "#8C8C8C" }}>
                      {rf?.motivo || "Datos insuficientes para entrenar."}
                    </div>
                  )}
                </div>

                <div
                  className="p-3"
                  style={{ backgroundColor: "#1C1C1C", borderRadius: "10px" }}
                >
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="fw-semibold small">
                      Asociación (Apriori)
                    </span>
                    <span
                      className="badge"
                      style={{
                        backgroundColor:
                          apriori?.estado === "ok" ? "#15803D" : "#404040",
                      }}
                    >
                      {apriori?.reglas_utiles ?? 0} reglas
                    </span>
                  </div>
                  <div className="small mt-1" style={{ color: "#8C8C8C" }}>
                    Cestas multilibro: <strong>{apriori?.cestas_multilibro ?? 0}</strong>
                    {apriori?.lift_maximo ? (
                      <>
                        {" "}
                        · Lift máx:{" "}
                        <strong>{Number(apriori.lift_maximo).toFixed(2)}</strong>
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* BLOQUE 3: Tendencias */}
          <div className="row g-3">
            <div className="col-12 col-lg-6">
              <div className="p-4 h-100" style={cardStyle}>
                <h6 className="fw-bold mb-3">Interacciones por Tipo</h6>
                {tendencias?.interaccionesTipo?.length > 0 ? (
                  tendencias.interaccionesTipo.map((item, idx) => {
                    const pct = Math.round(
                      (Number(item.total) / maxInteraccion) * 100
                    );
                    return (
                      <div key={idx} className="mb-3">
                        <div className="d-flex justify-content-between small">
                          <span>{item.tipo.replaceAll("_", " ")}</span>
                          <span>
                            <strong>{item.total}</strong>{" "}
                            <span style={{ color: "#8C8C8C" }}>
                              ({item.duracion_promedio}s prom.)
                            </span>
                          </span>
                        </div>
                        <div
                          className="progress mt-1"
                          style={{ height: "7px", backgroundColor: "#171717" }}
                        >
                          <div
                            className="progress-bar"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: "#E85D4A",
                            }}
                          />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="small mb-0" style={{ color: "#8C8C8C" }}>
                    Sin interacciones registradas.
                  </p>
                )}
              </div>
            </div>

            <div className="col-12 col-lg-6">
              <div className="p-4 h-100" style={cardStyle}>
                <h6 className="fw-bold mb-3">
                  Géneros y Términos Más Buscados
                </h6>
                <div className="row g-3">
                  <div className="col-6">
                    <div
                      className="text-uppercase fw-semibold mb-2"
                      style={{ fontSize: "0.72rem", color: "#8C8C8C" }}
                    >
                      Géneros filtrados
                    </div>
                    {(tendencias?.generosBuscados || []).map((g, idx) => (
                      <div
                        key={idx}
                        className="d-flex justify-content-between py-1 small"
                        style={{ borderBottom: "1px solid #2E2E2E" }}
                      >
                        <span className="text-truncate me-2">{g.genero}</span>
                        <span className="badge" style={{ backgroundColor: "#171717" }}>
                          {g.total}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="col-6">
                    <div
                      className="text-uppercase fw-semibold mb-2"
                      style={{ fontSize: "0.72rem", color: "#8C8C8C" }}
                    >
                      Términos frecuentes
                    </div>
                    {(tendencias?.terminosTop || []).length > 0 ? (
                      tendencias.terminosTop.map((t, idx) => (
                        <div
                          key={idx}
                          className="d-flex justify-content-between py-1 small"
                          style={{ borderBottom: "1px solid #2E2E2E" }}
                        >
                          <span className="text-truncate me-2">{t.termino}</span>
                          <span
                            className="badge"
                            style={{ backgroundColor: "#E85D4A" }}
                          >
                            {t.total}
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="small" style={{ color: "#8C8C8C" }}>
                        Sin términos registrados.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* BLOQUE 4: Alertas Tempranas */}
          <div className="p-4" style={cardStyle}>
            <h6 className="fw-bold mb-3">
              Alertas Tempranas de Inventario (Stock ≤ 5)
            </h6>
            {alertas?.stockBajo?.length > 0 ? (
              <div className="table-responsive">
                <table className="table table-dark table-sm table-hover align-middle mb-0 small">
                  <thead>
                    <tr style={{ color: "#8C8C8C" }}>
                      <th>Libro</th>
                      <th>Género(s)</th>
                      <th className="text-center">Stock</th>
                      <th className="text-center">En Recomendaciones</th>
                      <th className="text-center">En Deseados</th>
                      <th className="text-end">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {alertas.stockBajo.map((libro) => {
                      const urgente =
                        Number(libro.STOCK_LIB) === 0 ||
                        Number(libro.en_recomendaciones) > 0;
                      return (
                        <tr key={libro.CODIGO_LIB}>
                          <td className="fw-semibold">{libro.TITULO_LIB}</td>
                          <td style={{ color: "#8C8C8C" }}>
                            {libro.GENEROS || "N/A"}
                          </td>
                          <td className="text-center">
                            <span
                              className={`badge ${
                                Number(libro.STOCK_LIB) === 0
                                  ? "bg-danger"
                                  : "bg-warning text-dark"
                              }`}
                            >
                              {libro.STOCK_LIB}
                            </span>
                          </td>
                          <td className="text-center">
                            {libro.en_recomendaciones}
                          </td>
                          <td className="text-center">{libro.en_deseados}</td>
                          <td className="text-end">
                            <span
                              className={`badge ${
                                urgente ? "bg-danger" : "bg-secondary"
                              }`}
                            >
                              {urgente ? "Reabastecer" : "Monitorear"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="small mb-0" style={{ color: "#8C8C8C" }}>
                No hay libros activos con stock crítico.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}