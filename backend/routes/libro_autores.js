// backend/routes/libro_autores.js
const express = require("express");
const router = express.Router();
const db = require("../src/db");

// GET - LISTAR TODAS LAS RELACIONES LIBRO - AUTOR (con filtros opcionales ?libro= y ?autor=)
router.get("/", async (req, res) => {
  const { libro, autor } = req.query;

  try {
    let query = `
      SELECT 
        la.CODIGO_LA,
        la.FK_CODIGO_LIB,
        l.TITULO_LIB,
        la.FK_CODIGO_AUT,
        a.NOMBRE_AUT
      FROM libro_autores la
      INNER JOIN libros l ON la.FK_CODIGO_LIB = l.CODIGO_LIB
      INNER JOIN autores a ON la.FK_CODIGO_AUT = a.CODIGO_AUT
      WHERE 1 = 1
    `;

    const params = [];

    if (libro) {
      query += " AND la.FK_CODIGO_LIB = ?";
      params.push(libro);
    }

    if (autor) {
      query += " AND la.FK_CODIGO_AUT = ?";
      params.push(autor);
    }

    query += " ORDER BY la.CODIGO_LA DESC";

    const [results] = await db.query(query, params);
    res.json(results);
  } catch (err) {
    console.error("Error al obtener las relaciones libro_autores:", err);
    res.status(500).json({ error: "Error al obtener las relaciones libro_autores" });
  }
});

// GET - OBTENER UNA RELACIÓN POR ID (CODIGO_LA)
router.get("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [results] = await db.query(
      `SELECT 
         la.CODIGO_LA,
         la.FK_CODIGO_LIB,
         l.TITULO_LIB,
         la.FK_CODIGO_AUT,
         a.NOMBRE_AUT
       FROM libro_autores la
       INNER JOIN libros l ON la.FK_CODIGO_LIB = l.CODIGO_LIB
       INNER JOIN autores a ON la.FK_CODIGO_AUT = a.CODIGO_AUT
       WHERE la.CODIGO_LA = ?`,
      [id]
    );

    if (results.length === 0) {
      return res.status(404).json({ error: "Relación libro-autor no encontrada" });
    }

    res.json(results[0]);
  } catch (err) {
    console.error("Error al obtener la relación libro_autores:", err);
    res.status(500).json({ error: "Error al obtener la relación libro_autores" });
  }
});

// POST - ASOCIAR UN AUTOR A UN LIBRO
router.post("/", async (req, res) => {
  const { FK_CODIGO_LIB, FK_CODIGO_AUT } = req.body;

  if (!FK_CODIGO_LIB || !FK_CODIGO_AUT) {
    return res.status(400).json({
      error: "Los campos FK_CODIGO_LIB y FK_CODIGO_AUT son obligatorios",
    });
  }

  try {
    const [results] = await db.query(
      "INSERT INTO libro_autores (FK_CODIGO_LIB, FK_CODIGO_AUT) VALUES (?, ?)",
      [Number(FK_CODIGO_LIB), Number(FK_CODIGO_AUT)]
    );

    res.status(201).json({
      message: "Autor asociado al libro exitosamente",
      id: results.insertId,
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        error: "Ese autor ya está asociado a este libro",
      });
    }
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        error: "El libro (FK_CODIGO_LIB) o el autor (FK_CODIGO_AUT) no existe",
      });
    }
    console.error("Error al asociar autor al libro:", err);
    res.status(500).json({ error: "Error al asociar autor al libro" });
  }
});

// DELETE - ELIMINAR RELACIÓN POR ID (CODIGO_LA)
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [results] = await db.query(
      "DELETE FROM libro_autores WHERE CODIGO_LA = ?",
      [id]
    );

    if (results.affectedRows === 0) {
      return res.status(404).json({ error: "Relación libro-autor no encontrada" });
    }

    res.status(200).json({
      message: "Relación libro-autor eliminada exitosamente",
      id: Number(id),
    });
  } catch (err) {
    console.error("Error al eliminar la relación libro_autores:", err);
    res.status(500).json({ error: "Error al eliminar la relación libro_autores" });
  }
});

module.exports = router;