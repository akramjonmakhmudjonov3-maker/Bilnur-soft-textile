BILNUR SOFT TEXTILE — PRODUCT CATALOG

START ON MAC / WINDOWS

1. Install Python 3 if it is not already installed.
2. Open Terminal (Mac) or Command Prompt (Windows).
3. Go into this project folder:
   cd path/to/bilnur_catalog

4. Install the dependency:
   python3 -m pip install -r requirements.txt
   (On Windows, use: py -m pip install -r requirements.txt)

5. Start the website:
   Mac:     python3 server.py
   Windows: py server.py

6. Open this address in your browser:
   http://127.0.0.1:5000

HOW TO USE
- Open "Catalog Management" near the bottom of the page.
- Choose a bathrobe photo, enter its name and price, then click Save product.
- Use Edit or Delete beside a product to manage it.
- Product records are stored in catalog.db and images are stored in uploads/.

IMPORTANT
- Keep catalog.db and the uploads folder. They contain your catalog data.
- This starter version is intended for local use on your own computer.
- The management panel has no password. Do not publish it publicly as-is.
- To publish online safely, add admin login/authentication and deploy the Python server
  with persistent storage. Do not use a static-only host such as GitHub Pages for this
  Python backend.
