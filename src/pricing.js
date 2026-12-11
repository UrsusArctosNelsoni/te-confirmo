export const plans = [
  { name: "Encuentro", capacity: 100, followups: 1, reminders: 0, price: 390 },
  { name: "Brindis", capacity: 200, followups: 1, reminders: 1, price: 640 },
  { name: "Fiesta", capacity: 300, followups: 2, reminders: 1, price: 890 },
  { name: "Gran celebración", capacity: 400, followups: 3, reminders: 2, price: 1140 }
];

export function quote(plan, { invites, followups, reminders, personalized, events, planner }) {
  const eligible = Number.isSafeInteger(invites) && invites > 0 &&
    (invites <= plan.capacity || plan.capacity === 400) &&
    followups <= plan.followups && reminders <= plan.reminders;
  const base = planner ? Math.round(plan.price * 0.85) : plan.price;
  const extra = Math.max(0, invites - 400) * 3;
  const design = personalized && plan.capacity < 300 ? 90 : 0;
  const quantity = planner ? events : 1;
  return { eligible, base, extra, design, quantity, total: (base + extra + design) * quantity };
}