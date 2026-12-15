// backend/routes/pedidos.js
const express = require("express");
const router = express.Router();
const db = require("../src/db");

// GET - LISTAR PEDIDOS (opcionalmente filtrados por ?usuario=ID)
router.get("/", async (req, res) => {
  const usuarioId = req.query.usuario || req.query.FK_CODIGO_USU;

  try {
    let sql = `
      SELECT p.*, u.NOMBRE_USU, u.APELLIDO_USU, u.USERNAME_USU, u.EMAIL_USU
      FROM pedidos p
      LEFT JOIN usuarios u ON p.FK_CODIGO_USU = u.CODIGO_USU
      WHERE 1 = 1
    `;
    const params = [];

    if (usuarioId !== undefined && String(usuarioId).trim() !== "") {
      const idNum = Number(usuarioId);
      if (!Number.isInteger(idNum) || idNum <= 0) {
        return res.status(400).json({
          error: "El usuario indicado no es válido.",
        });
      }
      sql += " AND p.FK_CODIGO_USU = ?";
      params.push(idNum);
    }

    sql += " ORDER BY p.CODIGO_PED DESC";

    const [rows] = await db.query(sql, params);
    return res.json(rows);
  } catch (err) {
    console.error("Error al obtener pedidos:", err);
    return res.status(500).json({
      error: "No se pudieron cargar los pedidos en este momento.",
    });
  }
});

// GET - OBTENER UN PEDIDO POR ID CON SUS DETALLES
router.get("/:id", async (req, res) => {
  const idNum = Number(req.params.id);
  if (!Number.isInteger(idNum) || idNum <= 0) {
    return res.status(400).json({
      error: "El código de pedido no es válido.",
    });
  }

  try {
    const [pedidos] = await db.query(
      `SELECT p.*, u.NOMBRE_USU, u.APELLIDO_USU, u.USERNAME_USU, u.EMAIL_USU
       FROM pedidos p
       LEFT JOIN usuarios u ON p.FK_CODIGO_USU = u.CODIGO_USU
       WHERE p.CODIGO_PED = ?`,
      [idNum]
    );

    if (pedidos.length === 0) {
      return res.status(404).json({
        error: "No se encontró el pedido solicitado.",
      });
    }

    const [detalles] = await db.query(
      `SELECT dp.*, l.TITULO_LIB, l.PORTADA_URL
       FROM detalle_pedido dp
       LEFT JOIN libros l ON dp.FK_CODIGO_LIB = l.CODIGO_LIB
       WHERE dp.FK_CODIGO_PED = ?
       ORDER BY dp.CODIGO_DP ASC`,
      [idNum]
    );

    return res.json({
      ...pedidos[0],
      detalles,
    });
  } catch (err) {
    console.error("Error al obtener el detalle del pedido:", err);
    return res.status(500).json({
      error: "No se pudo cargar el detalle del pedido.",
    });
  }
});

// POST - CREAR PEDIDO (sin validar saldo ni dinero)
router.post("/", async (req, res) => {
  const body = req.body || {};
  const idUsuario = Number(body.FK_CODIGO_USU ?? body.usuarioId ?? body.CODIGO_USU);
  const direccion = String(
    body.DIRECCION_ENVIO ?? body.DIRECCION_ENVIO_PED ?? body.direccion ?? ""
  )
    .trim()
    .slice(0, 150);
  const items = Array.isArray(body.items) ? body.items : [];

  if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
    return res.status(400).json({
      error: "Debes iniciar sesión para realizar una compra.",
    });
  }

  if (!direccion) {
    return res.status(400).json({
      error: "Por favor ingresa una dirección de envío.",
    });
  }

  if (items.length === 0) {
    return res.status(400).json({
      error: "Tu carrito está vacío. Agrega al menos un libro antes de confirmar.",
    });
  }

  const itemsLimpios = [];
  for (const item of items) {
    const idLibro = Number(item.FK_CODIGO_LIB ?? item.CODIGO_LIB ?? item.idLibro);
    const cantidad = Number(item.CANTIDAD_DP ?? item.cantidad ?? 1);
    const precioUnitario = Number(
      item.PRECIO_UNITARIO ?? item.PRECIO_UNITARIO_DP ?? item.PRECIO_LIB ?? item.precio ?? 0
    );

    if (
      !Number.isInteger(idLibro) ||
      idLibro <= 0 ||
      !Number.isFinite(cantidad) ||
      cantidad <= 0
    ) {
      return res.status(400).json({
        error: "Hay un libro con cantidad inválida en el carrito.",
      });
    }

    itemsLimpios.push({
      FK_CODIGO_LIB: idLibro,
      CANTIDAD_DP: Math.floor(cantidad),
      PRECIO_UNITARIO:
        Number.isFinite(precioUnitario) && precioUnitario >= 0 ? precioUnitario : 0,
    });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const [usuarios] = await connection.query(
      "SELECT CODIGO_USU FROM usuarios WHERE CODIGO_USU = ? LIMIT 1",
      [idUsuario]
    );
    if (usuarios.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        error: "No se encontró tu cuenta de usuario. Vuelve a iniciar sesión.",
      });
    }

    const detallesFinales = [];
    for (const item of itemsLimpios) {
      const [libros] = await connection.query(
        "SELECT CODIGO_LIB, TITULO_LIB, PRECIO_LIB, STOCK_LIB FROM libros WHERE CODIGO_LIB = ? LIMIT 1",
        [item.FK_CODIGO_LIB]
      );

      if (libros.length === 0) {
        await connection.rollback();
        return res.status(400).json({
          error: "Uno de los libros de tu carrito ya no está disponible.",
        });
      }

      const libroDb = libros[0];
      const precioFinal =
        item.PRECIO_UNITARIO > 0
          ? item.PRECIO_UNITARIO
          : Number(libroDb.PRECIO_LIB || 0);
      const subtotalLinea = Number((item.CANTIDAD_DP * precioFinal).toFixed(2));

      detallesFinales.push({
        FK_CODIGO_LIB: item.FK_CODIGO_LIB,
        CANTIDAD_DP: item.CANTIDAD_DP,
        PRECIO_UNITARIO: precioFinal,
        SUBTOTAL_DP: subtotalLinea,
        STOCK_ACTUAL: Number(libroDb.STOCK_LIB ?? 0),
      });
    }

    const totalFinal = Number(
      detallesFinales.reduce((acc, d) => acc + d.SUBTOTAL_DP, 0).toFixed(2)
    );

    const [resPedido] = await connection.query(
      `INSERT INTO pedidos
        (FK_CODIGO_USU, TOTAL_PED, ESTADO_PED, DIRECCION_ENVIO)
       VALUES (?, ?, 'Pendiente', ?)`,
      [idUsuario, totalFinal, direccion]
    );

    const codigoPedido = resPedido.insertId;

    for (const det of detallesFinales) {
      await connection.query(
        `INSERT INTO detalle_pedido
          (FK_CODIGO_PED, FK_CODIGO_LIB, CANTIDAD_DP, PRECIO_UNITARIO, SUBTOTAL_DP)
         VALUES (?, ?, ?, ?, ?)`,
        [
          codigoPedido,
          det.FK_CODIGO_LIB,
          det.CANTIDAD_DP,
          det.PRECIO_UNITARIO,
          det.SUBTOTAL_DP,
        ]
      );

      const nuevoStock = Math.max(0, det.STOCK_ACTUAL - det.CANTIDAD_DP);
      await connection.query(
        "UPDATE libros SET STOCK_LIB = ? WHERE CODIGO_LIB = ?",
        [nuevoStock, det.FK_CODIGO_LIB]
      );
    }

    await connection.commit();

    return res.status(201).json({
      message: "Compra realizada con éxito.",
      id: codigoPedido,
      TOTAL_PED: totalFinal,
    });
  } catch (err) {
    await connection.rollback();
    console.error("Error al registrar el pedido:", err);
    return res.status(500).json({
      error: "Ocurrió un problema al procesar tu compra. Inténtalo de nuevo.",
    });
  } finally {
    connection.release();
  }
});

// PUT - ACTUALIZAR ESTADO DE UN PEDIDO
router.put("/:id", async (req, res) => {
  const idNum = Number(req.params.id);
  const estado = String(req.body?.ESTADO_PED ?? req.body?.estado ?? "").trim();

  if (!Number.isInteger(idNum) || idNum <= 0) {
    return res.status(400).json({
      error: "El código de pedido no es válido.",
    });
  }

  if (!estado) {
    return res.status(400).json({
      error: "Selecciona un estado para el pedido.",
    });
  }

  try {
    const [result] = await db.query(
      "UPDATE pedidos SET ESTADO_PED = ? WHERE CODIGO_PED = ?",
      [estado, idNum]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        error: "No se encontró el pedido indicado.",
      });
    }

    return res.json({
      message: "Estado del pedido actualizado.",
      id: idNum,
    });
  } catch (err) {
    console.error("Error al actualizar el pedido:", err);
    return res.status(500).json({
      error: "No se pudo actualizar el estado del pedido.",
    });
  }
});

// DELETE - ELIMINAR UN PEDIDO
router.delete("/:id", async (req, res) => {
  const idNum = Number(req.params.id);
  if (!Number.isInteger(idNum) || idNum <= 0) {
    return res.status(400).json({
      error: "El código de pedido no es válido.",
    });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query("DELETE FROM detalle_pedido WHERE FK_CODIGO_PED = ?", [idNum]);
    const [result] = await connection.query("DELETE FROM pedidos WHERE CODIGO_PED = ?", [idNum]);
    await connection.commit();

    if (result.affectedRows === 0) {
      return res.status(404).json({
        error: "No se encontró el pedido indicado.",
      });
    }

    return res.json({
      message: "Pedido eliminado correctamente.",
      id: idNum,
    });
  } catch (err) {
    await connection.rollback();
    console.error("Error al eliminar el pedido:", err);
    return res.status(500).json({
      error: "No se pudo eliminar el pedido.",
    });
  } finally {
    connection.release();
  }
});

module.exports = router;