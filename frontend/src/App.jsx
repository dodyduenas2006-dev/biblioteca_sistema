// frontend/src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import AdminPanel from "./pages/AdminPanel";
import DashboardAnalitico from "./pages/DashboardAnalitico";
import Explorar from "./pages/Explorar";
import Catalogo from "./pages/Catalogo";
import DetalleLibro from "./pages/DetalleLibro";
import Calificaciones from "./pages/Calificaciones";
import ListaDeseados from "./pages/ListaDeseados";
import Pedidos from "./pages/Pedidos";
import Usuarios from "./pages/Usuarios";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/catalogo" replace />} />
          <Route path="catalogo" element={<Explorar />} />
          <Route path="libros" element={<Catalogo />} />
          <Route path="libros/:id" element={<DetalleLibro />} />
          <Route path="calificaciones" element={<Calificaciones />} />
          <Route path="lista-deseados" element={<ListaDeseados />} />
          <Route path="pedidos" element={<Pedidos />} />
          <Route path="usuarios" element={<Usuarios />} />
          <Route path="admin" element={<AdminPanel />} />
          <Route path="dashboard" element={<DashboardAnalitico />} />
        </Route>

        <Route path="*" element={<Navigate to="/catalogo" replace />} />
      </Routes>
    </BrowserRouter>
  );
}