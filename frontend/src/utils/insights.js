// What was sent and received this month, and what was sent by this point last month.
export const monthSoFar = (payments, now = new Date()) => {
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastPoint = Math.min(+lastStart + (now - start), +start);
  const sum = (test) => payments.filter((p) => p.status === "completed" && test(p, new Date(p.createdAt))).reduce((total, p) => total + p.amount, 0);
  return {
    sent: sum((p, at) => p.out && at >= start),
    received: sum((p, at) => !p.out && at >= start),
    before: sum((p, at) => p.out && at >= lastStart && at < lastPoint),
  };
};
