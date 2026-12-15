// backend/routes/calificaciones.js
const express = require("express");
const router = express.Router();
const db = require("../src/db");

// Validar identificadores enteros positivos
const idValido = (id) => {
  return (
    (typeof id === "number" || typeof id === "string") &&
    /^\d+$/.test(String(id).trim()) &&
    Number.isSafeInteger(Number(id)) &&
    Number(id) > 0 &&
    Number(id) <= 2147483647
  );
};

// Validar puntuaciones entre 1 y 5
const puntuacionValida = (puntuacion) => {
  return (
    (typeof puntuacion === "number" || typeof puntuacion === "string") &&
    /^[1-5]$/.test(String(puntuacion).trim())
  );
};

const BASE_SELECT_CALIFICACIONES = `
  SELECT
    c.*,
    u.NOMBRE_USU,
    u.APELLIDO_USU,
    u.USERNAME_USU,
    l.TITULO_LIB
  FROM calificaciones c
  INNER JOIN usuarios u
    ON c.FK_CODIGO_USU = u.CODIGO_USU
  INNER JOIN libros l
    ON c.FK_CODIGO_LIB = l.CODIGO_LIB
  WHERE 1 = 1
`;

// GET - LISTAR CALIFICACIONES
// Permite filtrar por libro (?libro= o ?FK_CODIGO_LIB=) y/o usuario (?usuario=)
router.get("/", async (req, res) => {
  const libroParam = req.query.libro ?? req.query.FK_CODIGO_LIB;
  const usuarioParam = req.query.usuario ?? req.query.FK_CODIGO_USU;

  if (
    (libroParam !== undefined && !idValido(libroParam)) ||
    (usuarioParam !== undefined && !idValido(usuarioParam))
  ) {
    return res.status(400).json({
      error: "Los identificadores deben ser enteros positivos",
    });
  }

  try {
    let query = BASE_SELECT_CALIFICACIONES;
    const values = [];

    if (libroParam !== undefined) {
      query += " AND c.FK_CODIGO_LIB = ?";
      values.push(Number(libroParam));
    }

    if (usuarioParam !== undefined) {
      query += " AND c.FK_CODIGO_USU = ?";
      values.push(Number(usuarioParam));
    }

    query += " ORDER BY c.CODIGO_CAL DESC";

    const [results] = await db.query(query, values);
    res.json(results);
  } catch (err) {
    console.error("Error al obtener las calificaciones:", err);
    res.status(500).json({
      error: "Error al obtener las calificaciones",
    });
  }
});

// GET - OBTENER CALIFICACIONES DE UN LIBRO ESPECÍFICO
router.get("/libro/:idLibro", async (req, res) => {
  const { idLibro } = req.params;

  if (!idValido(idLibro)) {
    return res.status(400).json({
      error: "Identificador de libro inválido",
    });
  }

  try {
    const [results] = await db.query(
      `${BASE_SELECT_CALIFICACIONES}
       AND c.FK_CODIGO_LIB = ?
       ORDER BY c.CODIGO_CAL DESC`,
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

// POST - REGISTRAR (O ACTUALIZAR SI YA EXISTE PAR USUARIO-LIBRO) UNA CALIFICACIÓN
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

  const idUsu = Number(FK_CODIGO_USU);
  const idLib = Number(FK_CODIGO_LIB);
  const puntos = Number(PUNTUACION_CAL);
  const resenaLimpia = RESENA_CAL?.trim() || null;

  try {
    const [existente] = await db.query(
      `SELECT CODIGO_CAL
       FROM calificaciones
       WHERE FK_CODIGO_USU = ? AND FK_CODIGO_LIB = ?
       LIMIT 1`,
      [idUsu, idLib]
    );

    if (existente.length > 0) {
      const codigoCal = existente[0].CODIGO_CAL;
      await db.query(
        `UPDATE calificaciones
         SET PUNTUACION_CAL = ?, RESENA_CAL = ?
         WHERE CODIGO_CAL = ?`,
        [puntos, resenaLimpia, codigoCal]
      );

      return res.status(200).json({
        message: "Calificación actualizada exitosamente",
        id: codigoCal,
        actualizada: true,
      });
    }

    const [results] = await db.query(
      `INSERT INTO calificaciones
        (FK_CODIGO_USU, FK_CODIGO_LIB, PUNTUACION_CAL, RESENA_CAL)
       VALUES (?, ?, ?, ?)`,
      [idUsu, idLib, puntos, resenaLimpia]
    );

    return res.status(201).json({
      message: "Calificación registrada exitosamente",
      id: results.insertId,
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        error:
          "El usuario ya calificó este libro. Utilice PUT para actualizar su calificación",
      });
    }

    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        error: "El usuario o el libro indicado no existe",
      });
    }

    console.error("Error al registrar la calificación:", err);
    return res.status(500).json({
      error: "Error al registrar la calificación",
    });
  }
});

// PUT - ACTUALIZAR UNA CALIFICACIÓN POR ID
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