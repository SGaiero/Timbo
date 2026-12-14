"use client";

import { CreditCard, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { retryBookingPayment } from "@/features/bookings/actions";

export function RetryBookingPaymentButton({ bookingId }: { bookingId: string }) {
  const [pending, startTransition] = useTransition();
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isBusy = pending || redirecting;

  function handlePay() {
    setError(null);
    startTransition(async () => {
      const result = await retryBookingPayment(bookingId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setRedirecting(true);
      window.location.href = result.data.checkoutUrl;
    });
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        size="lg"
        className="w-full"
        onClick={handlePay}
        disabled={isBusy}
      >
        {isBusy ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <CreditCard className="size-4" aria-hidden />
        )}
        {isBusy ? "Abriendo Mercado Pago..." : "Pagar con Mercado Pago"}
      </Button>
      {error ? (
        <p className="rounded-sm bg-danger-soft px-3 py-2 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
