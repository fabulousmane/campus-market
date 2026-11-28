"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

interface ItemActionsProps {
  buyerConfirmed: boolean;
  initialPrice: number;
  initialTitle: string;
  isHolder: boolean;
  isSeller: boolean;
  itemId: string;
  sold: boolean;
}

interface ActionResponse {
  error?: {
    code: string;
    message: string;
  };
}

export default function ItemActions({
  buyerConfirmed,
  initialPrice,
  initialTitle,
  isHolder,
  isSeller,
  itemId,
  sold
}: ItemActionsProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initialTitle);
  const [priceNaira, setPriceNaira] = useState(String(initialPrice));
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function sendAction(url: string, method: "POST" | "PATCH" | "DELETE", body: object) {
    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const result = await response.json() as ActionResponse;

      if (!response.ok) {
        setError(result.error?.message ?? "The request could not be completed.");
        return false;
      }

      router.refresh();
      return true;
    } catch {
      setError("Unable to reach the marketplace right now. Please try again.");
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmPurchase() {
    if (await sendAction(`/api/items/${itemId}/confirm`, "POST", {})) {
      setMessage("Purchase confirmed. The seller will see buyer confirmed.");
    }
  }

  async function markSold() {
    if (await sendAction(`/api/items/${itemId}/sold`, "POST", {})) {
      setMessage("Item marked Sold.");
    }
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    await sendAction(`/api/items/${itemId}`, "PATCH", {
      title,
      priceNaira: Number(priceNaira)
    });
  }

  async function removeItem() {
    if (await sendAction(`/api/items/${itemId}`, "DELETE", {})) {
      router.push("/");
    }
  }

  if (!isSeller && !isHolder) {
    return null;
  }

  return (
    <section aria-label="Item actions" className="item-actions">
      {buyerConfirmed && isSeller && (
        <p className="confirmation-notice" role="status">buyer confirmed</p>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="action-message" role="status">{message}</p>}

      {isHolder && !isSeller && !sold && (
        <button
          className="primary-button"
          disabled={submitting}
          onClick={confirmPurchase}
          type="button"
        >
          Confirm purchase
        </button>
      )}

      {isSeller && (
        <>
          <button
            className="primary-button"
            disabled={sold || submitting}
            onClick={markSold}
            type="button"
          >
            Mark Sold
          </button>
          <form className="edit-item-form" onSubmit={saveEdit}>
            <label htmlFor="edit-item-title">Title</label>
            <input
              id="edit-item-title"
              maxLength={60}
              onChange={(event) => setTitle(event.target.value)}
              required
              value={title}
            />
            <label htmlFor="edit-item-price">Price in naira</label>
            <input
              id="edit-item-price"
              max={10_000_000}
              min={1}
              onChange={(event) => setPriceNaira(event.target.value)}
              required
              step={1}
              type="number"
              value={priceNaira}
            />
            <button className="secondary-button" disabled={sold || submitting} type="submit">
              Save changes
            </button>
          </form>
          <button
            className="secondary-button remove-item-button"
            disabled={sold || submitting}
            onClick={removeItem}
            type="button"
          >
            Remove item
          </button>
          {sold && <p className="hold-message">Sold items cannot be edited or removed.</p>}
        </>
      )}
    </section>
  );
}
