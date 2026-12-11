"""
Parte II.3 - Genera recetas de prueba para FarmaBajío y las carga en MongoDB.

Uso (en una terminal de Windows, dentro de la carpeta parte2-recetas):
    pip install pymongo
    python generar_recetas.py                 # 10,000 recetas en localhost:27020
    python generar_recetas.py --n 20000       # otra cantidad

Además de las recetas, llena las colecciones de referencia: pacientes, medicos,
sucursales y medicamentos (el catálogo). Así queda reflejado el diseño:
la receta guarda solo un resumen y el resto vive en su propia colección.
"""
import argparse
import random
import time
from datetime import datetime, timedelta

from pymongo import MongoClient

random.seed(2026)  # misma semilla = mismos datos cada vez que lo corras

NOMBRES = ["Ana", "Luis", "María", "José", "Fernanda", "Carlos", "Sofía", "Miguel", "Valeria",
           "Jorge", "Daniela", "Ricardo", "Paola", "Andrés", "Lucía", "Diego", "Camila", "Héctor",
           "Regina", "Raúl", "Ximena", "Óscar", "Mariana", "Iván", "Renata", "Emilio"]
APELLIDOS = ["López", "Hernández", "García", "Martínez", "Rodríguez", "Pérez", "Sánchez",
             "Ramírez", "Torres", "Flores", "Rivera", "Gómez", "Díaz", "Reyes", "Cruz",
             "Morales", "Ortiz", "Gutiérrez", "Chávez", "Ruiz", "Medina", "Castillo", "Delgado"]
SUCURSALES = [
    {"_id": "AGS", "nombre": "FarmaBajío Aguascalientes", "ciudad": "Aguascalientes"},
    {"_id": "ZAC", "nombre": "FarmaBajío Zacatecas", "ciudad": "Zacatecas"},
    {"_id": "JAL", "nombre": "FarmaBajío Jalisco", "ciudad": "Guadalajara"},
]
MEDICAMENTOS = [
    ("Paracetamol", "500 mg, 20 tabletas", "1 tableta cada 8 h por 3 días"),
    ("Ibuprofeno", "400 mg, 10 tabletas", "1 tableta cada 8 h por 5 días"),
    ("Amoxicilina", "500 mg, 12 cápsulas", "1 cápsula cada 8 h por 7 días"),
    ("Azitromicina", "500 mg, 3 tabletas", "1 tableta cada 24 h por 3 días"),
    ("Loratadina", "10 mg, 10 tabletas", "1 tableta cada 24 h por 10 días"),
    ("Omeprazol", "20 mg, 14 cápsulas", "1 cápsula en ayunas por 14 días"),
    ("Metformina", "850 mg, 30 tabletas", "1 tableta con cada comida"),
    ("Losartán", "50 mg, 30 tabletas", "1 tableta cada 24 h"),
    ("Atorvastatina", "20 mg, 30 tabletas", "1 tableta por la noche"),
    ("Salbutamol", "100 mcg, inhalador", "2 disparos cada 6 h si hay falta de aire"),
    ("Naproxeno", "250 mg, 30 tabletas", "1 tableta cada 12 h por 5 días"),
    ("Ciprofloxacino", "500 mg, 14 tabletas", "1 tableta cada 12 h por 7 días"),
    ("Clonazepam", "2 mg, 30 tabletas", "1/2 tableta por la noche"),
    ("Warfarina", "5 mg, 25 tabletas", "Según indicación del médico tratante"),
    ("Ketorolaco", "10 mg, 10 tabletas", "1 tableta cada 8 h por 3 días máximo"),
    ("Cetirizina", "10 mg, 10 tabletas", "1 tableta cada 24 h"),
    ("Enalapril", "10 mg, 30 tabletas", "1 tableta cada 12 h"),
    ("Levotiroxina", "100 mcg, 50 tabletas", "1 tableta en ayunas"),
    ("Diclofenaco", "100 mg, 20 cápsulas", "1 cápsula cada 24 h por 5 días"),
    ("Ambroxol", "30 mg/5 ml, jarabe 120 ml", "5 ml cada 8 h por 5 días"),
]


def nombre_completo():
    return f"{random.choice(NOMBRES)} {random.choice(APELLIDOS)} {random.choice(APELLIDOS)}"


def main():
    ap = argparse.ArgumentParser(description="Carga recetas de prueba en MongoDB")
    ap.add_argument("--uri", default="mongodb://localhost:27020", help="Cadena de conexión")
    ap.add_argument("--n", type=int, default=10_000, help="Número de recetas a generar")
    ap.add_argument("--pacientes", type=int, default=1_000, help="Número de pacientes distintos")
    args = ap.parse_args()

    cliente = MongoClient(args.uri)
    db = cliente["farmabajio"]

    # --- Colecciones de referencia -------------------------------------------------
    pacientes = [{
        "_id": f"PAC-{i:05d}",
        "nombre": nombre_completo(),
        "fecha_nacimiento": datetime(1950, 1, 1) + timedelta(days=random.randint(0, 25_000)),
        "telefono": f"449{random.randint(1_000_000, 9_999_999)}",
        "alergias": random.sample(["penicilina", "sulfas", "AINEs", "ninguna"], k=1),
    } for i in range(1, args.pacientes + 1)]

    medicos = [{
        "_id": f"MED-{i:03d}",
        "nombre": "Dr(a). " + nombre_completo(),
        "cedula": str(random.randint(10_000_000, 99_999_999)),
        "especialidad": random.choice(["Medicina general", "Pediatría", "Medicina interna",
                                       "Cardiología", "Neumología"]),
    } for i in range(1, 51)]

    catalogo = [{
        "_id": f"MDT-{i:03d}", "nombre": n, "presentacion": p, "dosis_sugerida": d,
        "precio": round(random.uniform(35, 650), 2),
    } for i, (n, p, d) in enumerate(MEDICAMENTOS, start=1)]

    for nombre, docs in (("pacientes", pacientes), ("medicos", medicos),
                         ("sucursales", SUCURSALES), ("medicamentos", catalogo)):
        db[nombre].delete_many({})
        db[nombre].insert_many(docs)
        print(f"  {nombre:<13} {len(docs):>6} documentos")

    # --- Recetas -------------------------------------------------------------------
    # Se borran las recetas anteriores y los índices secundarios, para que la prueba
    # de "antes del índice" sea honesta (la validación de la colección se conserva).
    db.recetas.delete_many({})
    db.recetas.drop_indexes()

    inicio_periodo = datetime(2026, 1, 1)
    recetas, total, t0 = [], 0, time.time()
    for i in range(1, args.n + 1):
        pac = random.choice(pacientes)
        med = random.choice(medicos)
        suc = random.choice(SUCURSALES)
        receta = {
            "folio": f"REC-{suc['_id']}-{i:06d}",
            "paciente": {"paciente_id": pac["_id"], "nombre": pac["nombre"],
                         "fecha_nacimiento": pac["fecha_nacimiento"]},
            "medico": {"medico_id": med["_id"], "nombre": med["nombre"], "cedula": med["cedula"]},
            "fecha": inicio_periodo + timedelta(minutes=random.randint(0, 340 * 24 * 60)),
            "sucursal": {"clave": suc["_id"], "nombre": suc["nombre"]},
            "medicamentos": [{
                "medicamento_id": m["_id"], "nombre": m["nombre"],
                "presentacion": m["presentacion"], "dosis": m["dosis_sugerida"],
                "cantidad": random.randint(1, 3),
            } for m in random.sample(catalogo, k=random.randint(1, 4))],
        }
        recetas.append(receta)
        if len(recetas) == 1_000:
            db.recetas.insert_many(recetas)
            total += len(recetas)
            recetas = []
            print(f"  recetas insertadas: {total:,}", end="\r")
    if recetas:
        db.recetas.insert_many(recetas)
        total += len(recetas)

    print(f"\n  recetas        {db.recetas.count_documents({}):>6} documentos "
          f"(cargadas en {time.time() - t0:.1f} s)")
    ejemplo = db.recetas.find_one({"paciente.paciente_id": "PAC-00042"}, {"_id": 0})
    print("\nEjemplo de receta guardada:")
    print(ejemplo)


if __name__ == "__main__":
    main()
