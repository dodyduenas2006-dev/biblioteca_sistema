// backend/src/db.js
const mysql = require("mysql2/promise");
require("dotenv").config();

const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "libreria",
  port: Number(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Prueba inicial de conexión al levantar el servidor
db.getConnection()
  .then((connection) => {
    console.log("CONEXION EXITOSA A LA BASE DE DATOS MYSQL LIBRERIA");
    connection.release();
  })
  .catch((err) => {
    console.error("ERROR AL CONECTARSE CON LA BASE DE DATOS: ", err);
  });

module.exports = db;