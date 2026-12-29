import { Check, ChevronsUpDown, Globe } from "lucide-react";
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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { COUNTRIES } from "@/lib/countries";
import { FieldShell } from "./fields";

export function CountryField({
  id,
  label = "Country",
  value,
  onChange,
  error,
  disabled = false,
}: {
  id: string;
  label?: string;
  value: string;
  onChange: (country: string) => void;
  error?: string | undefined;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <FieldShell
      id={id}
      label={label}
      hint="Search and select your country or territory."
      error={error}
    >
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-controls={`${id}-list`}
            aria-invalid={Boolean(error)}
            aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
            disabled={disabled}
            className="h-12 w-full min-w-0 justify-between bg-background text-base font-normal"
          >
            <span className="flex min-w-0 items-center gap-2">
              <Globe aria-hidden="true" className="shrink-0 text-teal-deep" />
              <span className={`truncate ${value ? "" : "text-muted-foreground"}`}>
                {value || "Select country"}
              </span>
            </span>
            <ChevronsUpDown aria-hidden="true" className="shrink-0 text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[var(--radix-popover-trigger-width)] max-w-[calc(100vw-2rem)] p-0"
        >
          <Command>
            <CommandInput
              aria-label="Search countries"
              placeholder="Search countries…"
              className="h-12 text-base"
            />
            <CommandList id={`${id}-list`}>
              <CommandEmpty>No countries found. Try another name.</CommandEmpty>
              <CommandGroup>
                {COUNTRIES.map((country) => (
                  <CommandItem
                    key={country.code}
                    value={country.name}
                    keywords={[country.code]}
                    onSelect={() => {
                      onChange(country.name);
                      setOpen(false);
                    }}
                    className="min-h-11 px-3 text-base"
                  >
                    <span className="flex-1">{country.name}</span>
                    {value === country.name ? (
                      <Check aria-hidden="true" className="text-teal-deep" />
                    ) : null}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </FieldShell>
  );
}
