import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

interface MobileErrorCounterProps {
  label: string;
  value: number;
  disabled?: boolean;
  min?: number;
  max?: number;
  parseValue?: (rawValue: string) => number;
  onChange: (value: number) => void;
}

export function MobileErrorCounter({
  label,
  value,
  disabled = false,
  min = 0,
  max,
  parseValue,
  onChange,
}: MobileErrorCounterProps) {
  const updateValue = (nextValue: number) => {
    onChange(Math.max(min, nextValue));
  };

  const handleInputChange = (rawValue: string) => {
    const parsedValue = parseValue
      ? parseValue(rawValue)
      : Number.parseInt(rawValue, 10) || 0;
    updateValue(parsedValue);
  };

  return (
    <div className="min-w-0">
      <input
        type="number"
        min={min}
        max={max}
        step={1}
        value={value}
        disabled={disabled}
        aria-label={label}
        onChange={(event) => handleInputChange(event.target.value)}
        className="field-input hidden min-w-0 sm:block"
      />
      <div className="flex h-11 min-w-0 items-stretch overflow-hidden rounded-md border border-input bg-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 sm:hidden">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Kurangi ${label}`}
          title={`Kurangi ${label}`}
          disabled={disabled || value <= min}
          onClick={() => updateValue(value - 1)}
          className="h-full w-11 shrink-0 rounded-none border-r border-border px-0"
        >
          <Minus className="h-5 w-5" />
        </Button>
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={value}
          disabled={disabled}
          aria-label={`${label}, jumlah kesalahan`}
          onChange={(event) => handleInputChange(event.target.value)}
          className="h-full min-w-0 flex-1 border-0 bg-transparent px-1 text-center text-xl font-bold tabular-nums text-foreground outline-none focus:ring-0 focus:ring-offset-0 disabled:opacity-60"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Tambah ${label}`}
          title={`Tambah ${label}`}
          disabled={disabled || (max !== undefined && value >= max)}
          onClick={() => updateValue(value + 1)}
          className="h-full w-11 shrink-0 rounded-none border-l border-border px-0"
        >
          <Plus className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}