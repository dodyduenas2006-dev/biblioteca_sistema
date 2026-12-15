// frontend/src/utils/carrito.js
export function obtenerUsuarioActual() {
  if (localStorage.getItem("modo_murcielago") === "invitado") {
    return null;
  }

  const raw = localStorage.getItem("usuario_murcielago");
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function obtenerClaveCarrito() {
  const usuario = obtenerUsuarioActual();
  if (!usuario) {
    return "carrito_murcielago_invitado";
  }

  const idUsuario =
    usuario.CODIGO_USU ??
    usuario.codigo_usu ??
    usuario.id ??
    usuario.ID ??
    usuario.EMAIL_USU ??
    usuario.email_usu;

  return idUsuario !== undefined && idUsuario !== null && String(idUsuario).trim() !== ""
    ? `carrito_murcielago_u_${String(idUsuario).trim()}`
    : "carrito_murcielago_invitado";
}

function normalizarItem(item) {
  if (!item || typeof item !== "object") return null;

  const codigoLibro =
    item.FK_CODIGO_LIB ?? item.CODIGO_LIB ?? item.codigo_lib ?? item.id;

  if (codigoLibro === undefined || codigoLibro === null) return null;

  const cantidad = Math.max(
    1,
    Number(item.CANTIDAD_DP ?? item.cantidad_dp ?? item.cantidad ?? 1) || 1
  );

  const precio = Number(
    item.PRECIO_LIB ?? item.precio_lib ?? item.PRECIO_UNITARIO_DP ?? item.precio ?? 0
  ) || 0;

  return {
    FK_CODIGO_LIB: Number(codigoLibro),
    TITULO_LIB: String(item.TITULO_LIB ?? item.titulo_lib ?? item.titulo ?? "Libro"),
    PRECIO_LIB: precio,
    CANTIDAD_DP: cantidad,
  };
}

export function leerCarritoUsuario() {
  const clave = obtenerClaveCarrito();
  try {
    const raw = localStorage.getItem(clave);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizarItem).filter(Boolean);
  } catch {
    return [];
  }
}

export function guardarCarritoUsuario(items) {
  const clave = obtenerClaveCarrito();
  const normalizados = Array.isArray(items)
    ? items.map(normalizarItem).filter(Boolean)
    : [];
  localStorage.setItem(clave, JSON.stringify(normalizados));
  window.dispatchEvent(new Event("carrito-actualizado"));
  return normalizados;
}

export function agregarLibroAlCarrito(libro) {
  if (!libro) return [];
  const actual = leerCarritoUsuario();
  const codigoLibro = Number(
    libro.FK_CODIGO_LIB ?? libro.CODIGO_LIB ?? libro.codigo_lib ?? libro.id
  );
  if (!codigoLibro) return actual;

  const idx = actual.findIndex((i) => Number(i.FK_CODIGO_LIB) === codigoLibro);
  if (idx >= 0) {
    actual[idx] = {
      ...actual[idx],
      CANTIDAD_DP: Number(actual[idx].CANTIDAD_DP || 1) + 1,
    };
  } else {
    actual.push({
      FK_CODIGO_LIB: codigoLibro,
      TITULO_LIB: String(libro.TITULO_LIB ?? libro.titulo ?? "Libro"),
      PRECIO_LIB: Number(libro.PRECIO_LIB ?? libro.precio ?? 0) || 0,
      CANTIDAD_DP: 1,
    });
  }

  return guardarCarritoUsuario(actual);
}

export function vaciarCarritoUsuario() {
  return guardarCarritoUsuario([]);
}

export function obtenerCantidadCarritoUsuario() {
  return leerCarritoUsuario().reduce(
    (acc, item) => acc + Number(item.CANTIDAD_DP || 1),
    0
  );
}