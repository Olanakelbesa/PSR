"use client";

import { useState, useMemo } from "react";
import {
  Layers,
  Search,
  ChevronDown,
  ChevronUp,
  X,
  CheckCircle2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import type { GrantCallProposalType } from "@/types/grant-call";

interface GrantProposalTracksSectionProps {
  proposalTypes: GrantCallProposalType[];
  callId?: string | number;
  isOpen?: boolean;
}

const INITIAL_VISIBLE_COUNT = 8;

export function GrantProposalTracksSection({
  proposalTypes,
}: GrantProposalTracksSectionProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);

  const filteredTypes = useMemo(() => {
    if (!searchQuery.trim()) return proposalTypes;
    const query = searchQuery.toLowerCase().trim();
    return proposalTypes.filter((t) => t.name.toLowerCase().includes(query));
  }, [proposalTypes, searchQuery]);

  const hasMany = proposalTypes.length > INITIAL_VISIBLE_COUNT;
  const isFiltering = searchQuery.trim().length > 0;

  // When filtering or expanded, show all matches; otherwise show initial count
  const visibleTypes =
    isExpanded || isFiltering
      ? filteredTypes
      : filteredTypes.slice(0, INITIAL_VISIBLE_COUNT);

  if (!proposalTypes || proposalTypes.length === 0) return null;

  return (
    <Card className="rounded-2xl border-border/70 shadow-sm overflow-hidden bg-card contain-paint">
      <CardHeader className="pb-4 border-b border-border/40">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                <Layers className="h-5 w-5 text-primary" />
                Available Proposal Tracks
              </CardTitle>
              <Badge
                variant="secondary"
                className="bg-primary/10 text-primary font-bold text-xs px-2 py-0.5"
              >
                {proposalTypes.length} {proposalTypes.length === 1 ? "Track" : "Tracks"}
              </Badge>
            </div>
            <CardDescription className="text-xs">
              Research proposals must fall under one of the approved thematic tracks
            </CardDescription>
          </div>

          {/* Search Input when there are > 4 tracks */}
          {proposalTypes.length > 4 && (
            <div className="relative w-full sm:w-56">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Filter tracks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-7 h-8 text-xs rounded-xl bg-muted/40 border-border/70"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-5 space-y-4">
        {visibleTypes.length > 0 ? (
          /* Responsive Tag/Tile Grid without numbering or arrows */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {visibleTypes.map((type) => (
              <div
                key={type.id}
                className="flex items-center gap-2.5 p-3 rounded-xl border border-border/70 bg-card hover:border-primary/30 hover:bg-primary/[0.02] transition-colors duration-150"
              >
                <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <Layers className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-foreground leading-snug break-words">
                    {type.name}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-6 text-center text-xs text-muted-foreground bg-muted/20 rounded-xl border border-dashed border-border/60">
            No proposal tracks match &ldquo;{searchQuery}&rdquo;.
          </div>
        )}

        {/* Expand / Collapse Button if many items and not currently filtering */}
        {hasMany && !isFiltering && (
          <div className="pt-2 flex justify-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="rounded-xl text-xs font-medium gap-1.5 h-8 border-border/70"
            >
              {isExpanded ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  Show Less
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  View All {proposalTypes.length} Tracks
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
