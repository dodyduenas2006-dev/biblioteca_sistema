// backend/index.js
const express = require("express");
const cors = require("cors");
require("dotenv").config();

// Importar la conexión a la base de datos
const db = require("./src/db");

const app = express();

// Definir el puerto del servidor API
const PORT = process.env.PORT || 5000;

// Middlewares globales
app.use(cors());
app.use(express.json()); // Permite recibir y entender JSON en las peticiones POST/PUT

// Importar rutas del sistema de venta y recomendación de libros
const usuariosRoutes = require("./routes/usuarios");
const librosRoutes = require("./routes/libros");
const generosRoutes = require("./routes/generos");
const autoresRoutes = require("./routes/autores");
const libroAutoresRoutes = require("./routes/libro_autores");
const libroGenerosRoutes = require("./routes/libro_generos");
const pedidosRoutes = require("./routes/pedidos");
const detallePedidoRoutes = require("./routes/detalle_pedido");
const calificacionesRoutes = require("./routes/calificaciones");
const listaDeseadosRoutes = require("./routes/lista_deseados");
const historialBusquedaRoutes = require("./routes/historial_busqueda");
const interaccionesRoutes = require("./routes/interacciones_usuario");
const recomendacionesRoutes = require("./routes/recomendaciones_generadas");
const analiticaRoutes = require("./routes/analitica");

// Registrar rutas en la aplicación
app.use("/api/usuarios", usuariosRoutes);
app.use("/api/libros", librosRoutes);
app.use("/api/generos", generosRoutes);
app.use("/api/autores", autoresRoutes);
app.use("/api/libro-autores", libroAutoresRoutes);
app.use("/api/libro-generos", libroGenerosRoutes);
app.use("/api/pedidos", pedidosRoutes);
app.use("/api/detalle-pedido", detallePedidoRoutes);
app.use("/api/calificaciones", calificacionesRoutes);
app.use("/api/lista-deseados", listaDeseadosRoutes);
app.use("/api/historial-busqueda", historialBusquedaRoutes);
app.use("/api/interacciones", interaccionesRoutes);
app.use("/api/recomendaciones", recomendacionesRoutes);
app.use("/api/analitica", analiticaRoutes);

// Ruta de prueba general
app.get("/", (req, res) => {
  res.json({ mensaje: "¡API de Sistema de Librería y Recomendaciones funcionando!" });
});

// Poner el servidor a escuchar
app.listen(PORT, () => {
  console.log(`Servidor de Librería corriendo en http://localhost:${PORT}`);
});
