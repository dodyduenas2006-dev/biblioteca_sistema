// backend/routes/historial_busqueda.js
const express = require("express");
const router = express.Router();
const db = require("../src/db");

// GET - LISTAR HISTORIAL DE BÚSQUEDA (con filtros opcionales ?usuario= y ?termino=)
router.get("/", async (req, res) => {
  const { usuario, termino } = req.query;

  try {
    let query = `
      SELECT 
        hb.CODIGO_BUS,
        hb.TERMINO_BUSQUEDA,
        hb.FILTRO_GENERO,
        hb.RESULTADOS_ENCONTRADOS,
        hb.FECHA_BUSQUEDA,
        hb.FK_CODIGO_USU,
        u.USERNAME_USU
      FROM historial_busqueda hb
      LEFT JOIN usuarios u ON hb.FK_CODIGO_USU = u.CODIGO_USU
      WHERE 1 = 1
    `;

    const params = [];

    if (usuario) {
      query += " AND hb.FK_CODIGO_USU = ?";
      params.push(usuario);
    }

    if (termino && termino.trim() !== "") {
      query += " AND hb.TERMINO_BUSQUEDA LIKE ?";
      params.push(`%${termino.trim()}%`);
    }

    query += " ORDER BY hb.FECHA_BUSQUEDA DESC, hb.CODIGO_BUS DESC";

    const [results] = await db.query(query, params);
    res.json(results);
  } catch (err) {
    console.error("Error al obtener el historial de búsqueda:", err);
    res
      .status(500)
      .json({ error: "Error al obtener el historial de búsqueda" });
  }
});

// GET - OBTENER UN REGISTRO DE BÚSQUEDA POR ID (CODIGO_BUS)
router.get("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [results] = await db.query(
      `SELECT 
         hb.CODIGO_BUS,
         hb.TERMINO_BUSQUEDA,
         hb.FILTRO_GENERO,
         hb.RESULTADOS_ENCONTRADOS,
         hb.FECHA_BUSQUEDA,
         hb.FK_CODIGO_USU,
         u.USERNAME_USU
       FROM historial_busqueda hb
       LEFT JOIN usuarios u ON hb.FK_CODIGO_USU = u.CODIGO_USU
       WHERE hb.CODIGO_BUS = ?`,
      [id],
    );

    if (results.length === 0) {
      return res
        .status(404)
        .json({ error: "Registro de búsqueda no encontrado" });
    }

    res.json(results[0]);
  } catch (err) {
    console.error("Error al obtener el registro de búsqueda:", err);
    res.status(500).json({ error: "Error al obtener el registro de búsqueda" });
  }
});

// POST - REGISTRAR UNA BÚSQUEDA (FK_CODIGO_USU puede ser NULL)
router.post("/", async (req, res) => {
  const {
    TERMINO_BUSQUEDA,
    FILTRO_GENERO,
    RESULTADOS_ENCONTRADOS,
    FK_CODIGO_USU,
  } = req.body;

  if (!TERMINO_BUSQUEDA || TERMINO_BUSQUEDA.trim() === "") {
    return res
      .status(400)
      .json({ error: "El campo TERMINO_BUSQUEDA es obligatorio" });
  }

  const resultadosVal =
    RESULTADOS_ENCONTRADOS !== undefined &&
    RESULTADOS_ENCONTRADOS !== null &&
    RESULTADOS_ENCONTRADOS !== ""
      ? Number(RESULTADOS_ENCONTRADOS)
      : 0;

  if (
    isNaN(resultadosVal) ||
    resultadosVal < 0 ||
    !Number.isInteger(resultadosVal)
  ) {
    return res
      .status(400)
      .json({
        error: "RESULTADOS_ENCONTRADOS debe ser un entero mayor o igual a 0",
      });
  }

  const usuarioVal =
    FK_CODIGO_USU !== undefined &&
    FK_CODIGO_USU !== null &&
    FK_CODIGO_USU !== ""
      ? Number(FK_CODIGO_USU)
      : null;

  try {
    const [results] = await db.query(
      `INSERT INTO historial_busqueda
         (TERMINO_BUSQUEDA, FILTRO_GENERO, RESULTADOS_ENCONTRADOS, FK_CODIGO_USU)
       VALUES (?, ?, ?, ?)`,
      [
        TERMINO_BUSQUEDA.trim(),
        FILTRO_GENERO && FILTRO_GENERO.trim() !== ""
          ? FILTRO_GENERO.trim()
          : null,
        resultadosVal,
        usuarioVal,
      ],
    );

    res.status(201).json({
      message: "Búsqueda registrada exitosamente",
      id: results.insertId,
    });
  } catch (err) {
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res
        .status(400)
        .json({ error: "El usuario (FK_CODIGO_USU) especificado no existe" });
    }
    console.error("Error al registrar la búsqueda:", err);
    res.status(500).json({ error: "Error al registrar la búsqueda" });
  }
});

// DELETE - ELIMINAR UN REGISTRO DEL HISTORIAL (CODIGO_BUS)
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [results] = await db.query(
      "DELETE FROM historial_busqueda WHERE CODIGO_BUS = ?",
      [id],
    );

    if (results.affectedRows === 0) {
      return res
        .status(404)
        .json({ error: "Registro de búsqueda no encontrado" });
    }

    res.status(200).json({
      message: "Registro de búsqueda eliminado exitosamente",
      id: Number(id),
    });
  } catch (err) {
    console.error("Error al eliminar el registro de búsqueda:", err);
    res
      .status(500)
      .json({ error: "Error al eliminar el registro de búsqueda" });
  }
});

module.exports = router;
