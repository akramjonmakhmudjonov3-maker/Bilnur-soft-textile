const API = "/api/products";
const grid = document.getElementById("productGrid");
const emptyMessage = document.getElementById("emptyMessage");
const form = document.getElementById("productForm");
const imageInput = document.getElementById("image");
const preview = document.getElementById("imagePreview");
const statusEl = document.getElementById("formStatus");
let selectedImage = null;
let productsCache = [];

document.getElementById("year").textContent = new Date().getFullYear();

function escapeHtml(value="") {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function money(value) {
  const n = Number(value);
  return Number.isFinite(n) ? `$${n.toFixed(2)}` : "Price on request";
}
async function request(url, options={}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}
async function loadProducts() {
  try {
    productsCache = await request(API);
    renderProducts(productsCache);
    renderAdmin(productsCache);
  } catch (err) {
    grid.innerHTML = `<div class="loading">Could not load products. Make sure the Python server is running.</div>`;
    statusEl.textContent = err.message;
  }
}
function renderProducts(products) {
  grid.innerHTML = "";
  emptyMessage.hidden = products.length !== 0;
  if (!products.length) return;
  products.forEach(p => {
    const card = document.createElement("article");
    card.className = "product-card";
    const image = p.image ? p.image : "https://placehold.co/700x850/f0ece5/9a8c78?text=Bathrobe";
    card.innerHTML = `
      <div class="product-photo"><img src="${escapeHtml(image)}" alt="${escapeHtml(p.name)}" loading="lazy"></div>
      <div class="product-info">
        <div class="product-meta"><span>${escapeHtml(p.code || "BILNUR COLLECTION")}</span><span>PREMIUM</span></div>
        <h3>${escapeHtml(p.name)}</h3>
        <p class="product-description">${escapeHtml(p.description || "Premium terry bathrobe.")}</p>
        <div class="product-specs">
          ${p.sizes ? `<span>Sizes: ${escapeHtml(p.sizes)}</span>` : ""}
          ${p.colors ? `<span>Colors: ${escapeHtml(p.colors)}</span>` : ""}
        </div>
        <div class="product-price">${p.price !== null && p.price !== "" ? money(p.price) : "Price on request"}</div>
      </div>`;
    grid.appendChild(card);
  });
}
function renderAdmin(products) {
  const container = document.getElementById("adminProducts");
  if (!products.length) {
    container.innerHTML = `<p class="product-description">No products added yet.</p>`;
    return;
  }
  container.innerHTML = products.map(p => `
    <div class="admin-row">
      <img src="${escapeHtml(p.image || "https://placehold.co/100x100")}" alt="">
      <div class="admin-row-info"><strong>${escapeHtml(p.name)}</strong><small>${escapeHtml(p.code || "No code")} · ${p.price !== null && p.price !== "" ? money(p.price) : "Price on request"}</small></div>
      <button type="button" data-edit="${p.id}">Edit</button>
      <button type="button" data-delete="${p.id}">Delete</button>
    </div>`).join("");
}
imageInput.addEventListener("change", () => {
  const file = imageInput.files[0];
  selectedImage = file || null;
  if (file) {
    preview.src = URL.createObjectURL(file);
    preview.hidden = false;
  } else {
    preview.hidden = true;
    preview.removeAttribute("src");
  }
});
form.addEventListener("submit", async e => {
  e.preventDefault();
  statusEl.textContent = "Saving…";
  const id = document.getElementById("productId").value;
  const body = new FormData();
  body.append("name", document.getElementById("name").value.trim());
  body.append("code", document.getElementById("code").value.trim());
  body.append("price", document.getElementById("price").value);
  body.append("sizes", document.getElementById("sizes").value.trim());
  body.append("colors", document.getElementById("colors").value.trim());
  body.append("description", document.getElementById("description").value.trim());
  if (selectedImage) body.append("image", selectedImage);
  try {
    await request(id ? `${API}/${id}` : API, {method: id ? "PUT" : "POST", body});
    resetForm();
    statusEl.textContent = "Product saved successfully.";
    await loadProducts();
  } catch (err) {
    statusEl.textContent = err.message;
  }
});
document.getElementById("adminProducts").addEventListener("click", async e => {
  const editId = e.target.dataset.edit;
  const deleteId = e.target.dataset.delete;
  if (editId) {
    const p = productsCache.find(x => String(x.id) === String(editId));
    if (!p) return;
    document.getElementById("productId").value = p.id;
    document.getElementById("name").value = p.name || "";
    document.getElementById("code").value = p.code || "";
    document.getElementById("price").value = p.price ?? "";
    document.getElementById("sizes").value = p.sizes || "";
    document.getElementById("colors").value = p.colors || "";
    document.getElementById("description").value = p.description || "";
    selectedImage = null;
    imageInput.value = "";
    preview.src = p.image || "";
    preview.hidden = !p.image;
    document.getElementById("formHeading").textContent = "Edit product";
    document.getElementById("saveButton").innerHTML = 'Update product <span>→</span>';
    document.getElementById("cancelEdit").hidden = false;
    document.querySelector(".admin-panel").open = true;
    form.scrollIntoView({behavior:"smooth", block:"start"});
  }
  if (deleteId && confirm("Delete this product?")) {
    try {
      await request(`${API}/${deleteId}`, {method:"DELETE"});
      statusEl.textContent = "Product deleted.";
      await loadProducts();
    } catch (err) { statusEl.textContent = err.message; }
  }
});
function resetForm() {
  form.reset();
  document.getElementById("productId").value = "";
  selectedImage = null;
  preview.hidden = true;
  preview.removeAttribute("src");
  document.getElementById("formHeading").textContent = "Add a product";
  document.getElementById("saveButton").innerHTML = 'Save product <span>→</span>';
  document.getElementById("cancelEdit").hidden = true;
}
document.getElementById("cancelEdit").addEventListener("click", resetForm);
loadProducts();
