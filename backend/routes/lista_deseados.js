// routes/lista_deseados.js
const express = require("express");
const router = express.Router();
const db = require("../src/db");

// GET - LISTAR DESEOS DE UN LECTOR POR ID DE USUARIO
router.get("/usuario/:idUsu", async (req, res) => {
  const { idUsu } = req.params;

  try {
    const [results] = await db.query(
      `SELECT 
         ld.CODIGO_LD,
         ld.FECHA_AGREGADO,
         ld.FK_CODIGO_USU,
         ld.FK_CODIGO_LIB,
         l.TITULO_LIB,
         l.PRECIO_LIB,
         l.STOCK_LIB,
         l.PORTADA_URL,
         l.ESTADO_LIB
       FROM lista_deseados ld
       INNER JOIN libros l ON ld.FK_CODIGO_LIB = l.CODIGO_LIB
       WHERE ld.FK_CODIGO_USU = ?
       ORDER BY ld.FECHA_AGREGADO DESC, ld.CODIGO_LD DESC`,
      [idUsu],
    );

    res.json(results);
  } catch (err) {
    console.error("Error al obtener la lista de deseados:", err);
    res.status(500).json({ error: "Error al obtener la lista de deseados" });
  }
});

// POST - AGREGAR LIBRO A LISTA DE DESEADOS
router.post("/", async (req, res) => {
  const { FK_CODIGO_USU, FK_CODIGO_LIB } = req.body;

  if (!FK_CODIGO_USU || !FK_CODIGO_LIB) {
    return res.status(400).json({
      error: "Los campos FK_CODIGO_USU y FK_CODIGO_LIB son obligatorios",
    });
  }

  try {
    const [results] = await db.query(
      `INSERT INTO lista_deseados (FK_CODIGO_USU, FK_CODIGO_LIB)
       VALUES (?, ?)`,
      [Number(FK_CODIGO_USU), Number(FK_CODIGO_LIB)],
    );

    res.status(201).json({
      message: "Libro agregado a la lista de deseados",
      id: results.insertId,
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        error: "Este libro ya se encuentra en la lista de deseados del usuario",
      });
    }
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        error:
          "El usuario (FK_CODIGO_USU) o el libro (FK_CODIGO_LIB) no existe",
      });
    }
    console.error("Error al agregar a lista de deseados:", err);
    res.status(500).json({ error: "Error al agregar a lista de deseados" });
  }
});

// DELETE - QUITAR DE LISTA DE DESEADOS POR CODIGO_LD
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [results] = await db.query(
      "DELETE FROM lista_deseados WHERE CODIGO_LD = ?",
      [id],
    );

    if (results.affectedRows === 0) {
      return res
        .status(404)
        .json({ error: "Registro en lista de deseados no encontrado" });
    }

    res.status(200).json({
      message: "Libro eliminado de la lista de deseados",
      id: Number(id),
    });
  } catch (err) {
    console.error("Error al eliminar de lista de deseados:", err);
    res.status(500).json({ error: "Error al eliminar de lista de deseados" });
  }
});


module.exports = router;
// aaa7f78a84e17481f9dce8f286a0d27a52a89dc1
