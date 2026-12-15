// backend/routes/usuarios.js
const express = require("express");
const router = express.Router();
const db = require("../src/db");
const bcrypt = require("bcrypt");

// POST - INICIAR SESIÓN (valida correo/usuario, estado activo y contraseña con bcrypt)
router.post("/login", async (req, res) => {
  const { identificador, email, usuario, password } = req.body || {};
  const loginInput = String(identificador || email || usuario || "").trim().toLowerCase();

  if (!loginInput || !password) {
    return res.status(400).json({
      error: "Debes ingresar tu correo o nombre de usuario y tu contraseña.",
    });
  }

  try {
    const [rows] = await db.query(
      `SELECT CODIGO_USU, NOMBRE_USU, APELLIDO_USU, USERNAME_USU, EMAIL_USU,
              PASSWORD_USU, ROL_USU, ESTADO_USU, FECHA_REGISTRO
       FROM usuarios
       WHERE LOWER(EMAIL_USU) = ? OR LOWER(USERNAME_USU) = ?
       LIMIT 1`,
      [loginInput, loginInput]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        error: "Correo, usuario o contraseña incorrectos.",
      });
    }

    const user = rows[0];

    if (Number(user.ESTADO_USU) !== 1) {
      return res.status(403).json({
        error: "Este usuario se encuentra inactivo. Contacta al administrador.",
      });
    }

    const passwordValida = await bcrypt.compare(String(password), String(user.PASSWORD_USU || ""));
    if (!passwordValida) {
      return res.status(401).json({
        error: "Correo, usuario o contraseña incorrectos.",
      });
    }

    // Nunca devolver PASSWORD_USU al frontend
    const { PASSWORD_USU, ...usuarioSeguro } = user;

    return res.status(200).json({
      message: "Inicio de sesión exitoso",
      usuario: usuarioSeguro,
    });
  } catch (err) {
    console.error("Error en POST /api/usuarios/login:", err);
    return res.status(500).json({
      error: "Error interno al verificar las credenciales.",
    });
  }
});

// GET - LISTAR TODOS LOS USUARIOS (sin devolver PASSWORD_USU)
router.get("/", async (req, res) => {
  try {
    const [results] = await db.query(
      `SELECT CODIGO_USU, NOMBRE_USU, APELLIDO_USU, USERNAME_USU, EMAIL_USU, ROL_USU, ESTADO_USU, FECHA_REGISTRO
       FROM usuarios
       ORDER BY CODIGO_USU DESC`
    );
    res.json(results);
  } catch (err) {
    console.error("Error al obtener los usuarios:", err);
    res.status(500).json({ error: "Error al obtener los usuarios" });
  }
});

// GET - OBTENER UN USUARIO POR ID
router.get("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [results] = await db.query(
      `SELECT CODIGO_USU, NOMBRE_USU, APELLIDO_USU, USERNAME_USU, EMAIL_USU, ROL_USU, ESTADO_USU, FECHA_REGISTRO
       FROM usuarios
       WHERE CODIGO_USU = ?`,
      [id]
    );

    if (results.length === 0) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    res.json(results[0]);
  } catch (err) {
    console.error("Error al obtener el usuario:", err);
    res.status(500).json({ error: "Error al obtener el usuario" });
  }
});

// POST - CREAR USUARIO (encripta PASSWORD_USU con bcrypt)
router.post("/", async (req, res) => {
  const {
    NOMBRE_USU,
    APELLIDO_USU,
    USERNAME_USU,
    EMAIL_USU,
    PASSWORD_USU,
    ROL_USU,
    ESTADO_USU,
  } = req.body;

  if (!NOMBRE_USU || !APELLIDO_USU || !USERNAME_USU || !EMAIL_USU || !PASSWORD_USU) {
    return res.status(400).json({
      error: "Faltan campos obligatorios (NOMBRE_USU, APELLIDO_USU, USERNAME_USU, EMAIL_USU, PASSWORD_USU)",
    });
  }

  try {
    const hashedPassword = await bcrypt.hash(String(PASSWORD_USU), 10);

    const query = `
      INSERT INTO usuarios
        (NOMBRE_USU, APELLIDO_USU, USERNAME_USU, EMAIL_USU, PASSWORD_USU, ROL_USU, ESTADO_USU)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      NOMBRE_USU.trim(),
      APELLIDO_USU.trim(),
      USERNAME_USU.trim(),
      EMAIL_USU.trim().toLowerCase(),
      hashedPassword,
      ROL_USU || "Lector",
      ESTADO_USU !== undefined ? Number(ESTADO_USU) : 1,
    ];

    const [results] = await db.query(query, values);

    res.status(201).json({
      message: "Usuario creado exitosamente",
      id: results.insertId,
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        error: "Ya existe un usuario con ese correo o nombre de usuario",
      });
    }
    console.error("Error al crear el usuario:", err);
    res.status(500).json({ error: "Error al crear el usuario" });
  }
});

// PUT - ACTUALIZAR DATOS DE USUARIO (si envían PASSWORD_USU, la re-encripta)
router.put("/:id", async (req, res) => {
  const { id } = req.params;
  const {
    NOMBRE_USU,
    APELLIDO_USU,
    USERNAME_USU,
    EMAIL_USU,
    PASSWORD_USU,
    ROL_USU,
    ESTADO_USU,
  } = req.body;

  if (!NOMBRE_USU || !APELLIDO_USU || !USERNAME_USU || !EMAIL_USU) {
    return res.status(400).json({
      error: "Faltan campos obligatorios (NOMBRE_USU, APELLIDO_USU, USERNAME_USU, EMAIL_USU)",
    });
  }

  try {
    let query;
    let values;

    if (PASSWORD_USU && String(PASSWORD_USU).trim() !== "") {
      const hashedPassword = await bcrypt.hash(String(PASSWORD_USU), 10);
      query = `
        UPDATE usuarios
        SET NOMBRE_USU = ?, APELLIDO_USU = ?, USERNAME_USU = ?, EMAIL_USU = ?,
            PASSWORD_USU = ?, ROL_USU = ?, ESTADO_USU = ?
        WHERE CODIGO_USU = ?
      `;
      values = [
        NOMBRE_USU.trim(),
        APELLIDO_USU.trim(),
        USERNAME_USU.trim(),
        EMAIL_USU.trim().toLowerCase(),
        hashedPassword,
        ROL_USU || "Lector",
        ESTADO_USU !== undefined ? Number(ESTADO_USU) : 1,
        id,
      ];
    } else {
      query = `
        UPDATE usuarios
        SET NOMBRE_USU = ?, APELLIDO_USU = ?, USERNAME_USU = ?, EMAIL_USU = ?,
            ROL_USU = ?, ESTADO_USU = ?
        WHERE CODIGO_USU = ?
      `;
      values = [
        NOMBRE_USU.trim(),
        APELLIDO_USU.trim(),
        USERNAME_USU.trim(),
        EMAIL_USU.trim().toLowerCase(),
        ROL_USU || "Lector",
        ESTADO_USU !== undefined ? Number(ESTADO_USU) : 1,
        id,
      ];
    }

    const [results] = await db.query(query, values);

    if (results.affectedRows === 0) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    res.status(200).json({
      message: "Usuario actualizado exitosamente",
      id: Number(id),
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        error: "Ya existe otro usuario con ese correo o nombre de usuario",
      });
    }
    console.error("Error al actualizar el usuario:", err);
    res.status(500).json({ error: "Error al actualizar el usuario" });
  }
});

// PATCH - ACTIVAR O DESACTIVAR USUARIO (ESTADO_USU = 1 o 0)
router.patch("/:id/estado", async (req, res) => {
  const { id } = req.params;
  const { ESTADO_USU } = req.body;

  if (ESTADO_USU !== 0 && ESTADO_USU !== 1 && ESTADO_USU !== true && ESTADO_USU !== false) {
    return res.status(400).json({ error: "ESTADO_USU debe ser 1 (Activo) o 0 (Inactivo)" });
  }

  try {
    const estadoNormalizado = ESTADO_USU === true || ESTADO_USU === 1 ? 1 : 0;

    const [results] = await db.query(
      "UPDATE usuarios SET ESTADO_USU = ? WHERE CODIGO_USU = ?",
      [estadoNormalizado, id]
    );

    if (results.affectedRows === 0) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    res.status(200).json({
      message: "Estado del usuario actualizado",
      id: Number(id),
      ESTADO_USU: estadoNormalizado,
    });
  } catch (err) {
    console.error("Error al actualizar el estado del usuario:", err);
    res.status(500).json({ error: "Error al actualizar el estado del usuario" });
  }
});

// DELETE - ELIMINAR USUARIO POR ID
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [results] = await db.query(
      "DELETE FROM usuarios WHERE CODIGO_USU = ?",
      [id]
    );

    if (results.affectedRows === 0) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    res.status(200).json({
      message: "Usuario eliminado exitosamente",
      id: Number(id),
    });
  } catch (err) {
    if (err.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        error: "No se puede eliminar el usuario porque tiene pedidos asociados",
      });
    }
    console.error("Error al eliminar el usuario:", err);
    res.status(500).json({ error: "Error al eliminar el usuario" });
  }
});

module.exports = router;