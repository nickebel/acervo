import {
  createId,
  loadData,
  saveData,
  formatDate,
  escapeHTML,
  compressImage,
  approximateStorageKB
} from "./storage.js";

let data = loadData();
let activeView = "all";
let activeCollectionId = null;
let editingItemId = null;
let pendingImage = "";
let toastTimer = null;

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const elements = {
  sidebar: $("#sidebar"),
  sidebarScrim: $("#sidebarScrim"),
  modalLayer: $("#modalLayer"),
  modalContent: $("#modalContent"),
  collectionNav: $("#collectionNav"),
  collectionStrip: $("#collectionStrip"),
  collectionStripSection: $("#collectionStripSection"),
  masonryGrid: $("#masonryGrid"),
  emptyState: $("#emptyState"),
  searchInput: $("#searchInput"),
  sortSelect: $("#sortSelect"),
  resultCount: $("#resultCount"),
  pageTitle: $("#pageTitle"),
  pageDescription: $("#pageDescription"),
  pageEyebrow: $("#pageEyebrow"),
  breadcrumbCurrent: $("#breadcrumbCurrent"),
  galleryTitle: $("#galleryTitle"),
  galleryEyebrow: $("#galleryEyebrow"),
  allCount: $("#allCount"),
  favoriteCount: $("#favoriteCount"),
  toastRegion: $("#toastRegion")
};

function commitData() {
  const result = saveData(data);
  if (!result.ok) {
    showToast(result.message, "error");
    return false;
  }
  return true;
}

function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast ${type === "error" ? "error" : ""}`;
  toast.innerHTML = `<svg><use href="#i-${type === "error" ? "close" : "check"}"></use></svg><span>${escapeHTML(message)}</span>`;
  elements.toastRegion.append(toast);
  window.setTimeout(() => toast.remove(), 3300);
}

function collectionById(id) {
  return data.collections.find((collection) => collection.id === id) || null;
}

function imageForCollection(collection) {
  if (collection.cover) return collection.cover;
  const item = data.items.find((entry) => entry.collectionId === collection.id && entry.image);
  return item?.image || "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=700&q=75";
}

function renderSidebar() {
  const favoriteCount = data.items.filter((item) => item.favorite).length;
  elements.allCount.textContent = data.items.length;
  elements.favoriteCount.textContent = favoriteCount;

  elements.collectionNav.innerHTML = data.collections.map((collection) => {
    const count = data.items.filter((item) => item.collectionId === collection.id).length;
    const active = activeView === "collection" && activeCollectionId === collection.id;
    return `
      <button class="collection-link ${active ? "active" : ""}" data-collection-id="${escapeHTML(collection.id)}">
        <span class="collection-dot" style="--dot:${escapeHTML(collection.color || "#a9876a")}"></span>
        <span>${escapeHTML(collection.name)}</span>
        <small>${count}</small>
      </button>`;
  }).join("");

  $$(".nav-link").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === activeView && activeView !== "collection");
  });
}

function renderCollectionStrip() {
  const collections = data.collections.slice(0, 4);
  elements.collectionStrip.innerHTML = collections.map((collection) => {
    const count = data.items.filter((item) => item.collectionId === collection.id).length;
    return `
      <button class="collection-card" data-open-collection="${escapeHTML(collection.id)}">
        <div class="collection-cover" style="--cover:${escapeHTML(collection.color || "#d5c7b5")}">
          <img src="${escapeHTML(imageForCollection(collection))}" alt="" loading="lazy">
        </div>
        <div class="collection-info">
          <div><strong>${escapeHTML(collection.name)}</strong><small>${count} ${count === 1 ? "referência" : "referências"}</small></div>
          <svg><use href="#i-arrow"></use></svg>
        </div>
      </button>`;
  }).join("");

  if (collections.length === 0) {
    elements.collectionStrip.innerHTML = '<p class="field-hint">Crie sua primeira coleção para começar a organizar suas referências.</p>';
  }
}

function getVisibleItems() {
  const query = elements.searchInput.value.trim().toLocaleLowerCase("pt-BR");
  let items = [...data.items];

  if (activeView === "favorites") {
    items = items.filter((item) => item.favorite);
  } else if (activeView === "collection" && activeCollectionId) {
    items = items.filter((item) => item.collectionId === activeCollectionId);
  }

  if (query) {
    items = items.filter((item) => {
      const collectionName = collectionById(item.collectionId)?.name || "";
      const searchable = [item.title, item.description, item.source, collectionName, ...(item.tags || [])].join(" ").toLocaleLowerCase("pt-BR");
      return searchable.includes(query);
    });
  }

  const sort = elements.sortSelect.value;
  if (sort === "oldest") {
    items.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  } else if (sort === "az") {
    items.sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
  } else {
    items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
  return items;
}

function renderPageHeading() {
  let title = "Visão geral";
  let eyebrow = "SEU ARQUIVO PARTICULAR";
  let galleryTitle = "Adicionados recentemente";
  let description = "Imagens, ideias e pequenos detalhes que merecem ficar por perto.";
  let showCollections = true;

  if (activeView === "favorites") {
    title = "Favoritos";
    eyebrow = "SELEÇÃO PESSOAL";
    galleryTitle = "O que merece ficar por perto";
    description = "As referências que você marcou para encontrar com facilidade.";
    showCollections = false;
  } else if (activeView === "collection") {
    const collection = collectionById(activeCollectionId);
    title = collection?.name || "Coleção";
    eyebrow = "SUA COLEÇÃO";
    galleryTitle = "Referências desta coleção";
    description = "Um conjunto de imagens e ideias reunidas pelo seu olhar.";
    showCollections = false;
  }

  const searching = elements.searchInput.value.trim();
  if (searching) galleryTitle = `Resultados para “${searching}”`;

  elements.pageTitle.innerHTML = activeView === "all" && !searching
    ? 'Um lugar para <em>guardar</em><br class="desktop-break"> o que inspira.'
    : escapeHTML(title);
  elements.pageDescription.textContent = description;
  elements.pageEyebrow.textContent = eyebrow;
  elements.breadcrumbCurrent.textContent = title;
  elements.galleryTitle.textContent = galleryTitle;
  elements.galleryEyebrow.textContent = activeView === "all" ? "SEU ACERVO" : eyebrow;
  elements.collectionStripSection.hidden = !showCollections || Boolean(searching);
}

function renderGallery() {
  const items = getVisibleItems();
  const count = items.length;
  elements.resultCount.textContent = `${count} ${count === 1 ? "referência" : "referências"}`;
  elements.emptyState.hidden = count > 0;
  elements.masonryGrid.hidden = count === 0;

  elements.masonryGrid.innerHTML = items.map((item, index) => {
    const collection = collectionById(item.collectionId);
    const tags = (item.tags || []).slice(0, 4);
    return `
      <article class="reference-card" data-item-id="${escapeHTML(item.id)}" style="animation-delay:${Math.min(index * 35, 280)}ms">
        <div class="card-image-wrap" data-action="edit" title="Abrir referência">
          <img class="card-image" src="${escapeHTML(item.image)}" alt="${escapeHTML(item.title)}" loading="lazy">
          <div class="card-actions">
            <button class="card-action ${item.favorite ? "is-favorite" : ""}" data-action="favorite" aria-label="${item.favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}" title="${item.favorite ? "Remover dos favoritos" : "Favoritar"}"><svg><use href="#i-heart"></use></svg></button>
            <button class="card-action" data-action="edit" aria-label="Editar referência" title="Editar"><svg><use href="#i-edit"></use></svg></button>
          </div>
        </div>
        <div class="card-body">
          <div class="card-meta"><span class="card-collection">${escapeHTML(collection?.name || "Sem coleção")}</span><time class="card-date">${escapeHTML(formatDate(item.createdAt))}</time></div>
          <button class="card-title" data-action="edit">${escapeHTML(item.title)}</button>
          ${item.description ? `<p class="card-description">${escapeHTML(item.description)}</p>` : ""}
          ${tags.length ? `<div class="card-tags">${tags.map((tag) => `<span class="card-tag">${escapeHTML(tag)}</span>`).join("")}</div>` : ""}
          <div class="card-footer">${item.source ? `<a class="card-edit" href="${escapeHTML(item.source)}" target="_blank" rel="noopener noreferrer"><svg><use href="#i-arrow"></use></svg> Ver origem</a>` : ""}</div>
        </div>
      </article>`;
  }).join("");
}

function renderAll() {
  renderSidebar();
  renderCollectionStrip();
  renderPageHeading();
  renderGallery();
}

function openModal(content) {
  elements.modalContent.innerHTML = content;
  elements.modalLayer.classList.add("open");
  elements.modalLayer.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  window.setTimeout(() => {
    const firstInput = $("input:not([type=hidden]), textarea, select, button", elements.modalContent);
    firstInput?.focus();
  }, 80);
}

function closeModal() {
  elements.modalLayer.classList.remove("open");
  elements.modalLayer.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  editingItemId = null;
  pendingImage = "";
}

function modalHeader(kicker, title) {
  return `<div class="modal-header"><div><div class="modal-kicker">${escapeHTML(kicker)}</div><h2 id="modalTitle">${escapeHTML(title)}</h2></div><button type="button" class="modal-close" data-close-modal aria-label="Fechar"><svg><use href="#i-close"></use></svg></button></div>`;
}

function openItemModal(itemId = null) {
  const item = itemId ? data.items.find((entry) => entry.id === itemId) : null;
  editingItemId = item?.id || null;
  pendingImage = "";
  const collectionOptions = data.collections.map((collection) =>
    `<option value="${escapeHTML(collection.id)}" ${item?.collectionId === collection.id ? "selected" : ""}>${escapeHTML(collection.name)}</option>`
  ).join("");

  openModal(`
    ${modalHeader(item ? "ATUALIZE SUA REFERÊNCIA" : "GUARDE UMA DESCOBERTA", item ? "Editar referência" : "Nova referência")}
    <form id="itemForm" class="form-grid">
      <div class="form-field">
        <span class="field-label">IMAGEM *</span>
        <label class="image-drop" id="imageDrop" for="imageFile">
          ${item?.image ? `<img class="image-preview" id="imagePreview" src="${escapeHTML(item.image)}" alt="Prévia da imagem">` : '<svg><use href="#i-image"></use></svg>'}
          <strong>${item ? "Clique para trocar a imagem" : "Escolha uma imagem do seu dispositivo"}</strong>
          <small>JPG, PNG, WebP ou GIF estático · será otimizada para economizar espaço</small>
          <input type="file" id="imageFile" accept="image/*">
        </label>
        <div class="field-hint" id="imageStatus">${item ? "A imagem atual será mantida caso você não escolha outra." : "Ou cole abaixo o endereço de uma imagem encontrada na internet."}</div>
      </div>
      <div class="form-field">
        <label for="imageUrl">ENDEREÇO DA IMAGEM (OPCIONAL)</label>
        <input id="imageUrl" type="url" placeholder="https://..." value="">
      </div>
      <div class="form-field">
        <label for="itemTitle">TÍTULO *</label>
        <input id="itemTitle" type="text" maxlength="90" required placeholder="Dê um nome para esta referência" value="${escapeHTML(item?.title || "")}">
      </div>
      <div class="form-field">
        <label for="itemDescription">ANOTAÇÕES</label>
        <textarea id="itemDescription" maxlength="500" placeholder="O que chamou sua atenção? ${" "}">${escapeHTML(item?.description || "")}</textarea>
      </div>
      <div class="form-row">
        <div class="form-field">
          <label for="itemCollection">COLEÇÃO</label>
          <select id="itemCollection"><option value="">Sem coleção</option>${collectionOptions}</select>
        </div>
        <div class="form-field">
          <label for="itemTags">ETIQUETAS</label>
          <input id="itemTags" type="text" maxlength="140" placeholder="arte, cores, tipografia" value="${escapeHTML((item?.tags || []).join(", "))}">
        </div>
      </div>
      <div class="form-field">
        <label for="itemSource">FONTE / LINK ORIGINAL</label>
        <input id="itemSource" type="url" placeholder="https://..." value="${escapeHTML(item?.source || "")}">
      </div>
      <div class="modal-actions">
        ${item ? '<button type="button" class="danger-button" id="deleteItemButton"><svg><use href="#i-trash"></use></svg> Excluir</button>' : '<span class="field-hint">Salvo apenas neste navegador.</span>'}
        <div class="modal-actions-right"><button type="button" class="secondary-button" data-close-modal>Cancelar</button><button type="submit" class="primary-button"><svg><use href="#i-check"></use></svg> Salvar referência</button></div>
      </div>
    </form>
  `);

  $("#imageFile")?.addEventListener("change", handleImageFile);
  $("#imageUrl")?.addEventListener("input", (event) => {
    const url = event.target.value.trim();
    if (url && !pendingImage && isWebUrl(url)) {
      setImagePreview(url, "Imagem carregada pelo endereço informado.");
    }
  });
  $("#itemForm")?.addEventListener("submit", saveItemFromForm);
  $("#deleteItemButton")?.addEventListener("click", () => deleteItem(item.id));
  const drop = $("#imageDrop");
  drop?.addEventListener("dragover", (event) => { event.preventDefault(); drop.classList.add("dragover"); });
  drop?.addEventListener("dragleave", () => drop.classList.remove("dragover"));
  drop?.addEventListener("drop", (event) => {
    event.preventDefault();
    drop.classList.remove("dragover");
    const file = event.dataTransfer?.files?.[0];
    if (file) handleImageFile({ target: { files: [file] } });
  });
}

async function handleImageFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  if (file.size > 15 * 1024 * 1024) {
    showToast("A imagem original deve ter até 15 MB.", "error");
    return;
  }
  $("#imageStatus").textContent = "Preparando imagem...";
  try {
    pendingImage = await compressImage(file);
    setImagePreview(pendingImage, "Imagem otimizada e pronta para salvar.");
  } catch (error) {
    showToast(error.message || "Não foi possível preparar a imagem.", "error");
    $("#imageStatus").textContent = "Tente escolher outra imagem.";
  }
}

function setImagePreview(src, status) {
  const drop = $("#imageDrop");
  if (!drop) return;
  let preview = $("#imagePreview");
  if (!preview) {
    preview = document.createElement("img");
    preview.id = "imagePreview";
    preview.className = "image-preview";
    preview.alt = "Prévia da imagem";
    drop.prepend(preview);
  }
  preview.src = src;
  const message = $("#imageStatus");
  if (message) message.textContent = status;
}

function isWebUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function saveItemFromForm(event) {
  event.preventDefault();
  const title = $("#itemTitle").value.trim();
  const imageUrl = $("#imageUrl").value.trim();
  const source = $("#itemSource").value.trim();
  const previous = editingItemId ? data.items.find((entry) => entry.id === editingItemId) : null;
  const image = pendingImage || (imageUrl ? imageUrl : previous?.image);

  if (!title) {
    showToast("Dê um título para esta referência.", "error");
    $("#itemTitle").focus();
    return;
  }
  if (!image) {
    showToast("Escolha uma imagem ou informe um endereço válido.", "error");
    return;
  }
  if (!image.startsWith("data:image/") && !isWebUrl(image)) {
    showToast("O endereço da imagem precisa começar com http:// ou https://.", "error");
    return;
  }
  if (source && !isWebUrl(source)) {
    showToast("O link original precisa ser um endereço http:// ou https://.", "error");
    return;
  }

  const tags = $("#itemTags").value.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 12);
  const updated = {
    ...(previous || {}),
    id: previous?.id || createId(),
    title,
    description: $("#itemDescription").value.trim(),
    image,
    source,
    collectionId: $("#itemCollection").value || null,
    tags,
    favorite: previous?.favorite || false,
    createdAt: previous?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (previous) {
    data.items = data.items.map((entry) => entry.id === previous.id ? updated : entry);
  } else {
    data.items.unshift(updated);
  }

  if (!commitData()) return;
  closeModal();
  renderAll();
  showToast(previous ? "Referência atualizada." : "Referência adicionada ao seu acervo.");
}

function deleteItem(itemId) {
  const item = data.items.find((entry) => entry.id === itemId);
  if (!item) return;
  if (!window.confirm(`Excluir “${item.title}” do seu acervo?`)) return;
  data.items = data.items.filter((entry) => entry.id !== itemId);
  if (!commitData()) return;
  closeModal();
  renderAll();
  showToast("Referência excluída.");
}

function toggleFavorite(itemId) {
  data.items = data.items.map((item) => item.id === itemId ? { ...item, favorite: !item.favorite } : item);
  if (!commitData()) return;
  renderAll();
  const item = data.items.find((entry) => entry.id === itemId);
  showToast(item?.favorite ? "Adicionado aos favoritos." : "Removido dos favoritos.");
}

function openCollectionModal(collectionId = null) {
  const collection = collectionId ? collectionById(collectionId) : null;
  const colors = ["#a9876a", "#8a927e", "#9b8175", "#8d8498", "#b18c69", "#798b91"];
  openModal(`
    ${modalHeader(collection ? "ORGANIZAÇÃO" : "NOVO ESPAÇO", collection ? "Editar coleção" : "Criar coleção")}
    <form id="collectionForm" class="form-grid">
      <p class="collection-modal-note">Reúna referências que tenham algo em comum. Você pode mover imagens entre coleções depois.</p>
      <div class="form-field"><label for="collectionName">NOME DA COLEÇÃO *</label><input id="collectionName" maxlength="45" required placeholder="Ex.: Referências de design" value="${escapeHTML(collection?.name || "")}"></div>
      <div class="form-field"><label for="collectionColor">COR DE IDENTIFICAÇÃO</label><select id="collectionColor">${colors.map((color) => `<option value="${color}" ${collection?.color === color ? "selected" : ""}>${color}</option>`).join("")}</select></div>
      <div class="modal-actions"><span class="field-hint">Você pode criar quantas coleções quiser.</span><div class="modal-actions-right"><button type="button" class="secondary-button" data-close-modal>Cancelar</button><button type="submit" class="primary-button"><svg><use href="#i-check"></use></svg> Salvar</button></div></div>
    </form>`
  );
  $("#collectionForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = $("#collectionName").value.trim();
    if (!name) return;
    const duplicate = data.collections.some((entry) => entry.name.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR") && entry.id !== collection?.id);
    if (duplicate) {
      showToast("Você já tem uma coleção com esse nome.", "error");
      return;
    }
    if (collection) {
      data.collections = data.collections.map((entry) => entry.id === collection.id ? { ...entry, name, color: $("#collectionColor").value } : entry);
    } else {
      data.collections.push({ id: createId("col"), name, color: $("#collectionColor").value, cover: "", createdAt: new Date().toISOString() });
    }
    if (!commitData()) return;
    closeModal();
    renderAll();
    showToast(collection ? "Coleção atualizada." : "Coleção criada.");
  });
}

function openCollectionsManager() {
  const content = data.collections.length ? data.collections.map((collection) => {
    const count = data.items.filter((item) => item.collectionId === collection.id).length;
    return `
      <div class="manager-row">
        <span class="collection-dot" style="--dot:${escapeHTML(collection.color || "#a9876a")}"></span>
        <div class="manager-row-copy"><strong>${escapeHTML(collection.name)}</strong><small>${count} ${count === 1 ? "referência" : "referências"}</small></div>
        <button class="secondary-button" data-manager-edit="${escapeHTML(collection.id)}">Editar</button>
        <button class="secondary-button" data-manager-export="${escapeHTML(collection.id)}">Exportar</button>
        <button class="icon-button manager-delete" data-manager-delete="${escapeHTML(collection.id)}" aria-label="Excluir coleção"><svg><use href="#i-trash"></use></svg></button>
      </div>`;
  }).join("") : '<p class="collection-modal-note">Você ainda não criou nenhuma coleção.</p>';

  openModal(`
    ${modalHeader("ORGANIZE SEU ARQUIVO", "Suas coleções")}
    <div class="manager-list">${content}</div>
    <div class="modal-actions"><span class="field-hint">As imagens não são excluídas ao remover uma coleção.</span><div class="modal-actions-right"><button class="secondary-button" data-close-modal>Fechar</button><button class="primary-button" id="managerAdd"><svg><use href="#i-plus"></use></svg> Nova coleção</button></div></div>
  `);

  $("#managerAdd")?.addEventListener("click", () => openCollectionModal());
  $$("[data-manager-edit]").forEach((button) => button.addEventListener("click", () => openCollectionModal(button.dataset.managerEdit)));
  $("[data-manager-export]").forEach((button) => button.addEventListener("click", () => exportCollection(button.dataset.managerExport)));
  $("[data-manager-delete]").forEach((button) => button.addEventListener("click", () => {
    const id = button.dataset.managerDelete;
    const collection = collectionById(id);
    if (!collection || !window.confirm(`Excluir a coleção “${collection.name}”? As referências serão mantidas sem coleção.`)) return;
    data.collections = data.collections.filter((entry) => entry.id !== id);
    data.items = data.items.map((item) => item.collectionId === id ? { ...item, collectionId: null } : item);
    if (!commitData()) return;
    openCollectionsManager();
    renderAll();
    showToast("Coleção removida. Suas referências foram mantidas.");
  }));
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

function exportBackup() {
  const backup = {
    app: "ACERVO",
    version: 1,
    exportedAt: new Date().toISOString(),
    collections: data.collections,
    items: data.items
  };
  const date = new Date().toISOString().slice(0, 10);
  downloadFile(`acervo-backup-${date}.json`, JSON.stringify(backup, null, 2), "application/json");
  showToast("Backup preparado. Guarde o arquivo em um lugar seguro.");
}

async function importBackup(file) {
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (!parsed || !Array.isArray(parsed.items) || !Array.isArray(parsed.collections)) {
      throw new Error("O arquivo não parece ser um backup válido do ACERVO.");
    }
    if (!window.confirm("Restaurar este backup substituirá os dados atuais deste navegador. Deseja continuar?")) return;
    data = {
      version: 1,
      collections: parsed.collections,
      items: parsed.items
    };
    if (!commitData()) return;
    activeView = "all";
    activeCollectionId = null;
    elements.searchInput.value = "";
    renderAll();
    showToast("Backup restaurado com sucesso.");
  } catch (error) {
    showToast(error.message || "Não foi possível ler o backup.", "error");
  }
}

function exportCollection(collectionId) {
  const collection = collectionById(collectionId);
  if (!collection) return;
  const items = data.items.filter((item) => item.collectionId === collectionId);
  if (!items.length) {
    showToast("Adicione referências a esta coleção antes de exportar.", "error");
    return;
  }

  const cards = items.map((item) => `
    <article class="card">
      <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.title)}">
      <div class="card-copy">
        <div class="meta">${escapeHTML(formatDate(item.createdAt))}</div>
        <h2>${escapeHTML(item.title)}</h2>
        ${item.description ? `<p>${escapeHTML(item.description)}</p>` : ""}
        ${item.source ? `<a href="${escapeHTML(item.source)}" target="_blank" rel="noopener noreferrer">Ver origem ↗</a>` : ""}
        ${item.tags?.length ? `<div class="tags">${item.tags.map((tag) => `<span>${escapeHTML(tag)}</span>`).join("")}</div>` : ""}
      </div>
    </article>`).join("");

  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHTML(collection.name)} — acervo.</title><style>
    *{box-sizing:border-box}body{margin:0;padding:42px 5vw 60px;background:#f4f0e8;color:#29241e;font:14px Arial,sans-serif}
    header{max-width:1250px;margin:0 auto 35px;border-bottom:1px solid #ded6ca;padding-bottom:24px}
    .brand{font:36px Georgia,serif;letter-spacing:-2px}.brand span{color:#9b7054}
    .eyebrow{margin-top:28px;color:#9a8977;font-size:10px;letter-spacing:2px;font-weight:bold}
    h1{margin:8px 0;font:42px Georgia,serif;font-weight:normal}header p{color:#81776b;font-size:12px}
    .grid{max-width:1250px;margin:auto;columns:4 220px;column-gap:16px}
    .card{display:inline-block;width:100%;margin:0 0 16px;break-inside:avoid;overflow:hidden;border:1px solid #e3dbcf;border-radius:7px;background:#fbf9f5}
    .card img{display:block;width:100%;height:auto}.card-copy{padding:13px}.meta{color:#a08d79;font-size:9px}
    h2{margin:7px 0;font:20px Georgia,serif;font-weight:normal}p{color:#81776b;font-size:11px;line-height:1.6}
    a{color:#8d684c;font-size:10px}.tags{display:flex;gap:5px;flex-wrap:wrap;margin-top:9px}.tags span{background:#eee8de;padding:4px 6px;border-radius:3px;color:#86796a;font-size:9px}
    footer{max-width:1250px;margin:35px auto 0;padding-top:16px;border-top:1px solid #ded6ca;color:#a49a8e;font-size:9px;letter-spacing:1px}
    @media(max-width:650px){body{padding:25px 15px}.grid{columns:2 135px;column-gap:9px}h1{font-size:34px}}
  </style></head><body><header><div class="brand">acervo<span>.</span></div><div class="eyebrow">COLEÇÃO COMPARTILHADA</div><h1>${escapeHTML(collection.name)}</h1><p>Uma seleção de referências reunidas em um só lugar.</p></header><main class="grid">${cards}</main><footer>EXPORTADO DO ACERVO · ${new Date().getFullYear()}</footer></body></html>`;

  const safeName = collection.name.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  downloadFile(`acervo-${safeName || "colecao"}.html`, html, "text/html;charset=utf-8");
  showToast("Coleção exportada como página HTML.");
}

function switchView(view, collectionId = null) {
  activeView = view;
  activeCollectionId = collectionId;
  closeSidebar();
  renderAll();
}

function openSidebar() {
  elements.sidebar.classList.add("open");
  elements.sidebarScrim.classList.add("visible");
}
function closeSidebar() {
  elements.sidebar.classList.remove("open");
  elements.sidebarScrim.classList.remove("visible");
}

document.addEventListener("click", (event) => {
  const closeTarget = event.target.closest("[data-close-modal]");
  if (closeTarget) {
    closeModal();
    return;
  }

  const collectionButton = event.target.closest("[data-collection-id]");
  if (collectionButton) {
    switchView("collection", collectionButton.dataset.collectionId);
    return;
  }

  const openCollectionButton = event.target.closest("[data-open-collection]");
  if (openCollectionButton) {
    switchView("collection", openCollectionButton.dataset.openCollection);
    return;
  }

  const navButton = event.target.closest("[data-view]");
  if (navButton) {
    switchView(navButton.dataset.view);
    return;
  }

  const actionButton = event.target.closest("[data-action]");
  if (actionButton) {
    const card = actionButton.closest("[data-item-id]");
    const itemId = card?.dataset.itemId;
    if (!itemId) return;
    if (actionButton.dataset.action === "favorite") {
      event.stopPropagation();
      toggleFavorite(itemId);
    } else if (actionButton.dataset.action === "edit") {
      openItemModal(itemId);
    }
  }
});

$("#addItemButton").addEventListener("click", () => openItemModal());
$("#emptyAddButton").addEventListener("click", () => openItemModal());
$("#addCollection").addEventListener("click", () => openCollectionModal());
$("#createCollectionLink").addEventListener("click", () => openCollectionModal());
$("#seeAllCollections").addEventListener("click", openCollectionsManager);
$("#backupButton").addEventListener("click", exportBackup);
$("#importBackup").addEventListener("change", (event) => {
  importBackup(event.target.files?.[0]);
  event.target.value = "";
});
$("#searchInput").addEventListener("input", () => {
  renderPageHeading();
  renderGallery();
});
$("#sortSelect").addEventListener("change", renderGallery);
$("#openSidebar").addEventListener("click", openSidebar);
$("#closeSidebar").addEventListener("click", closeSidebar);
$("#sidebarScrim").addEventListener("click", closeSidebar);
elements.modalLayer.addEventListener("click", (event) => {
  if (event.target.classList.contains("modal-backdrop")) closeModal();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeModal();
    closeSidebar();
  }
  if (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
    event.preventDefault();
    elements.searchInput.focus();
  }
});

if (data.loadError) {
  showToast("Não foi possível ler os dados locais. Tente restaurar um backup.", "error");
}
renderAll();
