import Image from "next/image";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  className?: string;
  variant?: "surface" | "on-dark";
};

export function BrandLogo({ className, variant = "surface" }: BrandLogoProps) {
  const imageClassName = cn("block h-auto", className);

  if (variant === "on-dark") {
    return (
      <Image
        src="/assets/tk-agendamentos-horizontal.svg"
        alt="TK Agendamentos"
        width={656}
        height={118}
        className={imageClassName}
        priority
      />
    );
  }

  return (
    <>
      <Image
        src="/assets/tk-agendamentos-horizontal-texto-escuro.svg"
        alt="TK Agendamentos"
        width={656}
        height={118}
        className={cn(imageClassName, "dark:hidden")}
      />
      <Image
        src="/assets/tk-agendamentos-horizontal.svg"
        alt="TK Agendamentos"
        width={656}
        height={118}
        className={cn(imageClassName, "hidden dark:block")}
      />
    </>
  );
}
