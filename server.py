from pathlib import Path
import sqlite3
import os
from uuid import uuid4
from flask import Flask, jsonify, request, send_from_directory
from werkzeug.utils import secure_filename

ROOT = Path(__file__).resolve().parent
UPLOAD_DIR = ROOT / "uploads"
DB_PATH = ROOT / "catalog.db"
UPLOAD_DIR.mkdir(exist_ok=True)

app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 8 * 1024 * 1024
ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}

def db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                code TEXT DEFAULT '',
                price REAL,
                sizes TEXT DEFAULT '',
                colors TEXT DEFAULT '',
                description TEXT DEFAULT '',
                image TEXT DEFAULT '',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

def product_dict(row):
    return dict(row)

def save_upload(file):
    if not file or not file.filename:
        return None
    original = secure_filename(file.filename)
    ext = original.rsplit(".", 1)[-1].lower() if "." in original else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise ValueError("Please upload a JPG, PNG or WEBP image.")
    filename = f"{uuid4().hex}.{ext}"
    file.save(UPLOAD_DIR / filename)
    return f"/uploads/{filename}"

@app.get("/")
def home():
    return send_from_directory(ROOT, "index.html")

@app.get("/style.css")
def css():
    return send_from_directory(ROOT, "style.css")

@app.get("/script.js")
def js():
    return send_from_directory(ROOT, "script.js")

@app.get("/uploads/<path:filename>")
def uploaded_file(filename):
    return send_from_directory(UPLOAD_DIR, filename)

@app.get("/api/products")
def list_products():
    with db() as conn:
        rows = conn.execute("SELECT * FROM products ORDER BY id DESC").fetchall()
    return jsonify([product_dict(row) for row in rows])

@app.post("/api/products")
def create_product():
    data = request.form
    name = data.get("name", "").strip()
    if not name:
        return jsonify(error="Product name is required."), 400
    try:
        image = save_upload(request.files.get("image")) or ""
        price_text = data.get("price", "").strip()
        price = float(price_text) if price_text else None
        if price is not None and price < 0:
            raise ValueError("Price cannot be negative.")
    except ValueError as exc:
        return jsonify(error=str(exc)), 400
    with db() as conn:
        cur = conn.execute(
            "INSERT INTO products (name, code, price, sizes, colors, description, image) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (name, data.get("code", "").strip(), price, data.get("sizes", "").strip(),
             data.get("colors", "").strip(), data.get("description", "").strip(), image)
        )
        row = conn.execute("SELECT * FROM products WHERE id=?", (cur.lastrowid,)).fetchone()
    return jsonify(product_dict(row)), 201

@app.put("/api/products/<int:product_id>")
def update_product(product_id):
    data = request.form
    with db() as conn:
        old = conn.execute("SELECT * FROM products WHERE id=?", (product_id,)).fetchone()
        if old is None:
            return jsonify(error="Product not found."), 404
        name = data.get("name", old["name"]).strip()
        if not name:
            return jsonify(error="Product name is required."), 400
        try:
            price_text = data.get("price", "").strip()
            price = float(price_text) if price_text else None
            if price is not None and price < 0:
                raise ValueError("Price cannot be negative.")
            new_image = save_upload(request.files.get("image"))
        except ValueError as exc:
            return jsonify(error=str(exc)), 400
        image = new_image or old["image"]
        conn.execute(
            """UPDATE products SET name=?, code=?, price=?, sizes=?, colors=?, description=?, image=?
               WHERE id=?""",
            (name, data.get("code", old["code"]).strip(), price,
             data.get("sizes", old["sizes"]).strip(), data.get("colors", old["colors"]).strip(),
             data.get("description", old["description"]).strip(), image, product_id)
        )
        row = conn.execute("SELECT * FROM products WHERE id=?", (product_id,)).fetchone()
    return jsonify(product_dict(row))

@app.delete("/api/products/<int:product_id>")
def delete_product(product_id):
    with db() as conn:
        row = conn.execute("SELECT * FROM products WHERE id=?", (product_id,)).fetchone()
        if row is None:
            return jsonify(error="Product not found."), 404
        conn.execute("DELETE FROM products WHERE id=?", (product_id,))
    if row["image"].startswith("/uploads/"):
        path = UPLOAD_DIR / Path(row["image"]).name
        if path.exists():
            path.unlink()
    return jsonify(success=True)

@app.errorhandler(413)
def too_large(_error):
    return jsonify(error="Image is too large. Maximum size is 8 MB."), 413

if __name__ == "__main__":
    init_db()
    print("BILNUR catalog is running at http://127.0.0.1:5000")
    app.run(host="127.0.0.1", port=5000, debug=True)
