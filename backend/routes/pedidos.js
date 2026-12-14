// backend/routes/pedidos.js
const express = require("express");
const router = express.Router();
const db = require("../src/db");

const ESTADOS_VALIDOS = [
  "Pendiente",
  "Pagado",
  "Enviado",
  "Entregado",
  "Cancelado",
];

// GET - LISTAR PEDIDOS (con filtro opcional ?usuario= y ?estado=)
router.get("/", async (req, res) => {
  const { usuario, estado } = req.query;

  try {
    let query = `
      SELECT 
        p.CODIGO_PED,
        p.FECHA_PED,
        p.ESTADO_PED,
        p.DIRECCION_ENVIO,
        p.TOTAL_PED,
        p.FK_CODIGO_USU,
        u.USERNAME_USU,
        u.NOMBRE_USU,
        u.APELLIDO_USU,
        COUNT(dp.CODIGO_DP) AS TOTAL_ITEMS
      FROM pedidos p
      INNER JOIN usuarios u ON p.FK_CODIGO_USU = u.CODIGO_USU
      LEFT JOIN detalle_pedido dp ON p.CODIGO_PED = dp.FK_CODIGO_PED
      WHERE 1 = 1
    `;

    const params = [];

    if (usuario) {
      query += " AND p.FK_CODIGO_USU = ?";
      params.push(usuario);
    }

    if (estado) {
      query += " AND p.ESTADO_PED = ?";
      params.push(estado);
    }

    query += `
      GROUP BY p.CODIGO_PED
      ORDER BY p.FECHA_PED DESC, p.CODIGO_PED DESC
    `;

    const [results] = await db.query(query, params);
    res.json(results);
  } catch (err) {
    console.error("Error al obtener los pedidos:", err);
    res.status(500).json({ error: "Error al obtener los pedidos" });
  }
});

// GET - OBTENER UN PEDIDO POR ID CON SU DETALLE DE ÍTEMS
router.get("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [pedidos] = await db.query(
      `SELECT 
         p.CODIGO_PED,
         p.FECHA_PED,
         p.ESTADO_PED,
         p.DIRECCION_ENVIO,
         p.TOTAL_PED,
         p.FK_CODIGO_USU,
         u.USERNAME_USU,
         u.NOMBRE_USU,
         u.APELLIDO_USU
       FROM pedidos p
       INNER JOIN usuarios u ON p.FK_CODIGO_USU = u.CODIGO_USU
       WHERE p.CODIGO_PED = ?`,
      [id],
    );

    if (pedidos.length === 0) {
      return res.status(404).json({ error: "Pedido no encontrado" });
    }

    const [items] = await db.query(
      `SELECT 
         dp.CODIGO_DP,
         dp.CANTIDAD_DP,
         dp.PRECIO_UNITARIO,
         dp.SUBTOTAL_DP,
         dp.FK_CODIGO_LIB,
         l.TITULO_LIB,
         l.ISBN_LIB,
         l.PORTADA_URL
       FROM detalle_pedido dp
       INNER JOIN libros l ON dp.FK_CODIGO_LIB = l.CODIGO_LIB
       WHERE dp.FK_CODIGO_PED = ?`,
      [id],
    );

    res.json({
      ...pedidos[0],
      items,
    });
  } catch (err) {
    console.error("Error al obtener el detalle del pedido:", err);
    res.status(500).json({ error: "Error al obtener el detalle del pedido" });
  }
});

// POST - REGISTRAR PEDIDO COMPLETO (transacción con detalle_pedido y descuento de STOCK_LIB)
router.post("/", async (req, res) => {
  const { FK_CODIGO_USU, DIRECCION_ENVIO, ESTADO_PED, items } = req.body;

  if (!FK_CODIGO_USU || !DIRECCION_ENVIO || DIRECCION_ENVIO.trim() === "") {
    return res.status(400).json({
      error: "Los campos FK_CODIGO_USU y DIRECCION_ENVIO son obligatorios",
    });
  }

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      error:
        "Debe enviar al menos un ítem en 'items' [{ FK_CODIGO_LIB, CANTIDAD_DP }]",
    });
  }

  const estadoInicial = ESTADO_PED || "Pendiente";
  if (!ESTADOS_VALIDOS.includes(estadoInicial)) {
    return res.status(400).json({
      error: `ESTADO_PED inválido. Valores permitidos: ${ESTADOS_VALIDOS.join(", ")}`,
    });
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // Verificar que el usuario exista
    const [usuarios] = await connection.query(
      "SELECT CODIGO_USU FROM usuarios WHERE CODIGO_USU = ?",
      [Number(FK_CODIGO_USU)],
    );
    if (usuarios.length === 0) {
      await connection.rollback();
      return res
        .status(404)
        .json({ error: "El usuario (FK_CODIGO_USU) no existe" });
    }

    let totalPedido = 0;
    const detallesPreparados = [];

    for (const item of items) {
      const idLibro = Number(item.FK_CODIGO_LIB);
      const cantidad = Number(item.CANTIDAD_DP);

      if (
        !idLibro ||
        isNaN(cantidad) ||
        cantidad <= 0 ||
        !Number.isInteger(cantidad)
      ) {
        await connection.rollback();
        return res.status(400).json({
          error:
            "Cada ítem debe incluir FK_CODIGO_LIB válido y CANTIDAD_DP entero mayor a 0",
        });
      }

      const [libros] = await connection.query(
        "SELECT CODIGO_LIB, TITULO_LIB, PRECIO_LIB, STOCK_LIB, ESTADO_LIB FROM libros WHERE CODIGO_LIB = ? FOR UPDATE",
        [idLibro],
      );

      if (libros.length === 0) {
        await connection.rollback();
        return res
          .status(404)
          .json({ error: `El libro con ID ${idLibro} no existe` });
      }

      const libro = libros[0];
      if (libro.STOCK_LIB < cantidad) {
        await connection.rollback();
        return res.status(409).json({
          error: `Stock insuficiente para "${libro.TITULO_LIB}" (Disponible: ${libro.STOCK_LIB}, Solicitado:${cantidad})`,
        });
      }

      const precioUnitario = Number(libro.PRECIO_LIB);
      const subtotal = Number((precioUnitario * cantidad).toFixed(2));
      totalPedido = Number((totalPedido + subtotal).toFixed(2));

      detallesPreparados.push({
        FK_CODIGO_LIB: idLibro,
        CANTIDAD_DP: cantidad,
        PRECIO_UNITARIO: precioUnitario,
        SUBTOTAL_DP: subtotal,
      });
    }

    const [resultPedido] = await connection.query(
      `INSERT INTO pedidos
         (ESTADO_PED, DIRECCION_ENVIO, TOTAL_PED, FK_CODIGO_USU)
       VALUES (?, ?, ?, ?)`,
      [
        estadoInicial,
        DIRECCION_ENVIO.trim(),
        totalPedido,
        Number(FK_CODIGO_USU),
      ],
    );

    const pedidoId = resultPedido.insertId;

    for (const det of detallesPreparados) {
      await connection.query(
        `INSERT INTO detalle_pedido
           (CANTIDAD_DP, PRECIO_UNITARIO, SUBTOTAL_DP, FK_CODIGO_PED, FK_CODIGO_LIB)
         VALUES (?, ?, ?, ?, ?)`,
        [
          det.CANTIDAD_DP,
          det.PRECIO_UNITARIO,
          det.SUBTOTAL_DP,
          pedidoId,
          det.FK_CODIGO_LIB,
        ],
      );

      await connection.query(
        "UPDATE libros SET STOCK_LIB = STOCK_LIB - ? WHERE CODIGO_LIB = ?",
        [det.CANTIDAD_DP, det.FK_CODIGO_LIB],
      );
    }

    await connection.commit();

    res.status(201).json({
      message: "Pedido registrado exitosamente",
      id: pedidoId,
      TOTAL_PED: totalPedido,
    });
  } catch (err) {
    await connection.rollback();
    console.error("Error al registrar el pedido:", err);
    res.status(500).json({ error: "Error al registrar el pedido" });
  } finally {
    connection.release();
  }
});

// PATCH - ACTUALIZAR ESTADO DEL PEDIDO (si pasa a 'Cancelado', restaura stock)
router.patch("/:id/estado", async (req, res) => {
  const { id } = req.params;
  const { ESTADO_PED } = req.body;

  if (!ESTADO_PED || !ESTADOS_VALIDOS.includes(ESTADO_PED)) {
    return res.status(400).json({
      error: `ESTADO_PED es obligatorio y debe ser uno de: ${ESTADOS_VALIDOS.join(", ")}`,
    });
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [pedidos] = await connection.query(
      "SELECT CODIGO_PED, ESTADO_PED FROM pedidos WHERE CODIGO_PED = ? FOR UPDATE",
      [id],
    );

    if (pedidos.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: "Pedido no encontrado" });
    }

    const estadoAnterior = pedidos[0].ESTADO_PED;

    await connection.query(
      "UPDATE pedidos SET ESTADO_PED = ? WHERE CODIGO_PED = ?",
      [ESTADO_PED, id],
    );

    // Si se cancela un pedido que antes no estaba cancelado, devolver stock
    if (ESTADO_PED === "Cancelado" && estadoAnterior !== "Cancelado") {
      const [detalles] = await connection.query(
        "SELECT FK_CODIGO_LIB, CANTIDAD_DP FROM detalle_pedido WHERE FK_CODIGO_PED = ?",
        [id],
      );
      for (const det of detalles) {
        await connection.query(
          "UPDATE libros SET STOCK_LIB = STOCK_LIB + ? WHERE CODIGO_LIB = ?",
          [det.CANTIDAD_DP, det.FK_CODIGO_LIB],
        );
      }
    }

    await connection.commit();

    res.status(200).json({
      message: "Estado del pedido actualizado exitosamente",
      id: Number(id),
      ESTADO_PED,
    });
  } catch (err) {
    await connection.rollback();
    console.error("Error al actualizar el estado del pedido:", err);
    res.status(500).json({ error: "Error al actualizar el estado del pedido" });
  } finally {
    connection.release();
  }
});

module.exports = router;
