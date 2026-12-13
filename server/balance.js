// net[userId] > 0 means the person is owed money; < 0 means they owe money.
export function computeBalances(memberIds, expenses, settlements) {
  const net = Object.fromEntries(memberIds.map((id) => [String(id), 0]));
  for (const e of expenses) {
    net[String(e.paidBy)] += e.amount;
    for (const s of e.splits) net[String(s.user)] -= s.share;
  }
  for (const s of settlements) {
    net[String(s.from)] += s.amount; // payer owes less now
    net[String(s.to)] -= s.amount;   // receiver is owed less now
  }
  return net;
}

// Greedy: repeatedly match the biggest debtor with the biggest creditor.
// This keeps the number of payments small (at most members - 1).
export function simplify(net) {
  const creditors = [], debtors = [];
  for (const [id, v] of Object.entries(net)) {
    if (v > 0) creditors.push({ id, v });
    else if (v < 0) debtors.push({ id, v: -v });
  }
  creditors.sort((a, b) => b.v - a.v);
  debtors.sort((a, b) => b.v - a.v);
  const transfers = [];
  let i = 0, j = 0;
  while (i < creditors.length && j < debtors.length) {
    const amount = Math.min(creditors[i].v, debtors[j].v);
    transfers.push({ from: debtors[j].id, to: creditors[i].id, amount });
    creditors[i].v -= amount;
    debtors[j].v -= amount;
    if (creditors[i].v === 0) i++;
    if (debtors[j].v === 0) j++;
  }
  return transfers;
}
