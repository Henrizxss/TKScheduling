"use client";

import { useState, type InputHTMLAttributes } from "react";
import { mascaraMoeda, mascaraPlaca, mascaraTelefone } from "@/lib/input-masks";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "defaultValue" | "onChange" | "value"> & {
  mascara: "moeda" | "placa" | "telefone";
  defaultValue?: string;
  value?: string;
  onValueChange?: (valor: string) => void;
};

export function InputMascarado({ mascara, defaultValue = "", value, onValueChange, ...props }: Props) {
  const aplicarMascara = mascara === "moeda" ? mascaraMoeda : mascara === "placa" ? mascaraPlaca : mascaraTelefone;
  const [interno, setInterno] = useState(() => aplicarMascara(defaultValue));
  const atual = value === undefined ? interno : aplicarMascara(value);

  return (
    <input
      {...props}
      value={atual}
      onChange={(event) => {
        const formatado = aplicarMascara(event.currentTarget.value);
        if (value === undefined) setInterno(formatado);
        onValueChange?.(formatado);
      }}
    />
  );
}
