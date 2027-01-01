export const STORAGE_KEY = "acervo.data.v1";

export function createId(prefix = "item") {
  const random = globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2);
  return `${prefix}_${random.replaceAll("-", "").slice(0, 16)}`;
}

function makeStarterData() {
  const now = new Date().toISOString();
  const collections = [
    { id: "col_inspiracoes", name: "Inspirações", color: "#a9876a", cover: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=82", createdAt: now },
    { id: "col_desenhos", name: "Desenhos", color: "#8a927e", cover: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=800&q=82", createdAt: now },
    { id: "col_fotografia", name: "Fotografia", color: "#9b8175", cover: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=800&q=82", createdAt: now },
    { id: "col_design", name: "Design", color: "#9c8871", cover: "https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=800&q=82", createdAt: now }
  ];

  const items = [
    {
      id: "demo_01", title: "Luz de fim de tarde", description: "Uma paleta de tons quentes e sombras suaves para estudar luz e composição.",
      image: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1000&q=85",
      source: "https://unsplash.com", collectionId: "col_fotografia", tags: ["luz", "paisagem", "cores"], favorite: true, createdAt: now, demo: true
    },
    {
      id: "demo_02", title: "Estudo de formas", description: "Referência de composição, formas orgânicas e materiais naturais.",
      image: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=1000&q=85",
      source: "https://unsplash.com", collectionId: "col_desenhos", tags: ["estudo", "arte"], favorite: false, createdAt: now, demo: true
    },
    {
      id: "demo_03", title: "Espaços que acolhem", description: "Interiores com madeira, luz natural e uma sensação de calma.",
      image: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=85",
      source: "https://unsplash.com", collectionId: "col_inspiracoes", tags: ["interiores", "arquitetura"], favorite: true, createdAt: now, demo: true
    },
    {
      id: "demo_04", title: "Composição editorial", description: "Uma referência de direção de arte para layouts e publicações.",
      image: "https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=1000&q=85",
      source: "https://unsplash.com", collectionId: "col_design", tags: ["design", "editorial"], favorite: false, createdAt: now, demo: true
    },
    {
      id: "demo_05", title: "Pequenos detalhes", description: "Texturas, objetos e cores que ajudam a construir uma atmosfera.",
      image: "https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=1000&q=85",
      source: "https://unsplash.com", collectionId: "col_inspiracoes", tags: ["textura", "objetos"], favorite: false, createdAt: now, demo: true
    },
    {
      id: "demo_06", title: "Caderno de ideias", description: "Papel, anotações e referências para projetos futuros.",
      image: "https://images.unsplash.com/photo-1455390582262-044c73b277a6?auto=format&fit=crop&w=1000&q=85",
      source: "https://unsplash.com", collectionId: "col_desenhos", tags: ["papel", "processo"], favorite: false, createdAt: now, demo: true
    }
  ];

  return { version: 1, collections, items };
}

export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const starter = makeStarterData();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(starter));
      return starter;
    }

    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.items) || !Array.isArray(parsed.collections)) {
      throw new Error("O arquivo local está em um formato inesperado.");
    }
    return { version: 1, collections: parsed.collections, items: parsed.items };
  } catch (error) {
    console.error("Não foi possível carregar o ACERVO:", error);
    return { version: 1, collections: [], items: [], loadError: true };
  }
}

export function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: 1,
      collections: data.collections,
      items: data.items
    }));
    return { ok: true };
  } catch (error) {
    console.error("Não foi possível salvar o ACERVO:", error);
    const quotaError = error?.name === "QuotaExceededError" || error?.name === "NS_ERROR_DOM_QUOTA_REACHED";
    return {
      ok: false,
      message: quotaError
        ? "O armazenamento do navegador está cheio. Faça um backup e remova algumas imagens maiores."
        : "Não foi possível salvar neste navegador. Verifique as permissões de armazenamento."
    };
  }
}

export function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric" }).format(date).replace(".", "");
}

export function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

export function compressImage(file, maxDimension = 1500, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Escolha um arquivo de imagem."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("Este formato de imagem não pôde ser aberto."));
      image.onload = () => {
        const ratio = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
        const width = Math.max(1, Math.round(image.naturalWidth * ratio));
        const height = Math.max(1, Math.round(image.naturalHeight * ratio));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d", { alpha: false });
        if (!context) {
          reject(new Error("Não foi possível preparar a imagem."));
          return;
        }
        context.fillStyle = "#f4f0e8";
        context.fillRect(0, 0, width, height);
        context.drawImage(image, 0, 0, width, height);
        const output = canvas.toDataURL("image/webp", quality);
        resolve(output);
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function approximateStorageKB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || "";
    return Math.round(new Blob([raw]).size / 1024);
  } catch {
    return 0;
  }
}
