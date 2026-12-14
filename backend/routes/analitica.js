// backend/routes/analitica.js
const express = require("express");
const fs = require("fs");
const path = require("path");
const db = require("../src/db");

const router = express.Router();

// Ruta hacia mineria_datos/resultados
const RESULTADOS_DIR = path.resolve(__dirname, "../../mineria_datos/resultados");

function leerJsonSeguro(rutaArchivo) {
  try {
    if (fs.existsSync(rutaArchivo)) {
      const contenido = fs.readFileSync(rutaArchivo, "utf-8");
      return JSON.parse(contenido);
    }
  } catch (err) {
    console.error("Error leyendo JSON analítico:", rutaArchivo, err.message);
  }
  return null;
}

// GET /api/analitica/resumen -> KPIs en tiempo real desde MySQL
router.get("/resumen", async (req, res) => {
  try {
    const [[lectores]] = await db.query(
      "SELECT COUNT(*) AS total FROM usuarios WHERE ROL_USU = 'Lector' AND ESTADO_USU = 1"
    );
    const [[libros]] = await db.query(
      "SELECT COUNT(*) AS total, COALESCE(SUM(STOCK_LIB), 0) AS stock_total FROM libros WHERE ESTADO_LIB = 1"
    );
    const [[pedidos]] = await db.query(`
      SELECT
        COUNT(*) AS total_pedidos,
        SUM(CASE WHEN ESTADO_PED != 'Cancelado' THEN 1 ELSE 0 END) AS pedidos_validos,
        SUM(CASE WHEN ESTADO_PED = 'Pendiente' THEN 1 ELSE 0 END) AS pedidos_pendientes,
        COALESCE(SUM(CASE WHEN ESTADO_PED != 'Cancelado' THEN TOTAL_PED ELSE 0 END), 0) AS ingresos_totales
      FROM pedidos
    `);
    const [[actividad]] = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM interacciones_usuario) AS total_interacciones,
        (SELECT COUNT(*) FROM historial_busqueda) AS total_busquedas,
        (SELECT COUNT(*) FROM calificaciones) AS total_calificaciones,
        (SELECT COUNT(*) FROM recomendaciones_generadas) AS total_recomendaciones
    `);

    res.json({
      lectores_activos: Number(lectores.total || 0),
      libros_activos: Number(libros.total || 0),
      stock_total: Number(libros.stock_total || 0),
      total_pedidos: Number(pedidos.total_pedidos || 0),
      pedidos_validos: Number(pedidos.pedidos_validos || 0),
      pedidos_pendientes: Number(pedidos.pedidos_pendientes || 0),
      ingresos_totales: Number(pedidos.ingresos_totales || 0),
      total_interacciones: Number(actividad.total_interacciones || 0),
      total_busquedas: Number(actividad.total_busquedas || 0),
      total_calificaciones: Number(actividad.total_calificaciones || 0),
      total_recomendaciones: Number(actividad.total_recomendaciones || 0),
    });
  } catch (error) {
    console.error("Error en GET /api/analitica/resumen:", error);
    res.status(500).json({ error: "Error al obtener resumen analítico" });
  }
});

// GET /api/analitica/tendencias -> Géneros más buscados e interacciones por tipo
router.get("/tendencias", async (req, res) => {
  try {
    const [generosBuscados] = await db.query(`
      SELECT
        COALESCE(NULLIF(TRIM(FILTRO_GENERO), ''), 'Sin filtro de género') AS genero,
        COUNT(*) AS total
      FROM historial_busqueda
      GROUP BY genero
      ORDER BY total DESC
      LIMIT 6
    `);

    const [terminosTop] = await db.query(`
      SELECT
        TRIM(TERMINO_BUSQUEDA) AS termino,
        COUNT(*) AS total
      FROM historial_busqueda
      WHERE TERMINO_BUSQUEDA IS NOT NULL AND TRIM(TERMINO_BUSQUEDA) != ''
      GROUP BY termino
      ORDER BY total DESC
      LIMIT 6
    `);

    const [interaccionesTipo] = await db.query(`
      SELECT
        TIPO_INTERACCION AS tipo,
        COUNT(*) AS total,
        ROUND(AVG(COALESCE(DURACION_SEGUNDOS, 0)), 1) AS duracion_promedio
      FROM interacciones_usuario
      GROUP BY TIPO_INTERACCION
      ORDER BY total DESC
    `);

    const [librosMasVistos] = await db.query(`
      SELECT
        l.CODIGO_LIB,
        l.TITULO_LIB,
        l.STOCK_LIB,
        COUNT(i.CODIGO_INT) AS vistas
      FROM interacciones_usuario i
      INNER JOIN libros l ON l.CODIGO_LIB = i.FK_CODIGO_LIB
      GROUP BY l.CODIGO_LIB, l.TITULO_LIB, l.STOCK_LIB
      ORDER BY vistas DESC
      LIMIT 6
    `);

    res.json({
      generosBuscados,
      terminosTop,
      interaccionesTipo,
      librosMasVistos,
    });
  } catch (error) {
    console.error("Error en GET /api/analitica/tendencias:", error);
    res.status(500).json({ error: "Error al obtener tendencias" });
  }
});

// GET /api/analitica/alertas -> Stock crítico y pedidos pendientes
router.get("/alertas", async (req, res) => {
  try {
    const [stockBajo] = await db.query(`
      SELECT
        l.CODIGO_LIB,
        l.TITULO_LIB,
        l.STOCK_LIB,
        GROUP_CONCAT(DISTINCT g.NOMBRE_GEN SEPARATOR ', ') AS GENEROS,
        COUNT(DISTINCT r.CODIGO_REC) AS en_recomendaciones,
        COUNT(DISTINCT d.CODIGO_LD) AS en_deseados
      FROM libros l
      LEFT JOIN libro_generos lg ON lg.FK_CODIGO_LIB = l.CODIGO_LIB
      LEFT JOIN generos g ON g.CODIGO_GEN = lg.FK_CODIGO_GEN
      LEFT JOIN recomendaciones_generadas r ON r.FK_CODIGO_LIB = l.CODIGO_LIB
      LEFT JOIN lista_deseados d ON d.FK_CODIGO_LIB = l.CODIGO_LIB
      WHERE l.ESTADO_LIB = 1 AND l.STOCK_LIB <= 5
      GROUP BY l.CODIGO_LIB, l.TITULO_LIB, l.STOCK_LIB
      ORDER BY l.STOCK_LIB ASC, en_recomendaciones DESC
      LIMIT 10
    `);

    const [pedidosAntiguos] = await db.query(`
      SELECT
        p.CODIGO_PED,
        p.FECHA_PED,
        p.TOTAL_PED,
        u.USERNAME_USU AS lector
      FROM pedidos p
      INNER JOIN usuarios u ON u.CODIGO_USU = p.FK_CODIGO_USU
      WHERE p.ESTADO_PED = 'Pendiente'
      ORDER BY p.FECHA_PED ASC
      LIMIT 8
    `);

    res.json({
      stockBajo,
      pedidosAntiguos,
    });
  } catch (error) {
    console.error("Error en GET /api/analitica/alertas:", error);
    res.status(500).json({ error: "Error al obtener alertas tempranas" });
  }
});

// GET /api/analitica/modelos -> Lee metricas.json (mysql o demo) + recomendaciones recientes
router.get("/modelos", async (req, res) => {
  try {
    const modoSolicitado = req.query.modo === "demo" ? "demo" : "mysql";
    const metricasMysql = leerJsonSeguro(
      path.join(RESULTADOS_DIR, "mysql", "metricas.json")
    );
    const metricasDemo = leerJsonSeguro(
      path.join(RESULTADOS_DIR, "demo", "metricas.json")
    );

    let metricasActivas =
      modoSolicitado === "demo" ? metricasDemo : metricasMysql;
    let origenEfectivo = modoSolicitado;

    if (!metricasActivas && metricasDemo) {
      metricasActivas = metricasDemo;
      origenEfectivo = "demo";
    }

    const [recomendacionesRecientes] = await db.query(`
      SELECT
        r.CODIGO_REC,
        r.PUNTAJE_PREDICCION,
        r.ALGORITMO_USADO,
        r.FECHA_GENERACION,
        u.USERNAME_USU AS lector,
        l.TITULO_LIB AS libro
      FROM recomendaciones_generadas r
      INNER JOIN usuarios u ON u.CODIGO_USU = r.FK_CODIGO_USU
      INNER JOIN libros l ON l.CODIGO_LIB = r.FK_CODIGO_LIB
      ORDER BY r.PUNTAJE_PREDICCION DESC, r.FECHA_GENERACION DESC
      LIMIT 10
    `);

    res.json({
      origenEfectivo,
      tieneMysql: Boolean(metricasMysql),
      tieneDemo: Boolean(metricasDemo),
      metricas: metricasActivas,
      recomendacionesRecientes,
    });
  } catch (error) {
    console.error("Error en GET /api/analitica/modelos:", error);
    res.status(500).json({ error: "Error al obtener resultados de modelos" });
  }
});

module.exports = router;