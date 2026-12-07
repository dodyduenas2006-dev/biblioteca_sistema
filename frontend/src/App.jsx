import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import AdminPanel from "./pages/AdminPanel";

function ModuloPendiente({ titulo }) {
  return (
    <div
      className="h-100 p-4"
      style={{
        backgroundColor: "#242424",
        color: "#F2F0EA",
        border: "1px solid #303030",
        borderRadius: "14px",
      }}
    >
      <h5 className="fw-bold mb-1" style={{ color: "#F2F0EA" }}>
        {titulo}
      </h5>
      <p className="small mb-0" style={{ color: "#8C8C8C" }}>
        Módulo listo para conectar vista y formularios con la API de librería.
      </p>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/catalogo" replace />} />
          <Route
            path="catalogo"
            element={<ModuloPendiente titulo="Catálogo y Recomendaciones" />}
          />
          <Route
            path="libros"
            element={<ModuloPendiente titulo="Gestión de Libros" />}
          />
          <Route
            path="calificaciones"
            element={<ModuloPendiente titulo="Calificaciones" />}
          />
          <Route
            path="lista-deseados"
            element={<ModuloPendiente titulo="Lista de deseados" />}
          />
          <Route
            path="pedidos"
            element={<ModuloPendiente titulo="Pedidos" />}
          />
          <Route
            path="usuarios"
            element={<ModuloPendiente titulo="Usuarios" />}
          />
          <Route path="admin" element={<AdminPanel />} />
        </Route>

        <Route path="*" element={<Navigate to="/catalogo" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
