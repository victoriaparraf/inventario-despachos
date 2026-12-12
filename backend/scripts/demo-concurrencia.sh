#!/usr/bin/env bash
# Prueba manual de concurrencia (ADR-0003, sección 9 del enunciado), sin Jest.
#
# Crea dos borradores de 7 unidades de LEC-001 (el seed le da físico 10), los
# confirma AL MISMO TIEMPO con dos curl en paralelo y muestra el resultado.
# Esperado: uno responde 200, el otro 409, y el producto queda con reservado 7.
# Al final cancela las dos solicitudes para devolver el inventario a como estaba.
#
# Uso (Git Bash, Linux o macOS), con la API levantada y el seed cargado:
#   bash scripts/demo-concurrencia.sh
#   API=http://localhost:3002/api/v1 bash scripts/demo-concurrencia.sh   # otro puerto
set -euo pipefail

API="${API:-http://localhost:3001/api/v1}"

# Lee un campo de un JSON que llega por la entrada estándar (sin depender de jq).
campo() { node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(eval('JSON.parse(s)'+process.argv[1])))" "$1"; }

PRODUCTO=$(curl -sf "$API/productos?busqueda=LEC-001" | campo '[0].id')
echo "Producto LEC-001: $(curl -sf "$API/productos/$PRODUCTO" | campo '.disponible') disponibles"

crear() {
  curl -sf -X POST "$API/solicitudes" -H 'Content-Type: application/json' \
    -d "{\"solicitante\":\"Demo concurrencia $1\",\"detalles\":[{\"productoId\":\"$PRODUCTO\",\"cantidad\":7}]}" \
    | campo '.id'
}
A=$(crear A)
B=$(crear B)
echo "Dos borradores de 7 unidades creados. Confirmando los dos a la vez..."

# El & lanza cada curl en segundo plano: las dos peticiones salen juntas.
curl -s -o /dev/null -w "  Solicitud A -> HTTP %{http_code}\n" -X POST "$API/solicitudes/$A/confirmar" &
curl -s -o /dev/null -w "  Solicitud B -> HTTP %{http_code}\n" -X POST "$API/solicitudes/$B/confirmar" &
wait

echo "Reservado final de LEC-001: $(curl -sf "$API/productos/$PRODUCTO" | campo '.reservado') (esperado: 7)"

# Deja el inventario como estaba: la confirmada libera su reserva y el borrador se cancela.
curl -s -o /dev/null -X POST "$API/solicitudes/$A/cancelar"
curl -s -o /dev/null -X POST "$API/solicitudes/$B/cancelar"
echo "Solicitudes canceladas. Reservado de LEC-001: $(curl -sf "$API/productos/$PRODUCTO" | campo '.reservado')"
