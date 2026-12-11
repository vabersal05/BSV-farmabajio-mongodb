// Parte III.3 - Vigila cada 0.5 s quién es el primario, para medir cuánto tarda el failover.
// Ejecutar en un servidor que NO vayas a apagar (por ejemplo, un secundario):
//   docker exec -it mongo2 mongosh --quiet /scripts/vigilar_primario.js
// Déjalo corriendo, y en OTRA terminal apaga el primario. Para salir: Ctrl+C.

function hora(d) { return d.toISOString().substring(11, 23); }   // HH:MM:SS.mmm (UTC)

let anterior = null;
let sinPrimarioDesde = null;
print("Vigilando el replica set desde " + db.hello().me + " (horas en UTC)...\n");

while (true) {
  let actual;
  try {
    actual = db.adminCommand({ hello: 1 }).primary || "SIN PRIMARIO";
  } catch (e) {
    actual = "ERROR: " + e.message;
  }
  const ahora = new Date();
  if (actual !== anterior) {
    print(hora(ahora) + "  primario = " + actual);
    if (actual === "SIN PRIMARIO") sinPrimarioDesde = ahora;
    if (sinPrimarioDesde && actual !== "SIN PRIMARIO" && !actual.startsWith("ERROR")) {
      print("             -> nuevo primario tras " + ((ahora - sinPrimarioDesde) / 1000).toFixed(1) +
            " s sin primario (visto desde este nodo)");
      sinPrimarioDesde = null;
    }
    anterior = actual;
  }
  sleep(500);
}
