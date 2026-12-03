"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { brl } from "@/lib/utils";

export function SemanasChart({ dados }: { dados: { semana: string; ganhos: number; gastos: number }[] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={dados} barGap={4}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" opacity={0.12} />
          <XAxis dataKey="semana" tickLine={false} axisLine={false} fontSize={12} />
          <YAxis
            tickLine={false}
            axisLine={false}
            fontSize={12}
            width={44}
            tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k` : String(v))}
          />
          <Tooltip
            formatter={(v) => brl(Number(v))}
            cursor={{ fill: "currentColor", opacity: 0.06 }}
            contentStyle={{ borderRadius: 8, border: "none", boxShadow: "0 4px 20px rgba(0,0,0,.2)", color: "#101826" }}
          />
          <Bar dataKey="ganhos" name="Ganhos" fill="#54C99A" radius={[6, 6, 0, 0]} />
          <Bar dataKey="gastos" name="Gastos" fill="#FB9079" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
