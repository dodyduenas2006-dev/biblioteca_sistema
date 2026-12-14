// backend/routes/recomendaciones_generada.js
const express = require("express");
const router = express.Router();
const db = require("../src/db");

// GET - LISTAR RECOMENDACIONES (con filtros opcionales ?usuario= y ?algoritmo=)
router.get("/", async (req, res) => {
  const { usuario, algoritmo } = req.query;

  try {
    let query = `
      SELECT 
        r.CODIGO_REC,
        r.PUNTAJE_PREDICCION,
        r.ALGORITMO_USADO,
        r.FECHA_GENERACION,
        r.FK_CODIGO_USU,
        u.USERNAME_USU,
        r.FK_CODIGO_LIB,
        l.TITULO_LIB,
        l.PRECIO_LIB,
        l.PORTADA_URL
      FROM recomendaciones_generadas r
      INNER JOIN usuarios u ON r.FK_CODIGO_USU = u.CODIGO_USU
      INNER JOIN libros l ON r.FK_CODIGO_LIB = l.CODIGO_LIB
      WHERE 1 = 1
    `;

    const params = [];

    if (usuario) {
      query += " AND r.FK_CODIGO_USU = ?";
      params.push(usuario);
    }

    if (algoritmo && algoritmo.trim() !== "") {
      query += " AND r.ALGORITMO_USADO = ?";
      params.push(algoritmo.trim());
    }

    query += " ORDER BY r.PUNTAJE_PREDICCION DESC, r.CODIGO_REC DESC";

    const [results] = await db.query(query, params);
    res.json(results);
  } catch (err) {
    console.error("Error al obtener las recomendaciones:", err);
    res.status(500).json({ error: "Error al obtener las recomendaciones" });
  }
});

// GET - OBTENER RECOMENDACIONES DE UN USUARIO POR ID
router.get("/usuario/:idUsu", async (req, res) => {
  const { idUsu } = req.params;
  const { limite } = req.query;

  try {
    let query = `
      SELECT 
        r.CODIGO_REC,
        r.PUNTAJE_PREDICCION,
        r.ALGORITMO_USADO,
        r.FECHA_GENERACION,
        r.FK_CODIGO_USU,
        r.FK_CODIGO_LIB,
        l.TITULO_LIB,
        l.ISBN_LIB,
        l.ANIO_PUBLICACION,
        l.PRECIO_LIB,
        l.STOCK_LIB,
        l.PORTADA_URL
      FROM recomendaciones_generadas r
      INNER JOIN libros l ON r.FK_CODIGO_LIB = l.CODIGO_LIB
      WHERE r.FK_CODIGO_USU = ?
      ORDER BY r.PUNTAJE_PREDICCION DESC, r.FECHA_GENERACION DESC
    `;

    const params = [idUsu];

    if (limite && !isNaN(Number(limite)) && Number(limite) > 0) {
      query += " LIMIT ?";
      params.push(Number(limite));
    }

    const [results] = await db.query(query, params);
    res.json(results);
  } catch (err) {
    console.error("Error al obtener recomendaciones del usuario:", err);
    res
      .status(500)
      .json({ error: "Error al obtener recomendaciones del usuario" });
  }
});

// POST - GUARDAR UNA RECOMENDACIÓN INDIVIDUAL
router.post("/", async (req, res) => {
  const { PUNTAJE_PREDICCION, ALGORITMO_USADO, FK_CODIGO_USU, FK_CODIGO_LIB } =
    req.body;

  const puntaje = Number(PUNTAJE_PREDICCION);
  if (
    !FK_CODIGO_USU ||
    !FK_CODIGO_LIB ||
    !ALGORITMO_USADO ||
    ALGORITMO_USADO.trim() === "" ||
    isNaN(puntaje)
  ) {
    return res.status(400).json({
      error:
        "FK_CODIGO_USU, FK_CODIGO_LIB, ALGORITMO_USADO y PUNTAJE_PREDICCION numérico son obligatorios",
    });
  }

  try {
    const [results] = await db.query(
      `INSERT INTO recomendaciones_generadas
         (PUNTAJE_PREDICCION, ALGORITMO_USADO, FK_CODIGO_USU, FK_CODIGO_LIB)
       VALUES (?, ?, ?, ?)`,
      [
        puntaje,
        ALGORITMO_USADO.trim(),
        Number(FK_CODIGO_USU),
        Number(FK_CODIGO_LIB),
      ],
    );

    res.status(201).json({
      message: "Recomendación registrada exitosamente",
      id: results.insertId,
    });
  } catch (err) {
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        error:
          "El usuario (FK_CODIGO_USU) o el libro (FK_CODIGO_LIB) no existe",
      });
    }
    console.error("Error al guardar recomendación:", err);
    res.status(500).json({ error: "Error al guardar recomendación" });
  }
});

// POST /lote - CARGAR UN LOTE DE RECOMENDACIONES (útil para exportar desde modelos de minería)
router.post("/lote", async (req, res) => {
  const { recomendaciones } = req.body;

  if (!Array.isArray(recomendaciones) || recomendaciones.length === 0) {
    return res.status(400).json({
      error:
        "Debe enviar un arreglo 'recomendaciones' con al menos un elemento",
    });
  }

  const filas = [];
  for (const rec of recomendaciones) {
    const puntaje = Number(rec.PUNTAJE_PREDICCION);
    if (
      !rec.FK_CODIGO_USU ||
      !rec.FK_CODIGO_LIB ||
      !rec.ALGORITMO_USADO ||
      String(rec.ALGORITMO_USADO).trim() === "" ||
      isNaN(puntaje)
    ) {
      return res.status(400).json({
        error:
          "Cada recomendación debe tener FK_CODIGO_USU, FK_CODIGO_LIB, ALGORITMO_USADO y PUNTAJE_PREDICCION numérico",
      });
    }
    filas.push([
      puntaje,
      String(rec.ALGORITMO_USADO).trim(),
      Number(rec.FK_CODIGO_USU),
      Number(rec.FK_CODIGO_LIB),
    ]);
  }

  try {
    const [results] = await db.query(
      `INSERT INTO recomendaciones_generadas
         (PUNTAJE_PREDICCION, ALGORITMO_USADO, FK_CODIGO_USU, FK_CODIGO_LIB)
       VALUES ?`,
      [filas],
    );

    res.status(201).json({
      message: "Lote de recomendaciones guardado exitosamente",
      insertados: results.affectedRows,
    });
  } catch (err) {
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        error:
          "Uno de los usuarios o libros referenciados en el lote no existe",
      });
    }
    console.error("Error al guardar lote de recomendaciones:", err);
    res.status(500).json({ error: "Error al guardar lote de recomendaciones" });
  }
});

module.exports = router;
