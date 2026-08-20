"use client";

import React, { useEffect, useRef, useCallback } from "react";
import { useFormContext } from "react-hook-form";
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Target, X } from "lucide-react";
import type { ProposalFormInput } from "@/lib/validators/proposal.schema";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { useThematicAreas } from "@/lib/queries/thematic-area";
import { useSubThematicAreas } from "@/lib/queries/sub-thematic-area";
import { useProposalResponse } from "@/lib/queries/proposals";
import type { Theme, SubThematicArea } from "@/types/thematic-area";

interface ProjectInformationSectionProps {
  proposalId?: string;
}

export function ProjectInformationSection({ proposalId }: ProjectInformationSectionProps = {}) {
  const form = useFormContext<ProposalFormInput>();

  // Fetch full proposal response if in edit mode (to get thematic area name from response)
  const { data: proposalResponse } = useProposalResponse(proposalId || "");

  // Get thematic area name from proposal response (for fallback when API fails)
  const thematicAreaNameFromProposal =
    proposalResponse?.data?.thematic_area?.name;

  // Fetch thematic areas - handle 403 gracefully (optional for edit mode)
  const {
    data: thematicAreasData,
    isLoading: isLoadingThematicAreas,
    isError: isThematicAreasError,
  } = useThematicAreas();

  // Get thematic areas from form value (comes from proposal response in edit mode)
  const thematicAreasValue = form.watch("thematicAreas");
  const thematicAreaId = Array.isArray(thematicAreasValue)
    ? thematicAreasValue[0]
    : form.watch("thematicArea");
  const subThematicAreaId = form.watch("subThematicArea");

  // Fetch sub thematic areas filtered by selected thematic area
  const { data: subThematicAreasData, isLoading: isLoadingSubThematicAreas } =
    useSubThematicAreas({
      thematic_area: thematicAreaId ? Number(thematicAreaId) : undefined,
      // Sub-thematic areas are bounded per thematic area — 200 is a safe cap.
      limit: 200,
    });

  // Wrapper hook for sub thematic areas options (filtered by thematic area)
  const useSubThematicAreasOptions = useCallback(
    (params?: { search?: string }) => {
      const allData = subThematicAreasData?.data || [];

      // Apply frontend search filter
      const filteredData =
        params?.search && params.search.trim()
          ? allData.filter((subTheme) =>
              subTheme.name
                .toLowerCase()
                .includes(params.search!.toLowerCase()),
            )
          : allData;

      return {
        data: filteredData,
        isLoading: isLoadingSubThematicAreas,
        isError: false,
      };
    },
    [subThematicAreasData, isLoadingSubThematicAreas],
  );

  // Wrapper hook with frontend filtering for SearchableSelect
  // If API fails (403), create a fallback option from proposal data
  const useThematicAreasOptions = useCallback(
    (params?: { search?: string }) => {
      const allData = thematicAreasData?.data || [];

      // If API failed but we have a value from proposal, create a fallback option
      let dataToUse = allData;
      if (isThematicAreasError && thematicAreaId) {
        // In edit mode with 403, use the name from proposal response
        const fallbackName = thematicAreaNameFromProposal || "Thematic Area";
        dataToUse = [
          {
            id: Number(thematicAreaId),
            name: fallbackName,
            description: "",
          },
        ];
      }

      // Apply frontend search filter
      const filteredData =
        params?.search && params.search.trim()
          ? dataToUse.filter((theme) =>
              theme.name.toLowerCase().includes(params.search!.toLowerCase()),
            )
          : dataToUse;

      return {
        data: filteredData,
        isLoading: isLoadingThematicAreas && !isThematicAreasError,
        isError: isThematicAreasError,
      };
    },
    [
      thematicAreasData,
      isLoadingThematicAreas,
      isThematicAreasError,
      thematicAreaId,
      thematicAreaNameFromProposal,
    ],
  );

  // FIX: Explicitly set value AFTER options load (for edit mode)
  // Use refs to track if we've already processed values to prevent infinite loops
  const hasProcessedThematicAreaRef = React.useRef(false);
  const thematicAreasLengthRef = React.useRef(0);

  useEffect(() => {
    const thematicAreas = thematicAreasData?.data || [];
    const currentLength = thematicAreas.length;
    const lengthChanged = currentLength !== thematicAreasLengthRef.current;

    // Only process if we have thematic areas and length changed (meaning new data loaded)
    if (
      currentLength > 0 &&
      lengthChanged &&
      !hasProcessedThematicAreaRef.current
    ) {
      const currentValues = form.getValues("thematicAreas");
      const currentValue = Array.isArray(currentValues)
        ? currentValues[0]
        : form.getValues("thematicArea");
      if (currentValue) {
        // Check if value exists in options
        const option = thematicAreas.find(
          (theme) => String(theme.id) === currentValue,
        );
        if (option) {
          // Mark as processed first to prevent loops
          hasProcessedThematicAreaRef.current = true;
          thematicAreasLengthRef.current = currentLength;

          // Use requestAnimationFrame to avoid state update during render
          requestAnimationFrame(() => {
            form.setValue("thematicArea", currentValue, {
              shouldValidate: false,
              shouldDirty: false,
              shouldTouch: false,
            });
            form.setValue("thematicAreas", [currentValue], {
              shouldValidate: false,
              shouldDirty: false,
              shouldTouch: false,
            });
          });
        }
      }
    }

    // Update length ref even if we didn't process
    if (lengthChanged) {
      thematicAreasLengthRef.current = currentLength;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thematicAreasData?.data?.length]);

  return (
    <Card className="border-2 transition-all duration-300 hover:shadow-lg hover:border-primary/20">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-linear-to-br from-primary/20 to-primary/10 text-primary shadow-sm">
            <Target className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <CardTitle className="text-xl font-semibold">
              Project Information
            </CardTitle>
            <CardDescription className="mt-1">
              Select the thematic area for your project
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          <FormField
            control={form.control}
            name="thematicAreas"
            render={({ field, fieldState }) => {
              const selectedValues = Array.isArray(field.value)
                ? (field.value as string[])
                : field.value
                  ? [String(field.value)]
                  : [];

              return (
                <FormItem className="space-y-2">
                  <div className="space-y-1">
                    <FormLabel className="text-sm font-semibold">Thematic Areas *</FormLabel>
                    <p className="text-xs text-muted-foreground">
                      Select one or more research thematic areas relevant to your project.
                    </p>
                  </div>
                  <FormControl>
                    <SearchableSelect<Theme>
                      key={`thematic-area-select-${thematicAreasData?.data?.length || 0}`}
                      value=""
                      onValueChange={(value) => {
                        if (!value) return;
                        if (selectedValues.includes(value)) return;
                        const nextValues = [...selectedValues, value];
                        field.onChange(nextValues);
                        form.setValue("thematicArea", nextValues[0] || "");
                      }}
                      useQueryHook={useThematicAreasOptions}
                      getOptionValue={(theme) => String(theme.id)}
                      getOptionLabel={(theme) => theme.name}
                      placeholder="Search and add thematic areas..."
                      searchPlaceholder="Search thematic areas..."
                      emptyMessage={
                        isThematicAreasError
                          ? "Using value from proposal"
                          : "No thematic areas available"
                      }
                      noResultsMessage="No thematic areas found"
                      loadingMessage="Loading thematic areas..."
                      limit={50}
                      excludeValues={selectedValues}
                      error={!!fieldState.error}
                      triggerClassName={cn(
                        "h-11",
                        fieldState.error &&
                          "border-destructive focus:border-destructive focus:ring-destructive",
                      )}
                    />
                  </FormControl>
                  {selectedValues.length > 0 ? (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {selectedValues.map((value: string) => {
                        const label =
                          thematicAreasData?.data?.find(
                            (theme) => String(theme.id) === String(value),
                          )?.name || value;

                        return (
                          <Badge
                            key={value}
                            variant="secondary"
                            className="gap-2 py-1.5 px-3 text-xs bg-primary/10 text-primary border border-primary/25 hover:bg-primary/15 transition-all shadow-2xs"
                          >
                            <span className="font-medium">{label}</span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-4 w-4 shrink-0 rounded-full p-0 text-primary/70 hover:text-primary hover:bg-primary/20 transition-colors"
                              onClick={() => {
                                const nextValues = selectedValues.filter(
                                  (item) => item !== value,
                                );
                                field.onChange(nextValues);
                                form.setValue(
                                  "thematicArea",
                                  nextValues[0] || "",
                                );
                                if (nextValues.length === 0) {
                                  form.setValue("subThematicArea", undefined);
                                }
                              }}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </Badge>
                        );
                      })}
                    </div>
                  ) : null}
                  <FormMessage />
                </FormItem>
              );
            }}
          />

          <Separator className="bg-border/60" />

          <FormField
            control={form.control}
            name="subThematicArea"
            render={({ field, fieldState }) => (
              <FormItem className="space-y-2">
                <div className="space-y-1">
                  <FormLabel className="text-sm font-semibold">Sub Thematic Area</FormLabel>
                  <p className="text-xs text-muted-foreground">
                    Optional specialization topic belonging to the selected thematic area.
                  </p>
                </div>
                <FormControl>
                  <SearchableSelect<SubThematicArea>
                    key={`sub-thematic-area-${thematicAreaId || ""}`}
                    value={field.value ? String(field.value) : ""}
                    onValueChange={(value) => {
                      field.onChange(value === "" ? undefined : value);
                    }}
                    useQueryHook={useSubThematicAreasOptions}
                    getOptionValue={(subTheme) => String(subTheme.id)}
                    getOptionLabel={(subTheme) => subTheme.name}
                    placeholder={
                      thematicAreaId
                        ? "Select a sub thematic area (optional)"
                        : "Select thematic area first"
                    }
                    searchPlaceholder="Search sub thematic areas..."
                    emptyMessage={
                      thematicAreaId
                        ? "No sub thematic areas available"
                        : "Select thematic area first"
                    }
                    noResultsMessage="No sub thematic areas found"
                    loadingMessage="Loading sub thematic areas..."
                    limit={50}
                    disabled={!thematicAreaId}
                    error={!!fieldState.error}
                    triggerClassName={cn(
                      "h-11",
                      fieldState.error &&
                        "border-destructive focus:border-destructive focus:ring-destructive",
                    )}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </CardContent>
    </Card>
  );
}
