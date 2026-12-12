export type SubscriptionPlanId = "monthly" | "quarterly" | "annual";

export type SubscriptionPlan = {
  id: SubscriptionPlanId;
  name: string;
  badge?: string;
  days: number;
  monthsLabel: string;
  discountPercent: number;
  priceArs: number;
  monthlyEquivalentArs: number;
  savingsArs: number;
  description: string;
};

export function getSubscriptionPlans(
  baseMonthlyPriceArs: number,
): SubscriptionPlan[] {
  const monthly = Math.max(1000, Math.round(baseMonthlyPriceArs));

  const quarterlyFull = monthly * 3;
  const quarterlyPrice = Math.round(quarterlyFull * 0.85);
  const quarterlySavings = quarterlyFull - quarterlyPrice;

  const annualFull = monthly * 12;
  const annualPrice = Math.round(annualFull * 0.75);
  const annualSavings = annualFull - annualPrice;

  return [
    {
      id: "monthly",
      name: "Mensual",
      days: 30,
      monthsLabel: "1 mes · 30 días",
      discountPercent: 0,
      priceArs: monthly,
      monthlyEquivalentArs: monthly,
      savingsArs: 0,
      description: "Ideal para arrancar y probar la plataforma mes a mes.",
    },
    {
      id: "quarterly",
      name: "Trimestral",
      badge: "Más elegido",
      days: 90,
      monthsLabel: "3 meses · 90 días",
      discountPercent: 15,
      priceArs: quarterlyPrice,
      monthlyEquivalentArs: Math.round(quarterlyPrice / 3),
      savingsArs: quarterlySavings,
      description: "Continuidad por toda la temporada con 15% de descuento.",
    },
    {
      id: "annual",
      name: "Anual",
      badge: "Mejor precio",
      days: 365,
      monthsLabel: "12 meses · 365 días",
      discountPercent: 25,
      priceArs: annualPrice,
      monthlyEquivalentArs: Math.round(annualPrice / 12),
      savingsArs: annualSavings,
      description: "Todo el año cubierto al menor costo mensual.",
    },
  ];
}

export function getSubscriptionPlan(
  planId: string | null | undefined,
  baseMonthlyPriceArs: number,
): SubscriptionPlan {
  const plans = getSubscriptionPlans(baseMonthlyPriceArs);
  return plans.find((plan) => plan.id === planId) ?? plans[0]!;
}
