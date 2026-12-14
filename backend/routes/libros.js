// backend/routes/libros.js
const express = require("express");
const router = express.Router();
const db = require("../src/db");



// GET - LISTAR TODOS LOS LIBROS (con filtros opcionales ?busqueda= y ?genero=)
router.get("/", async (req, res) => {
  const { busqueda, genero } = req.query;

  try {
    let query = `
      SELECT 
        l.CODIGO_LIB,
        l.ISBN_LIB,
        l.TITULO_LIB,
        l.ANIO_PUBLICACION,
        l.EDITORIAL_LIB,
        l.SINOPSIS_LIB,
        l.PRECIO_LIB,
        l.STOCK_LIB,
        l.PORTADA_URL,
        l.ESTADO_LIB,
        l.FECHA_CREACION,
        GROUP_CONCAT(DISTINCT g.NOMBRE_GEN SEPARATOR ', ') AS GENEROS,
        GROUP_CONCAT(DISTINCT a.NOMBRE_AUT SEPARATOR ', ') AS AUTORES,
        ROUND(AVG(c.PUNTUACION_CAL), 2) AS PROMEDIO_CALIFICACION,
        COUNT(DISTINCT c.CODIGO_CAL) AS TOTAL_CALIFICACIONES
      FROM libros l
      LEFT JOIN libro_generos lg ON l.CODIGO_LIB = lg.FK_CODIGO_LIB
      LEFT JOIN generos g ON lg.FK_CODIGO_GEN = g.CODIGO_GEN
      LEFT JOIN libro_autores la ON l.CODIGO_LIB = la.FK_CODIGO_LIB
      LEFT JOIN autores a ON la.FK_CODIGO_AUT = a.CODIGO_AUT
      LEFT JOIN calificaciones c ON l.CODIGO_LIB = c.FK_CODIGO_LIB
      WHERE 1 = 1
    `;

    const params = [];

    if (busqueda && busqueda.trim() !== "") {
      query += ` AND (l.TITULO_LIB LIKE ? OR l.ISBN_LIB LIKE ? OR l.EDITORIAL_LIB LIKE ? OR a.NOMBRE_AUT LIKE ?)`;
      const term = `%${busqueda.trim()}%`;
      params.push(term, term, term, term);
    }

    if (genero && String(genero).trim() !== "" && !Number.isNaN(Number(genero))) {
      query += ` AND g.CODIGO_GEN = ?`;
      params.push(Number(genero));
    }
    /*if (genero) {
      query += ` AND g.CODIGO_GEN = ?`;
      params.push(genero);
    }*/

    query += `
      GROUP BY l.CODIGO_LIB
      ORDER BY l.CODIGO_LIB DESC
    `;

    const [results] = await db.query(query, params);
    res.json(results);
  } catch (err) {
    console.error("Error al obtener los libros:", err);
    res.status(500).json({ error: "Error al obtener los libros" });
  }
});

// GET - OBTENER UN LIBRO POR ID (con listas detalladas de géneros y autores)
router.get("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [libros] = await db.query(
      `SELECT l.*, 
              ROUND(AVG(c.PUNTUACION_CAL), 2) AS PROMEDIO_CALIFICACION,
              COUNT(DISTINCT c.CODIGO_CAL) AS TOTAL_CALIFICACIONES
       FROM libros l
       LEFT JOIN calificaciones c ON l.CODIGO_LIB = c.FK_CODIGO_LIB
       WHERE l.CODIGO_LIB = ?
       GROUP BY l.CODIGO_LIB`,
      [id],
    );

    if (libros.length === 0) {
      return res.status(404).json({ error: "Libro no encontrado" });
    }

    const [generos] = await db.query(
      `SELECT g.CODIGO_GEN, g.NOMBRE_GEN
       FROM libro_generos lg
       INNER JOIN generos g ON lg.FK_CODIGO_GEN = g.CODIGO_GEN
       WHERE lg.FK_CODIGO_LIB = ?`,
      [id],
    );

    const [autores] = await db.query(
      `SELECT a.CODIGO_AUT, a.NOMBRE_AUT
       FROM libro_autores la
       INNER JOIN autores a ON la.FK_CODIGO_AUT = a.CODIGO_AUT
       WHERE la.FK_CODIGO_LIB = ?`,
      [id],
    );

    res.json({
      ...libros[0],
      generos,
      autores,
    });
  } catch (err) {
    console.error("Error al obtener el libro:", err);
    res.status(500).json({ error: "Error al obtener el libro" });
  }
});

// POST - CREAR LIBRO (y asociar generos / autores si se envían)
router.post("/", async (req, res) => {
  const {
    ISBN_LIB,
    TITULO_LIB,
    ANIO_PUBLICACION,
    EDITORIAL_LIB,
    SINOPSIS_LIB,
    PRECIO_LIB,
    STOCK_LIB,
    PORTADA_URL,
    ESTADO_LIB,
    generos, // Opcional: array de IDs ej. [1, 3]
    autores, // Opcional: array de IDs ej. [2]
  } = req.body;

  // Validaciones de campos obligatorios y rangos
  if (!TITULO_LIB || TITULO_LIB.trim() === "") {
    return res
      .status(400)
      .json({ error: "El campo TITULO_LIB es obligatorio" });
  }

  if (
    PRECIO_LIB === undefined ||
    PRECIO_LIB === null ||
    isNaN(Number(PRECIO_LIB)) ||
    Number(PRECIO_LIB) < 0
  ) {
    return res
      .status(400)
      .json({
        error: "PRECIO_LIB es obligatorio y debe ser mayor o igual a 0",
      });
  }

  const stockVal =
    STOCK_LIB !== undefined && STOCK_LIB !== "" ? Number(STOCK_LIB) : 0;
  if (isNaN(stockVal) || stockVal < 0 || !Number.isInteger(stockVal)) {
    return res
      .status(400)
      .json({ error: "STOCK_LIB debe ser un número entero mayor o igual a 0" });
  }

  let anioVal = null;
  if (
    ANIO_PUBLICACION !== undefined &&
    ANIO_PUBLICACION !== null &&
    ANIO_PUBLICACION !== ""
  ) {
    anioVal = Number(ANIO_PUBLICACION);
    if (isNaN(anioVal) || anioVal < 1000 || anioVal > 2100) {
      return res
        .status(400)
        .json({ error: "ANIO_PUBLICACION debe estar entre 1000 y 2100" });
    }
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const queryLibro = `
      INSERT INTO libros
        (ISBN_LIB, TITULO_LIB, ANIO_PUBLICACION, EDITORIAL_LIB, SINOPSIS_LIB, PRECIO_LIB, STOCK_LIB, PORTADA_URL, ESTADO_LIB)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const valuesLibro = [
      ISBN_LIB && ISBN_LIB.trim() !== "" ? ISBN_LIB.trim() : null,
      TITULO_LIB.trim(),
      anioVal,
      EDITORIAL_LIB ? EDITORIAL_LIB.trim() : null,
      SINOPSIS_LIB ? SINOPSIS_LIB.trim() : null,
      Number(PRECIO_LIB),
      stockVal,
      PORTADA_URL ? PORTADA_URL.trim() : null,
      ESTADO_LIB !== undefined ? Number(ESTADO_LIB) : 1,
    ];

    const [resultLibro] = await connection.query(queryLibro, valuesLibro);
    const libroId = resultLibro.insertId;

    // Insertar géneros asociados si se envió un array
    if (Array.isArray(generos) && generos.length > 0) {
      const generosUnicos = [...new Set(generos.map(Number).filter(Boolean))];
      if (generosUnicos.length > 0) {
        const valoresGeneros = generosUnicos.map((idGen) => [libroId, idGen]);
        await connection.query(
          "INSERT INTO libro_generos (FK_CODIGO_LIB, FK_CODIGO_GEN) VALUES ?",
          [valoresGeneros],
        );
      }
    }

    // Insertar autores asociados si se envió un array
    if (Array.isArray(autores) && autores.length > 0) {
      const autoresUnicos = [...new Set(autores.map(Number).filter(Boolean))];
      if (autoresUnicos.length > 0) {
        const valoresAutores = autoresUnicos.map((idAut) => [libroId, idAut]);
        await connection.query(
          "INSERT INTO libro_autores (FK_CODIGO_LIB, FK_CODIGO_AUT) VALUES ?",
          [valoresAutores],
        );
      }
    }

    await connection.commit();

    res.status(201).json({
      message: "Libro creado exitosamente",
      id: libroId,
    });
  } catch (err) {
    await connection.rollback();

    if (err.code === "ER_DUP_ENTRY") {
      return res
        .status(409)
        .json({ error: "Ya existe un libro registrado con ese ISBN_LIB" });
    }
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res
        .status(400)
        .json({ error: "Uno de los géneros o autores enviados no existe" });
    }

    console.error("Error al crear el libro:", err);
    res.status(500).json({ error: "Error al crear el libro" });
  } finally {
    connection.release();
  }
});

// PUT - ACTUALIZAR LIBRO COMPLETO (y sincronizar generos / autores si se envían)
router.put("/:id", async (req, res) => {
  const { id } = req.params;
  const {
    ISBN_LIB,
    TITULO_LIB,
    ANIO_PUBLICACION,
    EDITORIAL_LIB,
    SINOPSIS_LIB,
    PRECIO_LIB,
    STOCK_LIB,
    PORTADA_URL,
    ESTADO_LIB,
    generos,
    autores,
  } = req.body;

  if (!TITULO_LIB || TITULO_LIB.trim() === "") {
    return res
      .status(400)
      .json({ error: "El campo TITULO_LIB es obligatorio" });
  }

  if (
    PRECIO_LIB === undefined ||
    PRECIO_LIB === null ||
    isNaN(Number(PRECIO_LIB)) ||
    Number(PRECIO_LIB) < 0
  ) {
    return res
      .status(400)
      .json({
        error: "PRECIO_LIB es obligatorio y debe ser mayor o igual a 0",
      });
  }

  const stockVal =
    STOCK_LIB !== undefined && STOCK_LIB !== "" ? Number(STOCK_LIB) : 0;
  if (isNaN(stockVal) || stockVal < 0 || !Number.isInteger(stockVal)) {
    return res
      .status(400)
      .json({ error: "STOCK_LIB debe ser un número entero mayor o igual a 0" });
  }

  let anioVal = null;
  if (
    ANIO_PUBLICACION !== undefined &&
    ANIO_PUBLICACION !== null &&
    ANIO_PUBLICACION !== ""
  ) {
    anioVal = Number(ANIO_PUBLICACION);
    if (isNaN(anioVal) || anioVal < 1000 || anioVal > 2100) {
      return res
        .status(400)
        .json({ error: "ANIO_PUBLICACION debe estar entre 1000 y 2100" });
    }
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const queryUpdate = `
      UPDATE libros
      SET ISBN_LIB = ?,
          TITULO_LIB = ?,
          ANIO_PUBLICACION = ?,
          EDITORIAL_LIB = ?,
          SINOPSIS_LIB = ?,
          PRECIO_LIB = ?,
          STOCK_LIB = ?,
          PORTADA_URL = ?,
          ESTADO_LIB = ?
      WHERE CODIGO_LIB = ?
    `;

    const valuesUpdate = [
      ISBN_LIB && ISBN_LIB.trim() !== "" ? ISBN_LIB.trim() : null,
      TITULO_LIB.trim(),
      anioVal,
      EDITORIAL_LIB ? EDITORIAL_LIB.trim() : null,
      SINOPSIS_LIB ? SINOPSIS_LIB.trim() : null,
      Number(PRECIO_LIB),
      stockVal,
      PORTADA_URL ? PORTADA_URL.trim() : null,
      ESTADO_LIB !== undefined ? Number(ESTADO_LIB) : 1,
      id,
    ];

    const [result] = await connection.query(queryUpdate, valuesUpdate);

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ error: "Libro no encontrado" });
    }

    // Sincronizar géneros si se envió el arreglo en la petición
    if (Array.isArray(generos)) {
      await connection.query(
        "DELETE FROM libro_generos WHERE FK_CODIGO_LIB = ?",
        [id],
      );
      const generosUnicos = [...new Set(generos.map(Number).filter(Boolean))];
      if (generosUnicos.length > 0) {
        const valoresGeneros = generosUnicos.map((idGen) => [id, idGen]);
        await connection.query(
          "INSERT INTO libro_generos (FK_CODIGO_LIB, FK_CODIGO_GEN) VALUES ?",
          [valoresGeneros],
        );
      }
    }

    // Sincronizar autores si se envió el arreglo en la petición
    if (Array.isArray(autores)) {
      await connection.query(
        "DELETE FROM libro_autores WHERE FK_CODIGO_LIB = ?",
        [id],
      );
      const autoresUnicos = [...new Set(autores.map(Number).filter(Boolean))];
      if (autoresUnicos.length > 0) {
        const valoresAutores = autoresUnicos.map((idAut) => [id, idAut]);
        await connection.query(
          "INSERT INTO libro_autores (FK_CODIGO_LIB, FK_CODIGO_AUT) VALUES ?",
          [valoresAutores],
        );
      }
    }

    await connection.commit();

    res.status(200).json({
      message: "Libro actualizado exitosamente",
      id: Number(id),
    });
  } catch (err) {
    await connection.rollback();

    if (err.code === "ER_DUP_ENTRY") {
      return res
        .status(409)
        .json({ error: "Ya existe otro libro con ese ISBN_LIB" });
    }
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res
        .status(400)
        .json({ error: "Uno de los géneros o autores enviados no existe" });
    }

    console.error("Error al actualizar el libro:", err);
    res.status(500).json({ error: "Error al actualizar el libro" });
  } finally {
    connection.release();
  }
});

// PATCH - CAMBIAR DISPONIBILIDAD DEL LIBRO (ESTADO_LIB = 1 o 0)
router.patch("/:id/estado", async (req, res) => {
  const { id } = req.params;
  const { ESTADO_LIB } = req.body;

  if (
    ESTADO_LIB !== 0 &&
    ESTADO_LIB !== 1 &&
    ESTADO_LIB !== true &&
    ESTADO_LIB !== false
  ) {
    return res
      .status(400)
      .json({
        error: "ESTADO_LIB debe ser 1 (Disponible) o 0 (Descatalogado)",
      });
  }

  try {
    const estadoNormalizado = ESTADO_LIB === true || ESTADO_LIB === 1 ? 1 : 0;

    const [results] = await db.query(
      "UPDATE libros SET ESTADO_LIB = ? WHERE CODIGO_LIB = ?",
      [estadoNormalizado, id],
    );

    if (results.affectedRows === 0) {
      return res.status(404).json({ error: "Libro no encontrado" });
    }

    res.status(200).json({
      message: "Estado del libro actualizado",
      id: Number(id),
      ESTADO_LIB: estadoNormalizado,
    });
  } catch (err) {
    console.error("Error al actualizar el estado del libro:", err);
    res.status(500).json({ error: "Error al actualizar el estado del libro" });
  }
});

// DELETE - ELIMINAR LIBRO POR ID
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [results] = await db.query(
      "DELETE FROM libros WHERE CODIGO_LIB = ?",
      [id],
    );

    if (results.affectedRows === 0) {
      return res.status(404).json({ error: "Libro no encontrado" });
    }

    res.status(200).json({
      message: "Libro eliminado exitosamente",
      id: Number(id),
    });
  } catch (err) {
    if (err.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        error:
          "No se puede eliminar el libro porque tiene pedidos registrados. Puedes descatalogarlo cambiando ESTADO_LIB a 0.",
      });
    }
    console.error("Error al eliminar el libro:", err);
    res.status(500).json({ error: "Error al eliminar el libro" });
  }
});

module.exports = router;
