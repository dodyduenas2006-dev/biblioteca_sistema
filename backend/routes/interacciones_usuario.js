// backend/routes/interacciones_usuario.js
const express = require("express");
const router = express.Router();
const db = require("../src/db");

const TIPOS_VALIDOS = [
  "vista_detalle",
  "clic_recomendacion",
  "agregar_carrito",
  "vista_previa",
];

// GET - LISTAR INTERACCIONES (con filtros opcionales ?usuario=, ?libro= y ?tipo=)
router.get("/", async (req, res) => {
  const { usuario, libro, tipo } = req.query;

  try {
    let query = `
      SELECT 
        i.CODIGO_INT,
        i.TIPO_INTERACCION,
        i.DURACION_SEGUNDOS,
        i.FECHA_INTERACCION,
        i.FK_CODIGO_USU,
        u.USERNAME_USU,
        i.FK_CODIGO_LIB,
        l.TITULO_LIB
      FROM interacciones_usuario i
      INNER JOIN usuarios u ON i.FK_CODIGO_USU = u.CODIGO_USU
      INNER JOIN libros l ON i.FK_CODIGO_LIB = l.CODIGO_LIB
      WHERE 1 = 1
    `;

    const params = [];

    if (usuario) {
      query += " AND i.FK_CODIGO_USU = ?";
      params.push(usuario);
    }

    if (libro) {
      query += " AND i.FK_CODIGO_LIB = ?";
      params.push(libro);
    }

    if (tipo) {
      query += " AND i.TIPO_INTERACCION = ?";
      params.push(tipo);
    }

    query += " ORDER BY i.FECHA_INTERACCION DESC, i.CODIGO_INT DESC";

    const [results] = await db.query(query, params);
    res.json(results);
  } catch (err) {
    console.error("Error al obtener las interacciones:", err);
    res.status(500).json({ error: "Error al obtener las interacciones" });
  }
});

// POST - REGISTRAR UNA INTERACCIÓN DE USUARIO
router.post("/", async (req, res) => {
  const { TIPO_INTERACCION, DURACION_SEGUNDOS, FK_CODIGO_USU, FK_CODIGO_LIB } =
    req.body;

  if (!TIPO_INTERACCION || !TIPOS_VALIDOS.includes(TIPO_INTERACCION)) {
    return res.status(400).json({
      error: `TIPO_INTERACCION es obligatorio y debe ser uno de: ${TIPOS_VALIDOS.join(", ")}`,
    });
  }

  if (!FK_CODIGO_USU || !FK_CODIGO_LIB) {
    return res.status(400).json({
      error: "Los campos FK_CODIGO_USU y FK_CODIGO_LIB son obligatorios",
    });
  }

  const duracionVal =
    DURACION_SEGUNDOS !== undefined &&
    DURACION_SEGUNDOS !== null &&
    DURACION_SEGUNDOS !== ""
      ? Number(DURACION_SEGUNDOS)
      : 0;

  if (isNaN(duracionVal) || duracionVal < 0 || !Number.isInteger(duracionVal)) {
    return res.status(400).json({
      error: "DURACION_SEGUNDOS debe ser un número entero mayor o igual a 0",
    });
  }

  try {
    const [results] = await db.query(
      `INSERT INTO interacciones_usuario
         (TIPO_INTERACCION, DURACION_SEGUNDOS, FK_CODIGO_USU, FK_CODIGO_LIB)
       VALUES (?, ?, ?, ?)`,
      [
        TIPO_INTERACCION,
        duracionVal,
        Number(FK_CODIGO_USU),
        Number(FK_CODIGO_LIB),
      ],
    );

    res.status(201).json({
      message: "Interacción registrada exitosamente",
      id: results.insertId,
    });
  } catch (err) {
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        error:
          "El usuario (FK_CODIGO_USU) o el libro (FK_CODIGO_LIB) no existe",
      });
    }
    console.error("Error al registrar la interacción:", err);
    res.status(500).json({ error: "Error al registrar la interacción" });
  }
});

module.exports = router;
