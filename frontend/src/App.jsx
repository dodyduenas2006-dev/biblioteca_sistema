// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Login from "./pages/Login";

function ModuloPendiente({ titulo }) {
  return (
    <div className="card border-0 shadow-sm">
      <div className="card-body p-4">
        <h5 className="fw-bold mb-1">{titulo}</h5>
        <p className="text-muted small mb-0">
          Modulo para conectar vista y formularios con la API de libreria.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<Layout />}>
          <Route path="/" element={<Navigate to="/catalogo" replace />} />

          <Route
            path="/catalogo"
            element={<ModuloPendiente titulo="Catálogo y Recomendaciones" />}
          />

          <Route
            path="/libros"
            element={<ModuloPendiente titulo="Gestión de Libros" />}
          />

          <Route
            path="/calificaciones"
            element={<ModuloPendiente titulo="Calificaciones y Reseñas" />}
          />

          <Route
            path="/lista-deseados"
            element={<ModuloPendiente titulo="Lista de Deseados" />}
          />

          <Route
            path="/pedidos"
            element={<ModuloPendiente titulo="Pedidos y Compras" />}
          />

          <Route
            path="/usuarios"
            element={<ModuloPendiente titulo="Usuarios" />}
          />
        </Route>

        <Route path="*" element={<Navigate to="/catalogo" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
