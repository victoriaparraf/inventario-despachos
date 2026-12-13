"use client";

import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { Producto } from "@/lib/tipos";
import { cn } from "@/lib/utils";

/**
 * Selector de producto con búsqueda (combobox). Reemplaza al <select>: con
 * muchos productos, escribir parte del código o del nombre filtra la lista.
 *
 * Es Popover + Command de shadcn/ui: Command (cmdk) filtra y permite moverse con
 * las flechas y elegir con Enter; Popover (Radix) maneja el foco y Esc. El botón
 * lleva role="combobox" y aria-expanded para los lectores de pantalla.
 */
export function SelectorProducto({
  id,
  productos,
  valor,
  onCambiar,
  ocupados,
  invalido = false,
  descripcionId,
}: {
  id: string;
  productos: Producto[];
  /** id del producto elegido, o "" si todavía no se eligió. */
  valor: string;
  onCambiar: (productoId: string) => void;
  /** Productos ya usados en otros renglones: se ven, pero no se pueden elegir (D-12). */
  ocupados: Set<string>;
  invalido?: boolean;
  /** id del mensaje de error, para enlazarlo con aria-describedby. */
  descripcionId?: string;
}) {
  const [abierto, setAbierto] = useState(false);
  const elegido = productos.find((p) => p.id === valor);

  return (
    <Popover open={abierto} onOpenChange={setAbierto}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={abierto}
          aria-invalid={invalido || undefined}
          aria-describedby={descripcionId}
          className="h-9 w-full justify-between font-normal"
        >
          <span className={cn("truncate", !elegido && "text-muted-foreground")}>
            {elegido
              ? `${elegido.codigo} · ${elegido.nombre}`
              : "Elige un producto…"}
          </span>
          <ChevronsUpDownIcon
            className="text-muted-foreground"
            aria-hidden="true"
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-(--radix-popover-trigger-width) min-w-72 p-0"
        align="start"
      >
        <Command>
          <CommandInput placeholder="Buscar por código o nombre…" />
          <CommandList>
            <CommandEmpty>Ningún producto coincide.</CommandEmpty>
            <CommandGroup>
              {productos.map((p) => (
                <CommandItem
                  key={p.id}
                  // cmdk filtra por este texto: código y nombre juntos.
                  value={`${p.codigo} ${p.nombre}`}
                  disabled={ocupados.has(p.id) && p.id !== valor}
                  onSelect={() => {
                    onCambiar(p.id);
                    setAbierto(false);
                  }}
                >
                  <CheckIcon
                    className={cn(p.id === valor ? "opacity-100" : "opacity-0")}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium">{p.codigo}</span> · {p.nombre}
                  </span>
                  <span
                    className={cn(
                      "ml-2 text-xs tabular-nums",
                      p.disponible === 0
                        ? "text-red-600 dark:text-red-400"
                        : "text-muted-foreground",
                    )}
                  >
                    {ocupados.has(p.id) && p.id !== valor
                      ? "ya agregado"
                      : `disp. ${p.disponible}`}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
