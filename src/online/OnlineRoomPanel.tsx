import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { colors } from "../theme";
import { overlayButtonStyle } from "../play/overlay";
import type { HostRoomView, Projection } from "./protocol";

export interface OnlineRoomPanelProps {
  readonly projection?: Projection | null;
  readonly hostView?: HostRoomView | null;
  readonly busy?: boolean;
  readonly onApprove?: (requestId: string) => void;
  readonly onDismissRequest?: (requestId: string) => void;
  readonly onDismissSeat?: (seatId: string) => void;
  readonly onSetOrder?: (seatIds: readonly string[]) => void;
  readonly onStart?: () => void;
  readonly onClose?: () => void;
  readonly onLeave?: () => void;
}

const label = { color: colors.text, margin: 0 };

export function OnlineRoomPanel({
  projection,
  hostView,
  busy = false,
  onApprove,
  onDismissRequest,
  onDismissSeat,
  onSetOrder,
  onStart,
  onClose,
  onLeave,
}: OnlineRoomPanelProps) {
  const [order, setOrder] = useState<string[]>([]);
  const [orderDirty, setOrderDirty] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [handledRequestIds, setHandledRequestIds] = useState<string[]>([]);
  const code = projection?.code ?? hostView?.code ?? "";
  const status = projection?.status ?? hostView?.status ?? "waiting";

  useEffect(() => {
    if (hostView === null || hostView === undefined || hostView.orderLocked || orderDirty) return;
    setOrder(hostView.seats.filter((seat) => seat.connection !== "dismissed").map((seat) => seat.seatId));
  }, [hostView, orderDirty]);

  // Render the draft order, not the original server array.
  const activeSeats = hostView?.seats.filter((seat) => seat.connection !== "dismissed") ?? [];
  const orderedSeats = [...activeSeats].sort((a, b) => {
    const ai = order.indexOf(a.seatId);
    const bi = order.indexOf(b.seatId);
    return (ai < 0 ? activeSeats.indexOf(a) : ai) - (bi < 0 ? activeSeats.indexOf(b) : bi);
  });
  const pendingRequests = hostView?.requests.filter((request) => !handledRequestIds.includes(request.requestId)) ?? [];
  function resolveRequest(requestId: string, accept: boolean): void {
    if (accept) onApprove?.(requestId);
    else onDismissRequest?.(requestId);
    setHandledRequestIds((ids) => [...ids, requestId]);
  }
  function moveSeat(index: number, direction: -1 | 1): void {
    const destination = index + direction;
    if (destination < 0 || destination >= order.length) return;
    setOrder((current) => {
      const next = [...current];
      [next[index], next[destination]] = [next[destination]!, next[index]!];
      return next;
    });
    setOrderDirty(true);
  }

  return (
    <section aria-label="Online room" style={{ display: "grid", gap: "0.75rem" }}>
      {pendingRequests.length > 0 && createPortal(
        <div role="alertdialog" aria-modal="true" aria-label="Pending room request"
          style={{ position: "fixed", inset: 0, zIndex: 1000, background: "#0009", display: "grid", placeItems: "center", padding: "1rem" }}>
          <div style={{ background: "Canvas", color: "CanvasText", borderRadius: 8, padding: "1.25rem", width: "min(100%, 420px)", display: "grid", gap: "0.75rem" }}>
            <h2 style={{ margin: 0 }}>Room request</h2>
            <p style={{ margin: 0 }}>{pendingRequests[0].displayName} · {pendingRequests[0].kind}
              {pendingRequests[0].seatId ? ` · seat ${pendingRequests[0].seatId}` : ""}</p>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button type="button" autoFocus disabled={busy} onClick={() => resolveRequest(pendingRequests[0].requestId, true)} style={overlayButtonStyle()}>Accept</button>
              <button type="button" disabled={busy} onClick={() => resolveRequest(pendingRequests[0].requestId, false)} style={overlayButtonStyle()}>Dismiss</button>
            </div>
          </div>
        </div>, document.body
      )}
      <p style={label}>
        Room <strong style={{ letterSpacing: "0.15em" }}>{code}</strong> ·{" "}
        {status === "waiting" ? "Waiting for the host to start" : status}
      </p>
      <p style={label}>Seats — disconnected players remain reserved for rejoining.</p>
      <ul style={{ display: "grid", gap: "0.4rem", paddingLeft: "1.25rem", margin: 0 }}>
        {(projection?.seats ?? hostView?.seats ?? []).map((seat) => (
          <li key={seat.seatId} style={label}>
            {seat.displayName ?? seat.seat} · {seat.seat} · {seat.connection}
            {"you" in seat && seat.you ? " (you)" : ""}
            <br />
            <small>Seat ID: {seat.seatId}</small>
          </li>
        ))}
      </ul>

      {hostView !== null && hostView !== undefined && (
        <div style={{ display: "grid", gap: "0.65rem", borderTop: `1px solid ${colors.dialogBorder}`, paddingTop: "0.75rem" }}>
          <h3 style={label}>Host controls</h3>
          {hostView.requests.length === 0 ? (
            <p style={label}>No pending join or rejoin requests.</p>
          ) : (
            <ul aria-label="Pending requests" style={{ display: "grid", gap: "0.5rem", paddingLeft: "1.25rem", margin: 0 }}>
              {hostView.requests.map((request) => (
                <li key={request.requestId} style={label}>
                  {request.displayName} · {request.kind}
                  {request.seatId ? ` · seat ${request.seatId}` : ""}
                  <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.35rem" }}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => resolveRequest(request.requestId, true)}
                      style={overlayButtonStyle()}
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => resolveRequest(request.requestId, false)}
                      style={overlayButtonStyle()}
                    >
                      Dismiss
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {hostView.status === "waiting" && (
            <>
              <h4 style={label}>Seat order</h4>
              {hostView.seats
                .filter((seat) => seat.connection !== "dismissed")
                .map((seat, index) => (
                  <div key={seat.seatId} style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                    <span style={{ ...label, flex: 1 }}>{index + 1}. {seat.displayName} ({seat.seat})</span>
                    <button
                      type="button"
                      aria-label={`Move ${seat.displayName} up`}
                      disabled={busy || index === 0 || !hostView.canStart}
                      onClick={() => moveSeat(index, -1)}
                      style={overlayButtonStyle()}
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${seat.displayName} down`}
                      disabled={busy || index === order.length - 1 || !hostView.canStart}
                      onClick={() => moveSeat(index, 1)}
                      style={overlayButtonStyle()}
                    >
                      Down
                    </button>
                    {!seat.isBot && seat.seatId !== projection?.seats.find((entry) => entry.you)?.seatId &&
                      seat.displayName !== "Open seat" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onDismissSeat?.(seat.seatId)}
                          style={overlayButtonStyle()}
                        >
                          Remove
                        </button>
                      )}
                  </div>
                ))}
              <button
                type="button"
                disabled={busy || !hostView.canStart}
                onClick={() => {
                  onSetOrder?.(order);
                  setOrderDirty(false);
                }}
                style={overlayButtonStyle()}
              >
                Save seat order
              </button>
              <button
                type="button"
                disabled={busy || !hostView.canStart || !hostView.orderSelected}
                onClick={onStart}
                style={overlayButtonStyle()}
              >
                Start match
              </button>
            </>
          )}
          {confirmClose ? (
            <div role="alertdialog" aria-label="Confirm close room" style={{ display: "flex", gap: "0.5rem" }}>
              <span style={label}>Close this room and release its seats?</span>
              <button type="button" disabled={busy} onClick={onClose} style={overlayButtonStyle()}>
                Confirm close
              </button>
              <button type="button" onClick={() => setConfirmClose(false)} style={overlayButtonStyle()}>
                Cancel
              </button>
            </div>
          ) : (
            <button type="button" disabled={busy} onClick={() => setConfirmClose(true)} style={overlayButtonStyle()}>
              Close room
            </button>
          )}
        </div>
      )}

      {onLeave && (
        <button type="button" onClick={onLeave} style={overlayButtonStyle()}>
          Leave this view
        </button>
      )}
    </section>
  );
}
