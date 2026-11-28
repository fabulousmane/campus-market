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
  isSeller: boolean;
  sellerContact?: string;
  status: "Listed" | "Held" | "Sold";
  viewerId: string | null;
}

interface HoldResponse {
  hold?: Hold;
  released?: boolean;
  error?: {
    code: string;
    message: string;
  };
}

function statusBadge(status: "Listed" | "Held" | "Sold") {
  const label = status === "Listed"
    ? "In Stock · Available"
    : status === "Held"
      ? "Reserved · On Hold"
    : "Out of stock";

  return <span className={`item-status status-${status.toLowerCase()}`}>{label}</span>;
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
  isSeller,
  sellerContact,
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
      router.refresh();
    } catch {
      setError("Unable to reach the marketplace right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function cancelHold() {
    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/items/hold", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId })
      });
      const body = await response.json() as HoldResponse;

      if (!response.ok || !body.released) {
        setError(body.error?.message ?? "The hold could not be cancelled. Please try again.");
        return;
      }

      setHold(null);
      setNow(Date.now());
      router.refresh();
    } catch {
      setError("Unable to reach the marketplace right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const visibleContact = sellerContact && (
    isSeller || (
      hold &&
      Date.parse(hold.expiresAt) > now &&
      viewerId === hold.holderId
    )
  );
  const contactCard = visibleContact ? (
    <section aria-label="Seller contact" className="contact-card">
      <strong>Contact the seller</strong>
      <a href={`tel:${sellerContact}`}>{sellerContact}</a>
    </section>
  ) : null;

  if (currentStatus === "Sold") {
    return (
      <div className="buy-box-content">
        {statusBadge(currentStatus)}
        <p className="hold-message">Out of stock. This item has already been purchased.</p>
        {contactCard}
      </div>
    );
  }

  if (hold && Date.parse(hold.expiresAt) > now && viewerId === hold.holderId) {
    const remaining = Date.parse(hold.expiresAt) - now;

    return (
      <div className="buy-box-content">
        {statusBadge(currentStatus)}
        <section className="hold-countdown">
          <strong>Your 15-minute hold is active</strong>
          <span
            aria-label={`Time remaining: ${remaining > 0 ? countdownLabel(remaining) : "0:00"}`}
            className="countdown-time mono-text"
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
          <button
            className="secondary-button cancel-hold-button"
            disabled={submitting}
            onClick={cancelHold}
            type="button"
          >
            {submitting ? "Cancelling…" : "Cancel Hold"}
          </button>
        </section>
        {contactCard}
      </div>
    );
  }

  if (currentStatus === "Held") {
    return (
      <div className="buy-box-content">
        {statusBadge(currentStatus)}
        <p className="hold-message">This item is currently held by another buyer.</p>
        {contactCard}
      </div>
    );
  }

  if (!viewerId) {
    return (
      <div className="buy-box-content">
        {statusBadge(currentStatus)}
        <p className="hold-message">
          <Link href="/sign-in">Sign in</Link> to place a 15-minute hold.
        </p>
        {contactCard}
      </div>
    );
  }

  return (
    <div className="buy-box-content">
      {statusBadge(currentStatus)}
      <section className="hold-action">
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button" disabled={submitting} onClick={requestHold} type="button">
          {submitting ? "Placing hold…" : "Hold for 15 Mins"}
        </button>
        <p className="hold-note">The hold expires automatically. The server controls the expiry time.</p>
      </section>
      {contactCard}
    </div>
  );
}
