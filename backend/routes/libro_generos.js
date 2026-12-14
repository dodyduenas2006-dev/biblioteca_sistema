// backend/routes/libro_generos.js
const express = require("express");
const router = express.Router();
const db = require("../src/db");

// GET - LISTAR TODAS LAS RELACIONES LIBRO - GÉNERO (con filtros opcionales ?libro= y ?genero=)
router.get("/", async (req, res) => {
  const { libro, genero } = req.query;

  try {
    let query = `
      SELECT 
        lg.CODIGO_LG,
        lg.FK_CODIGO_LIB,
        l.TITULO_LIB,
        lg.FK_CODIGO_GEN,
        g.NOMBRE_GEN
      FROM libro_generos lg
      INNER JOIN libros l ON lg.FK_CODIGO_LIB = l.CODIGO_LIB
      INNER JOIN generos g ON lg.FK_CODIGO_GEN = g.CODIGO_GEN
      WHERE 1 = 1
    `;

    const params = [];

    if (libro) {
      query += " AND lg.FK_CODIGO_LIB = ?";
      params.push(libro);
    }

    if (genero) {
      query += " AND lg.FK_CODIGO_GEN = ?";
      params.push(genero);
    }

    query += " ORDER BY lg.CODIGO_LG DESC";

    const [results] = await db.query(query, params);
    res.json(results);
  } catch (err) {
    console.error("Error al obtener las relaciones libro_generos:", err);
    res
      .status(500)
      .json({ error: "Error al obtener las relaciones libro_generos" });
  }
});

// GET - OBTENER UNA RELACIÓN POR ID (CODIGO_LG)
router.get("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [results] = await db.query(
      `SELECT 
         lg.CODIGO_LG,
         lg.FK_CODIGO_LIB,
         l.TITULO_LIB,
         lg.FK_CODIGO_GEN,
         g.NOMBRE_GEN
       FROM libro_generos lg
       INNER JOIN libros l ON lg.FK_CODIGO_LIB = l.CODIGO_LIB
       INNER JOIN generos g ON lg.FK_CODIGO_GEN = g.CODIGO_GEN
       WHERE lg.CODIGO_LG = ?`,
      [id],
    );

    if (results.length === 0) {
      return res
        .status(404)
        .json({ error: "Relación libro-género no encontrada" });
    }

    res.json(results[0]);
  } catch (err) {
    console.error("Error al obtener la relación libro_generos:", err);
    res
      .status(500)
      .json({ error: "Error al obtener la relación libro_generos" });
  }
});

// POST - ASOCIAR UN GÉNERO A UN LIBRO
router.post("/", async (req, res) => {
  const { FK_CODIGO_LIB, FK_CODIGO_GEN } = req.body;

  if (!FK_CODIGO_LIB || !FK_CODIGO_GEN) {
    return res.status(400).json({
      error: "Los campos FK_CODIGO_LIB y FK_CODIGO_GEN son obligatorios",
    });
  }

  try {
    const [results] = await db.query(
      "INSERT INTO libro_generos (FK_CODIGO_LIB, FK_CODIGO_GEN) VALUES (?, ?)",
      [Number(FK_CODIGO_LIB), Number(FK_CODIGO_GEN)],
    );

    res.status(201).json({
      message: "Género asociado al libro exitosamente",
      id: results.insertId,
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        error: "Ese género ya está asociado a este libro",
      });
    }
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        error: "El libro (FK_CODIGO_LIB) o el género (FK_CODIGO_GEN) no existe",
      });
    }
    console.error("Error al asociar género al libro:", err);
    res.status(500).json({ error: "Error al asociar género al libro" });
  }
});

// DELETE - ELIMINAR RELACIÓN POR ID (CODIGO_LG)
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [results] = await db.query(
      "DELETE FROM libro_generos WHERE CODIGO_LG = ?",
      [id],
    );

    if (results.affectedRows === 0) {
      return res
        .status(404)
        .json({ error: "Relación libro-género no encontrada" });
    }

    res.status(200).json({
      message: "Relación libro-género eliminada exitosamente",
      id: Number(id),
    });
  } catch (err) {
    console.error("Error al eliminar la relación libro_generos:", err);
    res
      .status(500)
      .json({ error: "Error al eliminar la relación libro_generos" });
  }
});

module.exports = router;
