"use client";

import { Flow } from "@/components/Flow";
import { ORDER_STEPS, STATIONS } from "@/lib/order";
import { playOrder } from "@/lib/playOrder";

const steps = ORDER_STEPS.map(({ at, text }) => ({ name: STATIONS[at].name, text }));

export function PaidOrder() {
  return <Flow steps={steps} play={playOrder} />;
}
