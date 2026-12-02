"use client";

import { useState, useMemo } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import {
  ChevronDown,
  X,
  Check,
  CheckCheck,
  Search,
  Plus,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useStrategicObjectives } from "@/lib/queries/strategic-objective";
import type { ConceptNoteFormData } from "@/lib/validations";
import { cn } from "@/lib/utils";

type StrategicObjectiveOption = {
  id: string;
  name: string;
};

export function StrategicObjectivesField() {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const form = useFormContext<ConceptNoteFormData>();

  const selectedStrategicObjectives =
    (useWatch({
      control: form.control,
      name: "strategicObjectives",
      defaultValue: [],
    }) as Array<string | number>) ?? [];

  const { data: strategicObjectivesData = [], isLoading } = useStrategicObjectives({
    limit: 200,
  });

  const strategicOptions: StrategicObjectiveOption[] = useMemo(
    () =>
      strategicObjectivesData.map((objective) => ({
        id: String(objective.id),
        name: objective.name,
      })),
    [strategicObjectivesData],
  );

  // Available options that have NOT been selected yet
  const availableOptions = useMemo(
    () =>
      strategicOptions.filter(
        (option) =>
          !selectedStrategicObjectives.some(
            (selected) => String(selected) === String(option.id),
          ),
      ),
    [strategicOptions, selectedStrategicObjectives],
  );

  // Filtered by active search
  const filteredAvailableOptions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return availableOptions;
    return availableOptions.filter((opt) =>
      opt.name.toLowerCase().includes(query),
    );
  }, [availableOptions, searchQuery]);

  const handleSelectOne = (optionId: string, onChange: (val: any) => void) => {
    if (
      selectedStrategicObjectives.some(
        (selected) => String(selected) === String(optionId),
      )
    ) {
      return;
    }
    onChange([...selectedStrategicObjectives, optionId]);
    // Keeps dropdown open so user can pick multiple options continuously!
  };

  const handleSelectAllFiltered = (onChange: (val: any) => void) => {
    const newIds = filteredAvailableOptions.map((opt) => opt.id);
    const merged = Array.from(
      new Set([
        ...selectedStrategicObjectives.map(String),
        ...newIds,
      ]),
    );
    onChange(merged);
  };

  const handleRemoveOne = (
    optionId: string | number,
    onChange: (val: any) => void,
  ) => {
    onChange(
      selectedStrategicObjectives.filter(
        (item) => String(item) !== String(optionId),
      ),
    );
  };

  const handleClearAll = (onChange: (val: any) => void) => {
    onChange([]);
  };

  const isAllSelected =
    strategicOptions.length > 0 && availableOptions.length === 0;

  return (
    <FormField
      control={form.control}
      name="strategicObjectives"
      render={({ field }) => (
        <FormItem className="space-y-2">
          <div className="flex items-center justify-between">
            <FormLabel className="text-sm font-semibold">
              Strategic Objectives <span className="text-destructive">*</span>
            </FormLabel>
            {selectedStrategicObjectives.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleClearAll(field.onChange)}
                className="h-6 px-2 text-xs text-muted-foreground hover:text-destructive"
              >
                Clear all ({selectedStrategicObjectives.length})
              </Button>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            Select one or multiple strategic objectives aligned with this concept note.
          </p>

          <FormControl>
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  role="combobox"
                  aria-expanded={open}
                  disabled={isAllSelected}
                  className={cn(
                    "h-auto min-h-11 w-full justify-between font-normal text-left shadow-xs transition-colors py-2.5 px-3.5 rounded-xl border-border/80 bg-card",
                    selectedStrategicObjectives.length === 0 &&
                      "text-muted-foreground",
                  )}
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="truncate text-xs sm:text-sm font-medium">
                      {isAllSelected
                        ? "All strategic objectives selected"
                        : selectedStrategicObjectives.length > 0
                          ? `${selectedStrategicObjectives.length} objective${selectedStrategicObjectives.length > 1 ? "s" : ""} selected — click to add more`
                          : "Select strategic objectives..."}
                    </span>
                    {selectedStrategicObjectives.length > 0 && (
                      <Badge
                        variant="secondary"
                        className="bg-primary/10 text-primary border-primary/20 text-[10px] font-bold px-1.5 py-0.5 rounded-md"
                      >
                        {selectedStrategicObjectives.length}
                      </Badge>
                    )}
                  </div>
                  <ChevronDown className="ml-2.5 h-4 w-4 shrink-0 opacity-50 my-auto" />
                </Button>
              </PopoverTrigger>

              <PopoverContent
                align="start"
                className="w-[var(--radix-popover-trigger-width)] min-w-[320px] max-w-[calc(100vw-2rem)] sm:max-w-2xl p-0 shadow-2xl z-50 rounded-2xl overflow-hidden border border-border/80 bg-popover"
              >
                <Command shouldFilter={false} className="max-h-[400px] flex flex-col">
                  {/* Search Bar */}
                  <div className="border-b border-border/60">
                    <CommandInput
                      placeholder="Search strategic objectives..."
                      value={searchQuery}
                      onValueChange={setSearchQuery}
                      className="h-10 text-xs sm:text-sm"
                    />
                  </div>

                  {/* Multi-Select Toolbar Action */}
                  {filteredAvailableOptions.length > 1 && (
                    <div className="flex items-center justify-between px-3 py-2 bg-muted/40 border-b border-border/40 text-xs">
                      <span className="text-muted-foreground text-[11px]">
                        {filteredAvailableOptions.length} available to select
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSelectAllFiltered(field.onChange)}
                        className="h-7 px-2 text-xs font-semibold text-primary hover:bg-primary/10 rounded-lg gap-1.5"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Select All ({filteredAvailableOptions.length})
                      </Button>
                    </div>
                  )}

                  {/* Options List */}
                  <CommandList className="max-h-[260px] overflow-y-auto p-1.5 space-y-1">
                    {isLoading ? (
                      <div className="p-4 text-center text-xs text-muted-foreground">
                        Loading strategic objectives...
                      </div>
                    ) : availableOptions.length === 0 ? (
                      <CommandEmpty className="p-5 text-center text-xs text-muted-foreground">
                        All available strategic objectives have been selected.
                      </CommandEmpty>
                    ) : filteredAvailableOptions.length === 0 ? (
                      <CommandEmpty className="p-5 text-center text-xs text-muted-foreground">
                        No strategic objectives matching &quot;{searchQuery}&quot;
                      </CommandEmpty>
                    ) : (
                      <CommandGroup>
                        {filteredAvailableOptions.map((option) => (
                          <CommandItem
                            key={option.id}
                            value={`${option.id} ${option.name}`}
                            onSelect={() =>
                              handleSelectOne(option.id, field.onChange)
                            }
                            className="flex items-start justify-between cursor-pointer px-3 py-2.5 text-xs sm:text-sm rounded-xl hover:bg-accent/70 transition-colors gap-2"
                          >
                            <span className="leading-snug flex-1 font-medium text-foreground">
                              {option.name}
                            </span>
                            <div className="p-1 rounded-md bg-primary/10 text-primary opacity-80 shrink-0">
                              <Plus className="h-3.5 w-3.5" />
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    )}
                  </CommandList>

                  {/* Popover Footer */}
                  <div className="p-2 border-t border-border/60 bg-muted/30 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-muted-foreground pl-2">
                      {selectedStrategicObjectives.length} selected
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setOpen(false)}
                      className="rounded-xl h-8 px-4 text-xs font-semibold"
                    >
                      Done Selecting
                    </Button>
                  </div>
                </Command>
              </PopoverContent>
            </Popover>
          </FormControl>

          {/* Selected Objectives Chips */}
          {selectedStrategicObjectives.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1.5">
              {selectedStrategicObjectives.map((objectiveId) => {
                const objective = strategicOptions.find(
                  (item) => String(item.id) === String(objectiveId),
                );

                return (
                  <Badge
                    key={String(objectiveId)}
                    variant="secondary"
                    className="gap-1.5 pl-3 pr-1.5 py-1 text-xs font-medium bg-secondary text-secondary-foreground border border-border/70 rounded-lg shadow-2xs hover:border-primary/40 transition-colors"
                  >
                    <span>{objective?.name ?? objectiveId}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-4 w-4 shrink-0 rounded-full p-0 text-muted-foreground hover:text-foreground hover:bg-background/80"
                      onClick={() =>
                        handleRemoveOne(objectiveId, field.onChange)
                      }
                    >
                      <X className="h-3 w-3" />
                      <span className="sr-only">Remove objective</span>
                    </Button>
                  </Badge>
                );
              })}
            </div>
          )}

          <FormMessage />
        </FormItem>
      )}
    />
  );
}