// ===== Configuración =====
const MAX_MB = 5;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
const STORAGE_KEY = "flo_submissions";

// Utilidad simple para mensajes
function showToast(msg, type = "ok") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(() => toast.classList.add("show"), 10);
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 250);
  }, 2500);
}

// ===== LocalStorage helpers =====
function loadSubmissions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}
function saveSubmissions(arr) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
}
function addSubmission(entry) {
  const data = loadSubmissions();
  data.push(entry);
  saveSubmissions(data);
}

// ===== Admin (listado / export / limpiar) =====
function renderAdmin() {
  const table = document.getElementById("admin-table");
  if (!table) return;

  const tbody = table.querySelector("tbody");
  const rows = loadSubmissions();
  tbody.innerHTML = "";

  if (!rows.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 7;
    td.textContent = "Sin envíos aún.";
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  for (const r of rows) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${new Date(r.timestamp).toLocaleString()}</td>
      <td>${r.contacto?.nombre ?? ""}</td>
      <td>${r.contacto?.email ?? ""}</td>
      <td>${r.contacto?.mensaje ?? ""}</td>
      <td>${r.fan?.nombre ?? ""} / ${r.fan?.ciudad ?? ""}</td>
      <td>${r.fan?.comentario ?? ""}</td>
      <td>${r.fotoNombre ?? ""}</td>
    `;
    tbody.appendChild(tr);
  }
}

function exportCSV() {
  const rows = loadSubmissions();
  if (!rows.length) return showToast("No hay datos para exportar", "error");

  const header = [
    "timestamp","contacto_nombre","contacto_email","contacto_mensaje",
    "fan_nombre","fan_ciudad","fan_comentario","foto_nombre"
  ];
  const lines = [header.join(",")];

  for (const r of rows) {
    const line = [
      r.timestamp,
      (r.contacto?.nombre ?? "").replaceAll(",", " "),
      (r.contacto?.email ?? ""),
      (r.contacto?.mensaje ?? "").replaceAll(",", " "),
      (r.fan?.nombre ?? "").replaceAll(",", " "),
      (r.fan?.ciudad ?? "").replaceAll(",", " "),
      (r.fan?.comentario ?? "").replaceAll(",", " "),
      (r.fotoNombre ?? "")
    ];
    lines.push(line.join(","));
  }

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "flo_submissions.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast("CSV exportado", "ok");
}

function clearAll() {
  if (!confirm("¿Eliminar todos los envíos guardados en este navegador?")) return;
  localStorage.removeItem(STORAGE_KEY);
  renderAdmin();
  showToast("Envíos eliminados", "ok");
}

// ===== App =====
document.addEventListener("DOMContentLoaded", () => {
  // Si estamos en admin
  if (document.getElementById("admin-table")) {
    renderAdmin();
    const btnExport = document.getElementById("btn-export");
    const btnClear = document.getElementById("btn-clear");
    btnExport?.addEventListener("click", exportCSV);
    btnClear?.addEventListener("click", clearAll);
    return;
  }

  // Si estamos en formulario
  const form = document.querySelector("form");
  if (!form) return;

  const emailInput = document.getElementById("email-contacto");
  const fileInput = document.getElementById("foto");
  const preview = document.getElementById("preview-foto");

  // Previsualización
  if (fileInput && preview) {
    fileInput.addEventListener("change", () => {
      const file = fileInput.files?.[0];
      if (!file) { preview.src = ""; preview.style.display = "none"; return; }
      const url = URL.createObjectURL(file);
      preview.src = url;
      preview.style.display = "block";
    });
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    // Validaciones
    const required = form.querySelectorAll("[required]");
    for (const el of required) {
      if (!el.value?.trim()) {
        el.focus();
        showToast("Por favor completa los campos obligatorios.", "error");
        return;
      }
    }
    if (emailInput && !EMAIL_RE.test(emailInput.value.trim())) {
      emailInput.focus();
      showToast("El correo no tiene un formato válido.", "error");
      return;
    }
    if (fileInput && fileInput.files?.[0]) {
      const sizeMB = fileInput.files[0].size / (1024 * 1024);
      if (sizeMB > MAX_MB) {
        fileInput.value = "";
        showToast(`La imagen supera ${MAX_MB} MB.`, "error");
        return;
      }
    }

    // Construir entrada a guardar (no guardamos la imagen por peso; sólo el nombre)
    const entry = {
      timestamp: new Date().toISOString(),
      contacto: {
        nombre: document.getElementById("nombre-contacto")?.value?.trim() || "",
        email: emailInput?.value?.trim() || "",
        mensaje: document.getElementById("mensaje-contacto")?.value?.trim() || ""
      },
      fan: {
        nombre: document.getElementById("nombre-fan")?.value?.trim() || "",
        ciudad: document.getElementById("ciudad-fan")?.value?.trim() || "",
        comentario: document.getElementById("comentario-fan")?.value?.trim() || ""
      },
      fotoNombre: fileInput?.files?.[0]?.name || ""
    };

    addSubmission(entry);
    showToast("¡Gracias! Flo recibió tu mensaje 💌", "ok");

    // Reset
    form.reset();
    if (preview) { preview.src = ""; preview.style.display = "none"; }
  });
});

