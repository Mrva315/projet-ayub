import { BOOKING_STATUS_LABEL, CAR_STATUS_LABEL } from "@/lib/format";
import { TICKET_STATUS_LABEL } from "@/lib/support";

export function Alert({
  message,
  tone = "error",
}: {
  message?: string | string[];
  tone?: "error" | "success";
}) {
  const text = Array.isArray(message) ? message[0] : message;
  if (!text) return null;
  const cls =
    tone === "error"
      ? "border-red-200 bg-red-50 text-red-700"
      : "border-emerald-200 bg-emerald-50 text-emerald-700";
  return <div className={`mb-4 rounded-lg border px-4 py-3 text-sm ${cls}`}>{text}</div>;
}

const TONES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  accepted: "bg-emerald-100 text-emerald-800",
  approved: "bg-emerald-100 text-emerald-800",
  completed: "bg-slate-200 text-slate-700",
  declined: "bg-red-100 text-red-700",
  rejected: "bg-red-100 text-red-700",
  cancelled: "bg-slate-100 text-slate-500",
  expired: "bg-slate-100 text-slate-500",
};

export function StatusBadge({ status, kind }: { status: string; kind: "booking" | "car" }) {
  const label = (kind === "booking" ? BOOKING_STATUS_LABEL : CAR_STATUS_LABEL)[status] ?? status;
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[status] ?? "bg-slate-100"}`}>
      {label}
    </span>
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      {subtitle && <p className="mt-1 text-slate-500">{subtitle}</p>}
    </div>
  );
}

export function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card p-4">
      <div className="text-sm text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-bold text-slate-900">{value}</div>
    </div>
  );
}

export function TicketBadge({ status }: { status: string }) {
  const tone = status === "open" ? "bg-amber-100 text-amber-800" : status === "answered" ? "bg-brand-100 text-brand-700" : "bg-emerald-100 text-emerald-800";
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${tone}`}>{TICKET_STATUS_LABEL[status] ?? status}</span>;
}

const DISPUTE_TONES: Record<string, string> = {
  open: "bg-red-100 text-red-700",
  in_progress: "bg-amber-100 text-amber-800",
  resolved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-slate-200 text-slate-600",
};
const DISPUTE_LABELS: Record<string, string> = {
  open: "Ouvert",
  in_progress: "En cours d'examen",
  resolved: "Résolu",
  rejected: "Clôturé sans suite",
};

export function DisputeBadge({ status }: { status: string }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${DISPUTE_TONES[status] ?? "bg-slate-100"}`}>
      {DISPUTE_LABELS[status] ?? status}
    </span>
  );
}
