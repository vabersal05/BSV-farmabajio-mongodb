"""
Parte IV.2 - Carga ventas de prueba en el clúster fragmentado (a través del mongos).

Uso (en Windows, dentro de la carpeta parte4-sharding):
    python generar_ventas.py              # 50,000 ventas en localhost:27030
    python generar_ventas.py --n 80000

Cada venta: folio, sucursal, fecha, cliente y total (además de los artículos vendidos).
El folio es un entero consecutivo (1, 2, 3, ...), como lo generaría la caja.
"""
import argparse
import random
import time
from datetime import datetime, timedelta

from pymongo import MongoClient

random.seed(7)

SUCURSALES = ["AGS", "ZAC", "JAL"]
PESOS_SUCURSAL = [0.45, 0.25, 0.30]       # Aguascalientes vende más (matriz)
PRODUCTOS = [("Paracetamol 500 mg", 45.0), ("Ibuprofeno 400 mg", 62.5), ("Amoxicilina 500 mg", 138.0),
             ("Loratadina 10 mg", 89.9), ("Omeprazol 20 mg", 120.0), ("Metformina 850 mg", 75.0),
             ("Losartán 50 mg", 156.0), ("Vitamina C 1 g", 99.0), ("Suero oral", 28.5),
             ("Gel antibacterial", 39.9), ("Cubrebocas (10 pzas)", 49.0), ("Termómetro digital", 185.0)]


def main():
    ap = argparse.ArgumentParser(description="Carga ventas de prueba en el clúster")
    ap.add_argument("--uri", default="mongodb://localhost:27030", help="Cadena de conexión al mongos")
    ap.add_argument("--n", type=int, default=50_000, help="Número de ventas")
    args = ap.parse_args()

    db = MongoClient(args.uri)["farmabajio"]
    if db.ventas.estimated_document_count() > 0:
        print("La colección ventas ya tiene datos; se vacía para empezar de cero.")
        db.ventas.delete_many({})

    inicio = datetime(2026, 1, 1, 8, 0)
    lote, total, t0 = [], 0, time.time()
    for folio in range(1, args.n + 1):
        articulos = []
        for nombre, precio in random.sample(PRODUCTOS, k=random.randint(1, 4)):
            cant = random.randint(1, 3)
            articulos.append({"producto": nombre, "cantidad": cant, "precio": precio,
                              "importe": round(cant * precio, 2)})
        # Las fechas avanzan junto con el folio (como en la vida real)
        fecha = inicio + timedelta(minutes=folio * 9 + random.randint(0, 8))
        venta = {
            "folio": folio,
            "sucursal": random.choices(SUCURSALES, weights=PESOS_SUCURSAL)[0],
            "fecha": fecha,
            "cliente": "PUBLICO-GENERAL" if random.random() < 0.35 else f"CLI-{random.randint(1, 8000):05d}",
            "articulos": articulos,
            "total": round(sum(a["importe"] for a in articulos), 2),
        }
        lote.append(venta)
        if len(lote) == 5_000:
            db.ventas.insert_many(lote, ordered=False)
            total += len(lote)
            lote = []
            print(f"  ventas insertadas: {total:,}", end="\r")
    if lote:
        db.ventas.insert_many(lote, ordered=False)
        total += len(lote)

    print(f"\nListo: {db.ventas.count_documents({}):,} ventas en el clúster "
          f"(cargadas en {time.time() - t0:.1f} s)")
    print("Ejemplo:", db.ventas.find_one({"folio": 12345}, {"_id": 0}))


if __name__ == "__main__":
    main()
