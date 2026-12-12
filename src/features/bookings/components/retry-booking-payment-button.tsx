"use client";

import { CreditCard, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { retryBookingPayment } from "@/features/bookings/actions";

export function RetryBookingPaymentButton({ bookingId }: { bookingId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handlePay() {
    setError(null);
    startTransition(async () => {
      const result = await retryBookingPayment(bookingId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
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
        disabled={pending}
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <CreditCard className="size-4" aria-hidden />
        )}
        {pending ? "Abriendo Mercado Pago..." : "Pagar con Mercado Pago"}
      </Button>
      {error ? (
        <p className="rounded-sm bg-danger-soft px-3 py-2 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
