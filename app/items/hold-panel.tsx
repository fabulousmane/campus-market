"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface Hold {
  holderId: string;
  expiresAt: string;
}

interface HoldPanelProps {
  initialNow: number;
  initialHold: Hold | null;
  itemId: string;
  status: "Listed" | "Held" | "Sold";
  viewerId: string | null;
}

interface HoldResponse {
  hold?: Hold;
  error?: {
    code: string;
    message: string;
  };
}

function statusBadge(status: "Listed" | "Held" | "Sold") {
  return <span className={`item-status status-${status.toLowerCase()}`}>{status}</span>;
}

function countdownLabel(milliseconds: number): string {
  const totalSeconds = Math.ceil(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export default function HoldPanel({
  initialNow,
  initialHold,
  itemId,
  status,
  viewerId
}: HoldPanelProps) {
  const router = useRouter();
  const [hold, setHold] = useState(initialHold);
  const [now, setNow] = useState(initialNow);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let refreshed = false;
    const timer = window.setInterval(() => {
      const currentTime = Date.now();
      setNow(currentTime);

      if (hold && !refreshed && Date.parse(hold.expiresAt) <= currentTime) {
        refreshed = true;
        router.refresh();
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [hold, router]);

  const currentStatus = status === "Sold"
    ? "Sold"
    : hold && Date.parse(hold.expiresAt) > now
      ? "Held"
      : "Listed";

  async function requestHold() {
    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/items/hold", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId })
      });
      const body = await response.json() as HoldResponse;

      if (!response.ok || !body.hold) {
        setError(body.error?.message ?? "The hold could not be placed. Please try again.");
        return;
      }

      setHold(body.hold);
      setNow(Date.now());
    } catch {
      setError("Unable to reach the marketplace right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (status === "Sold") {
    return (
      <>
        {statusBadge(currentStatus)}
        <p className="hold-message">This item has been sold.</p>
      </>
    );
  }

  if (hold && viewerId === hold.holderId) {
    const remaining = Date.parse(hold.expiresAt) - now;

    return (
      <>
        {statusBadge(currentStatus)}
        <section className="hold-countdown">
          <strong>Your 15-minute hold is active</strong>
          <span
            aria-label={`Time remaining: ${remaining > 0 ? countdownLabel(remaining) : "0:00"}`}
            className="countdown-time"
            role="timer"
          >
            {remaining > 0 ? countdownLabel(remaining) : "0:00"}
          </span>
          <span>
            Hold expires at {new Date(hold.expiresAt).toLocaleTimeString("en-GB", {
              timeZone: "UTC",
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              hour12: false
            })} UTC
          </span>
        </section>
      </>
    );
  }

  if (status === "Held") {
    return (
      <>
        {statusBadge(currentStatus)}
        <p className="hold-message">This item is currently held by another buyer.</p>
      </>
    );
  }

  if (!viewerId) {
    return (
      <>
        {statusBadge(currentStatus)}
        <p className="hold-message">
          <Link href="/sign-in">Sign in</Link> to place a 15-minute hold.
        </p>
      </>
    );
  }

  return (
    <>
      {statusBadge(currentStatus)}
      <section className="hold-action">
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button" disabled={submitting} onClick={requestHold} type="button">
          {submitting ? "Placing hold…" : "Hold for 15 minutes"}
        </button>
        <p className="hold-note">The hold expires automatically. The server controls the expiry time.</p>
      </section>
    </>
  );
}
