// backend/routes/autores.js
const express = require("express");
const router = express.Router();
const db = require("../src/db");

// GET - LISTAR TODOS LOS AUTORES (con búsqueda opcional ?nombre= o ?nacionalidad=)
router.get("/", async (req, res) => {
  const { nombre, nacionalidad } = req.query;

  try {
    let query = `
      SELECT 
        a.CODIGO_AUT,
        a.NOMBRE_AUT,
        a.NACIONALIDAD_AUT,
        a.BIOGRAFIA_AUT,
        COUNT(la.FK_CODIGO_LIB) AS TOTAL_LIBROS
      FROM autores a
      LEFT JOIN libro_autores la ON a.CODIGO_AUT = la.FK_CODIGO_AUT
      WHERE 1 = 1
    `;

    const params = [];

    if (nombre && nombre.trim() !== "") {
      query += " AND a.NOMBRE_AUT LIKE ?";
      params.push(`%${nombre.trim()}%`);
    }

    if (nacionalidad && nacionalidad.trim() !== "") {
      query += " AND a.NACIONALIDAD_AUT LIKE ?";
      params.push(`%${nacionalidad.trim()}%`);
    }

    query += `
      GROUP BY a.CODIGO_AUT
      ORDER BY a.NOMBRE_AUT ASC
    `;

    const [results] = await db.query(query, params);
    res.json(results);
  } catch (err) {
    console.error("Error al obtener los autores:", err);
    res.status(500).json({ error: "Error al obtener los autores" });
  }
});

// GET - OBTENER UN AUTOR POR ID (incluye sus libros asociados)
router.get("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [autores] = await db.query(
      `SELECT CODIGO_AUT, NOMBRE_AUT, NACIONALIDAD_AUT, BIOGRAFIA_AUT
       FROM autores
       WHERE CODIGO_AUT = ?`,
      [id]
    );

    if (autores.length === 0) {
      return res.status(404).json({ error: "Autor no encontrado" });
    }

    const [libros] = await db.query(
      `SELECT l.CODIGO_LIB, l.TITULO_LIB, l.ANIO_PUBLICACION, l.PRECIO_LIB
       FROM libro_autores la
       INNER JOIN libros l ON la.FK_CODIGO_LIB = l.CODIGO_LIB
       WHERE la.FK_CODIGO_AUT = ?`,
      [id]
    );

    res.json({
      ...autores[0],
      libros,
    });
  } catch (err) {
    console.error("Error al obtener el autor:", err);
    res.status(500).json({ error: "Error al obtener el autor" });
  }
});

// POST - CREAR AUTOR
router.post("/", async (req, res) => {
  const { NOMBRE_AUT, NACIONALIDAD_AUT, BIOGRAFIA_AUT } = req.body;

  if (!NOMBRE_AUT || NOMBRE_AUT.trim() === "") {
    return res.status(400).json({ error: "El campo NOMBRE_AUT es obligatorio" });
  }

  try {
    const query = `
      INSERT INTO autores (NOMBRE_AUT, NACIONALIDAD_AUT, BIOGRAFIA_AUT)
      VALUES (?, ?, ?)
    `;

    const values = [
      NOMBRE_AUT.trim(),
      NACIONALIDAD_AUT && NACIONALIDAD_AUT.trim() !== "" ? NACIONALIDAD_AUT.trim() : null,
      BIOGRAFIA_AUT && BIOGRAFIA_AUT.trim() !== "" ? BIOGRAFIA_AUT.trim() : null,
    ];

    const [results] = await db.query(query, values);

    res.status(201).json({
      message: "Autor creado exitosamente",
      id: results.insertId,
    });
  } catch (err) {
    console.error("Error al crear el autor:", err);
    res.status(500).json({ error: "Error al crear el autor" });
  }
});

// PUT - ACTUALIZAR AUTOR POR ID
router.put("/:id", async (req, res) => {
  const { id } = req.params;
  const { NOMBRE_AUT, NACIONALIDAD_AUT, BIOGRAFIA_AUT } = req.body;

  if (!NOMBRE_AUT || NOMBRE_AUT.trim() === "") {
    return res.status(400).json({ error: "El campo NOMBRE_AUT es obligatorio" });
  }

  try {
    const query = `
      UPDATE autores
      SET NOMBRE_AUT = ?, NACIONALIDAD_AUT = ?, BIOGRAFIA_AUT = ?
      WHERE CODIGO_AUT = ?
    `;

    const values = [
      NOMBRE_AUT.trim(),
      NACIONALIDAD_AUT && NACIONALIDAD_AUT.trim() !== "" ? NACIONALIDAD_AUT.trim() : null,
      BIOGRAFIA_AUT && BIOGRAFIA_AUT.trim() !== "" ? BIOGRAFIA_AUT.trim() : null,
      id,
    ];

    const [results] = await db.query(query, values);

    if (results.affectedRows === 0) {
      return res.status(404).json({ error: "Autor no encontrado" });
    }

    res.status(200).json({
      message: "Autor actualizado exitosamente",
      id: Number(id),
    });
  } catch (err) {
    console.error("Error al actualizar el autor:", err);
    res.status(500).json({ error: "Error al actualizar el autor" });
  }
});

// DELETE - ELIMINAR AUTOR POR ID
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [results] = await db.query(
      "DELETE FROM autores WHERE CODIGO_AUT = ?",
      [id]
    );

    if (results.affectedRows === 0) {
      return res.status(404).json({ error: "Autor no encontrado" });
    }

    res.status(200).json({
      message: "Autor eliminado exitosamente",
      id: Number(id),
    });
  } catch (err) {
    console.error("Error al eliminar el autor:", err);
    res.status(500).json({ error: "Error al eliminar el autor" });
  }
});

module.exports = router;