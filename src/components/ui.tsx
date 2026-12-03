"use client";

import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { Moon, Printer, Sun, Trash2, X } from "lucide-react";
import { useEffect, useOptimistic, useState, useTransition } from "react";
import { createPortal, useFormStatus } from "react-dom";
import { mudarStatus } from "@/app/actions";
import { STATUS, STATUS_KEYS, brl, cn, type StatusKey } from "@/lib/utils";

/* ---------- números e barras animadas ---------- */
export function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const reduzir = useReducedMotion();
  const mv = useMotionValue(reduzir ? value : 0);
  const texto = useTransform(mv, (v) => brl(v));
  useEffect(() => {
    const c = animate(mv, value, { duration: reduzir ? 0 : 0.9, ease: "easeOut" });
    return () => c.stop();
  }, [value, mv, reduzir]);
  return <motion.span className={className}>{texto}</motion.span>;
}

export function Stat({
  label,
  value,
  sub,
  tone = "neutral",
}: {
  label: string;
  value: number;
  sub?: string;
  tone?: "pos" | "neg" | "neutral";
}) {
  const cor = tone === "pos" ? "bg-emerald-500" : tone === "neg" ? "bg-red-500" : "bg-wax";
  return (
    <div className="card relative overflow-hidden p-4 pl-5">
      <span className={cn("absolute inset-y-0 left-0 w-1.5", cor)} />
      <p className="muted text-sm">{label}</p>
      <AnimatedNumber value={value} className="mt-1 block font-display text-2xl font-semibold tabular-nums" />
      {sub && <p className="muted mt-1 text-xs">{sub}</p>}
    </div>
  );
}

export function BarraProgresso({ pct, className }: { pct: number; className?: string }) {
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-ink/10 dark:bg-white/10">
      <motion.div
        className={cn("h-full rounded-full bg-wax", className)}
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      />
    </div>
  );
}

/* ---------- modal e formulários ---------- */
export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  if (!montado) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 backdrop-blur-sm sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="card max-h-[92vh] w-full overflow-y-auto rounded-b-none p-5 sm:max-w-lg sm:rounded-b-xl"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">{title}</h2>
              <button type="button" onClick={onClose} aria-label="Fechar" className="btn-icon">
                <X size={18} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function SubmitButton({ texto }: { texto: string }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className="btn btn-primary">
      {pending ? "Salvando..." : texto}
    </button>
  );
}

export function FormModal({
  trigger,
  triggerClass,
  triggerLabel,
  title,
  action,
  submitLabel = "Salvar",
  children,
}: {
  trigger: React.ReactNode;
  triggerClass: string;
  triggerLabel?: string;
  title: string;
  action: (fd: FormData) => Promise<void>;
  submitLabel?: string;
  children: React.ReactNode;
}) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button type="button" aria-label={triggerLabel} onClick={() => setAberto(true)} className={triggerClass}>
        {trigger}
      </button>
      <Modal open={aberto} onClose={() => setAberto(false)} title={title}>
        <form
          action={async (fd) => {
            await action(fd);
            setAberto(false);
          }}
          className="space-y-4"
        >
          {children}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAberto(false)} className="btn btn-ghost">
              Cancelar
            </button>
            <SubmitButton texto={submitLabel} />
          </div>
        </form>
      </Modal>
    </>
  );
}

export function DeleteButton({ action, id, texto = "Excluir este item?" }: { action: (id: number) => Promise<void>; id: number; texto?: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-label="Excluir"
      disabled={pending}
      className="btn-icon hover:!text-red-600"
      onClick={() => confirm(texto) && start(async () => await action(id))}
    >
      <Trash2 size={16} />
    </button>
  );
}

/* ---------- status do agendamento ---------- */
export function StatusSelect({ id, status }: { id: number; status: string }) {
  const [atual, setAtual] = useOptimistic(status);
  const [, start] = useTransition();
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label="Status do agendamento">
      {STATUS_KEYS.map((s: StatusKey) => (
        <button
          key={s}
          type="button"
          aria-pressed={atual === s}
          onClick={() =>
            atual !== s &&
            start(async () => {
              setAtual(s);
              await mudarStatus(id, s);
            })
          }
          className={cn(
            "chip transition active:scale-95",
            atual === s ? STATUS[s].cls + " ring-1 ring-current" : "text-steel hover:bg-ink/5 dark:text-slate-400 dark:hover:bg-white/10",
          )}
        >
          {STATUS[s].label}
        </button>
      ))}
    </div>
  );
}

/* ---------- utilidades ---------- */
export function ThemeToggle({ className }: { className?: string }) {
  const [escuro, setEscuro] = useState(true);
  useEffect(() => setEscuro(document.documentElement.classList.contains("dark")), []);
  return (
    <button
      type="button"
      aria-label="Alternar tema claro/escuro"
      className={className}
      onClick={() => {
        const novo = !escuro;
        setEscuro(novo);
        document.documentElement.classList.toggle("dark", novo);
        try {
          localStorage.setItem("tk-theme", novo ? "dark" : "light");
        } catch {}
      }}
    >
      {escuro ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

export function ImprimirBtn() {
  return (
    <button type="button" onClick={() => window.print()} className="btn btn-ghost">
      <Printer size={16} /> Imprimir ou salvar PDF
    </button>
  );
}
