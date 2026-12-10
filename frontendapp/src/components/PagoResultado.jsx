import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api/client.js";

export default function PagoResultado({ tipo }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [cargando, setCargando] = useState(tipo === "exito" || tipo === "error");
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  const paymentId = searchParams.get("payment_id") || searchParams.get("collection_id");
  const pedidoId = searchParams.get("external_reference");

  useEffect(() => {
    if (tipo === "exito") {
      async function confirmar() {
        try {
          if (!pedidoId) {
            setError("No se encontró el número de pedido.");
            return;
          }
          await api.confirmarPagoMP({ paymentId, pedidoId });
          setMensaje(`¡Pago aprobado! Tu pedido #${pedidoId} ya pasó a preparación.`);
        } catch (err) {
          setError(err.message || "No se pudo confirmar el pago en el servidor.");
        } finally {
          setCargando(false);
        }
      }
      confirmar();
    }

    if (tipo === "error") {
      async function cancelar() {
        try {
          if (pedidoId) {
            await api.cancelarPagoMP(pedidoId);
          }
        } catch (err) {
          console.error("Error al cancelar pedido rechazado:", err);
        } finally {
          setCargando(false);
        }
      }
      cancelar();
    }
  }, [tipo, paymentId, pedidoId]);

  return (
    <div style={{ maxWidth: "500px", margin: "4rem auto", padding: "2rem", background: "#1e293b", borderRadius: "12px", textAlign: "center", color: "#fff", border: "1px solid #334155" }}>
      {tipo === "exito" && (
        <>
          <h2 style={{ color: "#22c55e", marginBottom: "1rem" }}>
            {cargando ? "Confirmando tu pago..." : error ? "Hubo un problema" : "¡Pago exitoso!"}
          </h2>
          {cargando && <p style={{ color: "#94a3b8" }}>Esperá un segundo mientras actualizamos tu pedido...</p>}
          {!cargando && mensaje && <p style={{ fontSize: "1.1rem", marginBottom: "1.5rem" }}>{mensaje}</p>}
          {!cargando && error && <p style={{ color: "#fca5a5", marginBottom: "1.5rem" }}>{error}</p>}
        </>
      )}

      {tipo === "error" && (
        <>
          <h2 style={{ color: "#ef4444", marginBottom: "1rem" }}>
            {cargando ? "Cancelando pedido..." : "Pago rechazado o cancelado"}
          </h2>
          <p style={{ color: "#cbd5e1", marginBottom: "1.5rem" }}>
            No se pudo completar el cobro en Mercado Pago. El pedido #{pedidoId || ""} fue cancelado automáticamente y se liberó el stock.
          </p>
        </>
      )}

      {tipo === "pendiente" && (
        <>
          <h2 style={{ color: "#f59e0b", marginBottom: "1rem" }}>Pago pendiente</h2>
          <p style={{ color: "#cbd5e1", marginBottom: "1.5rem" }}>
            Tu pago está pendiente de acreditación. Cuando se apruebe, tu pedido #{pedidoId || ""} pasará a preparación.
          </p>
        </>
      )}

      <button
        type="button"
        onClick={() => navigate("/")}
        style={{
          background: "#2563eb",
          color: "#fff",
          border: "none",
          padding: "0.75rem 1.5rem",
          borderRadius: "8px",
          fontWeight: "bold",
          cursor: "pointer",
          fontSize: "1rem",
        }}
      >
        Volver al menú
      </button>
    </div>
  );
}