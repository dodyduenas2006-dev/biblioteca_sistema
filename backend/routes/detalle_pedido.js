// backend/routes/detalle_pedido.js
const express = require("express");
const router = express.Router();
const db = require("../src/db");

// Función auxiliar para recalcular TOTAL_PED de un pedido
async function recalcularTotalPedido(connection, codigoPed) {
  const [[sumRow]] = await connection.query(
    "SELECT COALESCE(SUM(SUBTOTAL_DP), 0) AS total FROM detalle_pedido WHERE FK_CODIGO_PED = ?",
    [codigoPed],
  );
  await connection.query(
    "UPDATE pedidos SET TOTAL_PED = ? WHERE CODIGO_PED = ?",
    [Number(sumRow.total).toFixed(2), codigoPed],
  );
}

// GET - LISTAR DETALLES DE PEDIDO (con filtro opcional ?pedido= o ?libro=)
router.get("/", async (req, res) => {
  const { pedido, libro } = req.query;

  try {
    let query = `
      SELECT 
        dp.CODIGO_DP,
        dp.CANTIDAD_DP,
        dp.PRECIO_UNITARIO,
        dp.SUBTOTAL_DP,
        dp.FK_CODIGO_PED,
        dp.FK_CODIGO_LIB,
        l.TITULO_LIB,
        l.ISBN_LIB
      FROM detalle_pedido dp
      INNER JOIN libros l ON dp.FK_CODIGO_LIB = l.CODIGO_LIB
      WHERE 1 = 1
    `;

    const params = [];

    if (pedido) {
      query += " AND dp.FK_CODIGO_PED = ?";
      params.push(pedido);
    }

    if (libro) {
      query += " AND dp.FK_CODIGO_LIB = ?";
      params.push(libro);
    }

    query += " ORDER BY dp.CODIGO_DP DESC";

    const [results] = await db.query(query, params);
    res.json(results);
  } catch (err) {
    console.error("Error al obtener los detalles de pedido:", err);
    res.status(500).json({ error: "Error al obtener los detalles de pedido" });
  }
});

// GET - OBTENER UN DETALLE POR ID (CODIGO_DP)
router.get("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [results] = await db.query(
      `SELECT 
         dp.CODIGO_DP,
         dp.CANTIDAD_DP,
         dp.PRECIO_UNITARIO,
         dp.SUBTOTAL_DP,
         dp.FK_CODIGO_PED,
         dp.FK_CODIGO_LIB,
         l.TITULO_LIB,
         l.ISBN_LIB
       FROM detalle_pedido dp
       INNER JOIN libros l ON dp.FK_CODIGO_LIB = l.CODIGO_LIB
       WHERE dp.CODIGO_DP = ?`,
      [id],
    );

    if (results.length === 0) {
      return res.status(404).json({ error: "Detalle de pedido no encontrado" });
    }

    res.json(results[0]);
  } catch (err) {
    console.error("Error al obtener el detalle de pedido:", err);
    res.status(500).json({ error: "Error al obtener el detalle de pedido" });
  }
});

// POST - AGREGAR ÍTEM A DETALLE_PEDIDO (calcula SUBTOTAL_DP y actualiza TOTAL_PED)
router.post("/", async (req, res) => {
  const { CANTIDAD_DP, PRECIO_UNITARIO, FK_CODIGO_PED, FK_CODIGO_LIB } =
    req.body;

  const cantidad = Number(CANTIDAD_DP);
  if (
    !FK_CODIGO_PED ||
    !FK_CODIGO_LIB ||
    isNaN(cantidad) ||
    cantidad <= 0 ||
    !Number.isInteger(cantidad)
  ) {
    return res.status(400).json({
      error:
        "FK_CODIGO_PED, FK_CODIGO_LIB y CANTIDAD_DP (entero mayor a 0) son obligatorios",
    });
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    let precioUnit =
      PRECIO_UNITARIO !== undefined &&
      PRECIO_UNITARIO !== null &&
      PRECIO_UNITARIO !== ""
        ? Number(PRECIO_UNITARIO)
        : null;

    if (precioUnit === null) {
      const [libros] = await connection.query(
        "SELECT PRECIO_LIB FROM libros WHERE CODIGO_LIB = ?",
        [Number(FK_CODIGO_LIB)],
      );
      if (libros.length === 0) {
        await connection.rollback();
        return res
          .status(404)
          .json({ error: "El libro (FK_CODIGO_LIB) no existe" });
      }
      precioUnit = Number(libros[0].PRECIO_LIB);
    }

    if (isNaN(precioUnit) || precioUnit < 0) {
      await connection.rollback();
      return res
        .status(400)
        .json({ error: "PRECIO_UNITARIO debe ser mayor o igual a 0" });
    }

    const subtotal = Number((cantidad * precioUnit).toFixed(2));

    const [results] = await connection.query(
      `INSERT INTO detalle_pedido
         (CANTIDAD_DP, PRECIO_UNITARIO, SUBTOTAL_DP, FK_CODIGO_PED, FK_CODIGO_LIB)
       VALUES (?, ?, ?, ?, ?)`,
      [
        cantidad,
        precioUnit,
        subtotal,
        Number(FK_CODIGO_PED),
        Number(FK_CODIGO_LIB),
      ],
    );

    await recalcularTotalPedido(connection, Number(FK_CODIGO_PED));
    await connection.commit();

    res.status(201).json({
      message: "Detalle de pedido agregado exitosamente",
      id: results.insertId,
      SUBTOTAL_DP: subtotal,
    });
  } catch (err) {
    await connection.rollback();
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        error: "El pedido (FK_CODIGO_PED) o el libro (FK_CODIGO_LIB) no existe",
      });
    }
    console.error("Error al crear detalle de pedido:", err);
    res.status(500).json({ error: "Error al crear detalle de pedido" });
  } finally {
    connection.release();
  }
});

// PUT - ACTUALIZAR DETALLE DE PEDIDO (recalcula SUBTOTAL_DP y TOTAL_PED)
router.put("/:id", async (req, res) => {
  const { id } = req.params;
  const { CANTIDAD_DP, PRECIO_UNITARIO, FK_CODIGO_PED, FK_CODIGO_LIB } =
    req.body;

  const cantidad = Number(CANTIDAD_DP);
  const precioUnit = Number(PRECIO_UNITARIO);

  if (
    !FK_CODIGO_PED ||
    !FK_CODIGO_LIB ||
    isNaN(cantidad) ||
    cantidad <= 0 ||
    !Number.isInteger(cantidad) ||
    isNaN(precioUnit) ||
    precioUnit < 0
  ) {
    return res.status(400).json({
      error:
        "Datos inválidos: verifique FK_CODIGO_PED, FK_CODIGO_LIB, CANTIDAD_DP (> 0) y PRECIO_UNITARIO (>= 0)",
    });
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [actualRows] = await connection.query(
      "SELECT FK_CODIGO_PED FROM detalle_pedido WHERE CODIGO_DP = ?",
      [id],
    );

    if (actualRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: "Detalle de pedido no encontrado" });
    }

    const pedidoAnterior = actualRows[0].FK_CODIGO_PED;
    const subtotal = Number((cantidad * precioUnit).toFixed(2));

    await connection.query(
      `UPDATE detalle_pedido
       SET CANTIDAD_DP = ?, PRECIO_UNITARIO = ?, SUBTOTAL_DP = ?, FK_CODIGO_PED = ?, FK_CODIGO_LIB = ?
       WHERE CODIGO_DP = ?`,
      [
        cantidad,
        precioUnit,
        subtotal,
        Number(FK_CODIGO_PED),
        Number(FK_CODIGO_LIB),
        id,
      ],
    );

    await recalcularTotalPedido(connection, pedidoAnterior);
    if (Number(pedidoAnterior) !== Number(FK_CODIGO_PED)) {
      await recalcularTotalPedido(connection, Number(FK_CODIGO_PED));
    }

    await connection.commit();

    res.status(200).json({
      message: "Detalle de pedido actualizado exitosamente",
      id: Number(id),
      SUBTOTAL_DP: subtotal,
    });
  } catch (err) {
    await connection.rollback();
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        error: "El pedido (FK_CODIGO_PED) o el libro (FK_CODIGO_LIB) no existe",
      });
    }
    console.error("Error al actualizar detalle de pedido:", err);
    res.status(500).json({ error: "Error al actualizar detalle de pedido" });
  } finally {
    connection.release();
  }
});

// DELETE - ELIMINAR DETALLE DE PEDIDO (recalcula TOTAL_PED)
router.delete("/:id", async (req, res) => {
  const { id } = req.params;
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [actualRows] = await connection.query(
      "SELECT FK_CODIGO_PED FROM detalle_pedido WHERE CODIGO_DP = ?",
      [id],
    );

    if (actualRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: "Detalle de pedido no encontrado" });
    }

    const codigoPed = actualRows[0].FK_CODIGO_PED;

    await connection.query("DELETE FROM detalle_pedido WHERE CODIGO_DP = ?", [
      id,
    ]);
    await recalcularTotalPedido(connection, codigoPed);

    await connection.commit();

    res.status(200).json({
      message: "Detalle de pedido eliminado exitosamente",
      id: Number(id),
    });
  } catch (err) {
    await connection.rollback();
    console.error("Error al eliminar detalle de pedido:", err);
    res.status(500).json({ error: "Error al eliminar detalle de pedido" });
  } finally {
    connection.release();
  }
});

module.exports = router;
