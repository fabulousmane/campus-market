"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

interface ItemActionsProps {
  buyerConfirmed: boolean;
  initialWalletBalance: number | null;
  initialPrice: number;
  initialTitle: string;
  isHolder: boolean;
  isSeller: boolean;
  itemId: string;
  purchaseConfirmed: boolean;
  sold: boolean;
}

interface ActionResponse {
  error?: {
    code: string;
    message: string;
  };
  purchase?: {
    status: "completed" | "insufficient_funds" | "online_unavailable";
    balanceNaira?: number;
    priceNaira?: number;
  };
}

const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0
});

export default function ItemActions({
  buyerConfirmed,
  initialWalletBalance,
  initialPrice,
  initialTitle,
  isHolder,
  isSeller,
  itemId,
  purchaseConfirmed,
  sold
}: ItemActionsProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initialTitle);
  const [priceNaira, setPriceNaira] = useState(String(initialPrice));
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [paymentChoiceOpen, setPaymentChoiceOpen] = useState(false);
  const [walletBalance, setWalletBalance] = useState(initialWalletBalance);
  const [purchaseComplete, setPurchaseComplete] = useState(purchaseConfirmed);

  useEffect(() => {
    setWalletBalance(initialWalletBalance);
  }, [initialWalletBalance]);

  useEffect(() => {
    setPurchaseComplete(purchaseConfirmed);
  }, [purchaseConfirmed]);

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
    setError("");
    setMessage("");
    setPaymentChoiceOpen(true);
  }

  async function payForPurchase(paymentMethod: "wallet" | "online") {
    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      const response = await fetch(`/api/items/${itemId}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentMethod })
      });
      const result = await response.json() as ActionResponse;

      if (!response.ok) {
        setError(result.error?.message ?? "The purchase could not be completed.");
        return;
      }

      if (result.purchase?.status === "online_unavailable") {
        setMessage("Online payment is unavailable at the moment. You can use your demo account instead.");
        return;
      }

      if (result.purchase?.status === "insufficient_funds") {
        setWalletBalance(result.purchase.balanceNaira ?? walletBalance);
        setMessage(
          `Insufficient funds. Your demo wallet has ${naira.format(result.purchase.balanceNaira ?? 0)}; ` +
          `this item costs ${naira.format(result.purchase.priceNaira ?? initialPrice)}. Please top up your demo account.`
        );
        return;
      }

      if (result.purchase?.status !== "completed") {
        setError("The purchase response was not recognized. Please refresh and try again.");
        return;
      }

      setWalletBalance(result.purchase.balanceNaira ?? 0);
      setPurchaseComplete(true);
      setPaymentChoiceOpen(false);
      setMessage("");
      router.refresh();
    } catch {
      setError("Unable to reach the marketplace right now. Please try again.");
    } finally {
      setSubmitting(false);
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

  if (!isSeller && !isHolder && !purchaseConfirmed) {
    return null;
  }

  return (
    <section aria-label="Item actions" className="item-actions">
      {buyerConfirmed && isSeller && (
        <p className="confirmation-notice" role="status">buyer confirmed</p>
      )}
      {purchaseComplete && !isSeller && (
        <p className="confirmation-notice" role="status">
          Purchase confirmed. The item is now out of stock.
        </p>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="action-message" role="status">{message}</p>}

      {isHolder && !isSeller && !sold && !purchaseComplete && (
        <>
          {!paymentChoiceOpen
            ? (
              <button
                className="primary-button"
                disabled={submitting}
                onClick={confirmPurchase}
                type="button"
              >
                Confirm purchase
              </button>
            )
            : (
              <section aria-labelledby="payment-choice-title" className="payment-choice">
                <h2 id="payment-choice-title">Choose how you want to pay</h2>
                <p>
                  Demo account balance: {walletBalance === null ? "Loading" : naira.format(walletBalance)}
                </p>
                <button
                  className="primary-button"
                  disabled={submitting}
                  onClick={() => payForPurchase("wallet")}
                  type="button"
                >
                  {submitting ? "Processing…" : "Pay from demo account"}
                </button>
                <button
                  className="secondary-button"
                  disabled={submitting}
                  onClick={() => payForPurchase("online")}
                  type="button"
                >
                  Pay online
                </button>
                <button
                  className="secondary-button"
                  disabled={submitting}
                  onClick={() => setPaymentChoiceOpen(false)}
                  type="button"
                >
                  Back
                </button>
              </section>
            )}
        </>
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
