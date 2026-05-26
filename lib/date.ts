import type { DueDate } from "@/lib/types";

const day = 24 * 60 * 60 * 1000;

export function daysUntil(date: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const target = new Date(`${date}T00:00:00`);
  return Math.ceil((target.getTime() - today.getTime()) / day);
}

export function formatDate(date: string) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" }).format(
    new Date(`${date}T00:00:00`)
  );
}

export function dueBadge(due: Pick<DueDate, "due_date" | "status">) {
  if (due.status === "concluido") return { label: "Concluido", tone: "success" };

  const remaining = daysUntil(due.due_date);
  if (remaining < 0) return { label: `Vencido ha ${Math.abs(remaining)} dias`, tone: "danger" };
  if (remaining === 0) return { label: "Vence hoje", tone: "danger" };
  if (remaining <= 10) return { label: `${remaining} dias`, tone: "warning" };
  if (remaining <= 35) return { label: `${remaining} dias`, tone: "notice" };
  return { label: `${remaining} dias`, tone: "neutral" };
}
