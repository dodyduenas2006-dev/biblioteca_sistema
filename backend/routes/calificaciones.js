// backend/routes/calificaciones.js
const express = require("express");
const router = express.Router();
const db = require("../src/db");

// Validar identificadores
const idValido = (id) => {
  return (
    (typeof id === "number" || typeof id === "string") &&
    /^\d+$/.test(String(id)) &&
    Number.isSafeInteger(Number(id)) &&
    Number(id) > 0 &&
    Number(id) <= 2147483647
  );
};

// Validar puntuaciones entre 1 y 5
const puntuacionValida = (puntuacion) => {
  return (
    (typeof puntuacion === "number" || typeof puntuacion === "string") &&
    /^[1-5]$/.test(String(puntuacion))
  );
};

// GET - LISTAR TODAS LAS CALIFICACIONES
// Permite filtrar por libro y/o usuario
router.get("/", async (req, res) => {
  const { libro, usuario } = req.query;

  if (
    (libro !== undefined && !idValido(libro)) ||
    (usuario !== undefined && !idValido(usuario))
  ) {
    return res.status(400).json({
      error: "Los identificadores deben ser enteros positivos",
    });
  }

  try {
    let query = `
      SELECT c.*, u.USERNAME_USU, l.TITULO_LIB
      FROM calificaciones c
      INNER JOIN usuarios u
        ON c.FK_CODIGO_USU = u.CODIGO_USU
      INNER JOIN libros l
        ON c.FK_CODIGO_LIB = l.CODIGO_LIB
      WHERE 1 = 1
    `;

    const values = [];

    if (libro !== undefined) {
      query += " AND c.FK_CODIGO_LIB = ?";
      values.push(Number(libro));
    }

    if (usuario !== undefined) {
      query += " AND c.FK_CODIGO_USU = ?";
      values.push(Number(usuario));
    }

    query += `
      ORDER BY c.FECHA_CALIFICACION DESC,
               c.CODIGO_CAL DESC
    `;

    const [results] = await db.query(query, values);

    res.json(results);
  } catch (err) {
    console.error("Error al obtener las calificaciones:", err);
    res.status(500).json({
      error: "Error al obtener las calificaciones",
    });
  }
});

// GET - OBTENER CALIFICACIONES DE UN LIBRO
router.get("/libro/:idLibro", async (req, res) => {
  const { idLibro } = req.params;

  if (!idValido(idLibro)) {
    return res.status(400).json({
      error: "Identificador de libro inválido",
    });
  }

  try {
    const [results] = await db.query(
      `SELECT c.*, u.USERNAME_USU, l.TITULO_LIB
       FROM calificaciones c
       INNER JOIN usuarios u
         ON c.FK_CODIGO_USU = u.CODIGO_USU
       INNER JOIN libros l
         ON c.FK_CODIGO_LIB = l.CODIGO_LIB
       WHERE c.FK_CODIGO_LIB = ?
       ORDER BY c.FECHA_CALIFICACION DESC,
                c.CODIGO_CAL DESC`,
      [Number(idLibro)]
    );

    res.json(results);
  } catch (err) {
    console.error("Error al obtener las reseñas del libro:", err);
    res.status(500).json({
      error: "Error al obtener las reseñas del libro",
    });
  }
});

// POST - REGISTRAR UNA CALIFICACIÓN
router.post("/", async (req, res) => {
  const {
    FK_CODIGO_USU,
    FK_CODIGO_LIB,
    PUNTUACION_CAL,
    RESENA_CAL,
  } = req.body || {};

  if (!idValido(FK_CODIGO_USU) || !idValido(FK_CODIGO_LIB)) {
    return res.status(400).json({
      error: "Se requieren identificadores válidos de usuario y libro",
    });
  }

  if (!puntuacionValida(PUNTUACION_CAL)) {
    return res.status(400).json({
      error: "La puntuación debe ser un número entero entre 1 y 5",
    });
  }

  if (
    RESENA_CAL !== undefined &&
    RESENA_CAL !== null &&
    typeof RESENA_CAL !== "string"
  ) {
    return res.status(400).json({
      error: "La reseña debe ser un texto",
    });
  }

  try {
    const [results] = await db.query(
      `INSERT INTO calificaciones
        (FK_CODIGO_USU, FK_CODIGO_LIB, PUNTUACION_CAL, RESENA_CAL)
       VALUES (?, ?, ?, ?)`,
      [
        Number(FK_CODIGO_USU),
        Number(FK_CODIGO_LIB),
        Number(PUNTUACION_CAL),
        RESENA_CAL?.trim() || null,
      ]
    );

    res.status(201).json({
      message: "Calificación registrada exitosamente",
      id: results.insertId,
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        error: "El usuario ya calificó este libro. Utilice PUT para actualizar su calificación",
      });
    }

    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        error: "El usuario o el libro indicado no existe",
      });
    }

    console.error("Error al registrar la calificación:", err);
    res.status(500).json({
      error: "Error al registrar la calificación",
    });
  }
});

// PUT - ACTUALIZAR UNA CALIFICACIÓN
router.put("/:id", async (req, res) => {
  const { id } = req.params;
  const { PUNTUACION_CAL, RESENA_CAL } = req.body || {};

  if (!idValido(id)) {
    return res.status(400).json({
      error: "Identificador de calificación inválido",
    });
  }

  if (!puntuacionValida(PUNTUACION_CAL)) {
    return res.status(400).json({
      error: "La puntuación debe ser un número entero entre 1 y 5",
    });
  }

  if (
    RESENA_CAL !== undefined &&
    RESENA_CAL !== null &&
    typeof RESENA_CAL !== "string"
  ) {
    return res.status(400).json({
      error: "La reseña debe ser un texto",
    });
  }

  try {
    let query = `
      UPDATE calificaciones
      SET PUNTUACION_CAL = ?
    `;

    const values = [Number(PUNTUACION_CAL)];

    // Si no se envía una reseña, se conserva la anterior
    if (RESENA_CAL !== undefined) {
      query += ", RESENA_CAL = ?";
      values.push(RESENA_CAL?.trim() || null);
    }

    query += " WHERE CODIGO_CAL = ?";
    values.push(Number(id));

    const [results] = await db.query(query, values);

    if (results.affectedRows === 0) {
      const [existente] = await db.query(
        "SELECT CODIGO_CAL FROM calificaciones WHERE CODIGO_CAL = ?",
        [Number(id)]
      );

      if (existente.length === 0) {
        return res.status(404).json({
          error: "Calificación no encontrada",
        });
      }
    }

    res.status(200).json({
      message: "Calificación actualizada exitosamente",
      id: Number(id),
    });
  } catch (err) {
    console.error("Error al actualizar la calificación:", err);
    res.status(500).json({
      error: "Error al actualizar la calificación",
    });
  }
});

// DELETE - ELIMINAR UNA CALIFICACIÓN
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  if (!idValido(id)) {
    return res.status(400).json({
      error: "Identificador de calificación inválido",
    });
  }

  try {
    const [results] = await db.query(
      "DELETE FROM calificaciones WHERE CODIGO_CAL = ?",
      [Number(id)]
    );

    if (results.affectedRows === 0) {
      return res.status(404).json({
        error: "Calificación no encontrada",
      });
    }

    res.status(200).json({
      message: "Calificación eliminada exitosamente",
      id: Number(id),
    });
  } catch (err) {
    console.error("Error al eliminar la calificación:", err);
    res.status(500).json({
      error: "Error al eliminar la calificación",
    });
  }
});

module.exports = router;
