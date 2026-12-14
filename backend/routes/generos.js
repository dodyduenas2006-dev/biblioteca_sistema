// backend/routes/generos.js
const express = require("express");
const router = express.Router();
const db = require("../src/db");

// GET - LISTAR TODOS LOS GÉNEROS (con búsqueda opcional ?nombre= y conteo de libros)
router.get("/", async (req, res) => {
  const { nombre } = req.query;

  try {
    let query = `
      SELECT 
        g.CODIGO_GEN,
        g.NOMBRE_GEN,
        g.DESCRIPCION_GEN,
        COUNT(lg.FK_CODIGO_LIB) AS TOTAL_LIBROS
      FROM generos g
      LEFT JOIN libro_generos lg ON g.CODIGO_GEN = lg.FK_CODIGO_GEN
      WHERE 1 = 1
    `;

    const params = [];

    if (nombre && nombre.trim() !== "") {
      query += " AND g.NOMBRE_GEN LIKE ?";
      params.push(`%${nombre.trim()}%`);
    }

    query += `
      GROUP BY g.CODIGO_GEN
      ORDER BY g.NOMBRE_GEN ASC
    `;

    const [results] = await db.query(query, params);
    res.json(results);
  } catch (err) {
    console.error("Error al obtener los géneros:", err);
    res.status(500).json({ error: "Error al obtener los géneros" });
  }
});

// GET - OBTENER UN GÉNERO POR ID (incluye sus libros asociados)
router.get("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [generos] = await db.query(
      `SELECT CODIGO_GEN, NOMBRE_GEN, DESCRIPCION_GEN
       FROM generos
       WHERE CODIGO_GEN = ?`,
      [id],
    );

    if (generos.length === 0) {
      return res.status(404).json({ error: "Género no encontrado" });
    }

    const [libros] = await db.query(
      `SELECT l.CODIGO_LIB, l.TITULO_LIB, l.ANIO_PUBLICACION, l.PRECIO_LIB
       FROM libro_generos lg
       INNER JOIN libros l ON lg.FK_CODIGO_LIB = l.CODIGO_LIB
       WHERE lg.FK_CODIGO_GEN = ?`,
      [id],
    );

    res.json({
      ...generos[0],
      libros,
    });
  } catch (err) {
    console.error("Error al obtener el género:", err);
    res.status(500).json({ error: "Error al obtener el género" });
  }
});

// POST - CREAR GÉNERO
router.post("/", async (req, res) => {
  const { NOMBRE_GEN, DESCRIPCION_GEN } = req.body;

  if (!NOMBRE_GEN || NOMBRE_GEN.trim() === "") {
    return res
      .status(400)
      .json({ error: "El campo NOMBRE_GEN es obligatorio" });
  }

  try {
    const query = `
      INSERT INTO generos (NOMBRE_GEN, DESCRIPCION_GEN)
      VALUES (?, ?)
    `;

    const values = [
      NOMBRE_GEN.trim(),
      DESCRIPCION_GEN && DESCRIPCION_GEN.trim() !== ""
        ? DESCRIPCION_GEN.trim()
        : null,
    ];

    const [results] = await db.query(query, values);

    res.status(201).json({
      message: "Género creado exitosamente",
      id: results.insertId,
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        error: "Ya existe un género con ese nombre",
      });
    }
    console.error("Error al crear el género:", err);
    res.status(500).json({ error: "Error al crear el género" });
  }
});

// PUT - ACTUALIZAR GÉNERO POR ID
router.put("/:id", async (req, res) => {
  const { id } = req.params;
  const { NOMBRE_GEN, DESCRIPCION_GEN } = req.body;

  if (!NOMBRE_GEN || NOMBRE_GEN.trim() === "") {
    return res
      .status(400)
      .json({ error: "El campo NOMBRE_GEN es obligatorio" });
  }

  try {
    const query = `
      UPDATE generos
      SET NOMBRE_GEN = ?, DESCRIPCION_GEN = ?
      WHERE CODIGO_GEN = ?
    `;

    const values = [
      NOMBRE_GEN.trim(),
      DESCRIPCION_GEN && DESCRIPCION_GEN.trim() !== ""
        ? DESCRIPCION_GEN.trim()
        : null,
      id,
    ];

    const [results] = await db.query(query, values);

    if (results.affectedRows === 0) {
      return res.status(404).json({ error: "Género no encontrado" });
    }

    res.status(200).json({
      message: "Género actualizado exitosamente",
      id: Number(id),
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        error: "Ya existe otro género con ese nombre",
      });
    }
    console.error("Error al actualizar el género:", err);
    res.status(500).json({ error: "Error al actualizar el género" });
  }
});

// DELETE - ELIMINAR GÉNERO POR ID
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [results] = await db.query(
      "DELETE FROM generos WHERE CODIGO_GEN = ?",
      [id],
    );

    if (results.affectedRows === 0) {
      return res.status(404).json({ error: "Género no encontrado" });
    }

    res.status(200).json({
      message: "Género eliminado exitosamente",
      id: Number(id),
    });
  } catch (err) {
    console.error("Error al eliminar el género:", err);
    res.status(500).json({ error: "Error al eliminar el género" });
  }
});

module.exports = router;
