# Uji otomatis v1.12

Memerlukan Python 3 + `pip install playwright` dan Google Chrome (`/usr/bin/google-chrome`; ubah `executable_path` di `h.py` bila berbeda).
Jalankan dari folder ini setelah `npm install` di root proyek:

- `python3 flow.py`  — alur Stasiun 1 → 4 sampai selesai.
- `python3 e2e.py`   — keluar di tengah animasi, muat ulang, dan pemajangan di Tongkonan.
- `python3 e2e2.py`  — migrasi simpanan v1.11, Stasiun 1 lewat interaksi dunia, tombol E/R/Q/Esc.
- `python3 vis.py`   — screenshot setiap stasiun (render WebGL, lambat).
