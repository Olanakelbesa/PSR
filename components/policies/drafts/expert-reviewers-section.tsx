"use client";

import { useState, useMemo } from "react";
import { ChevronDown, CheckCircle2, Clock, Users, ShieldCheck } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar as AvatarUI, AvatarFallback as AvatarFallbackUI } from "@/components/ui/avatar";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

interface Reviewer {
  id: string;
  version: string;
  isLatestVersion?: boolean;
  versionOrder?: number;
  reviewer: {
    id: string;
    firstName: string;
    lastName: string;
    position: string;
    institution?: string;
  };
  status: "completed" | "pending";
  score: number | null;
  comments?: string;
  decision?: string;
  createdAt?: string;
  checklist?: any[];
  isPSRManager?: boolean;
}

interface ExpertReviewersSectionProps {
  reviews: Reviewer[];
  totalCount?: number;
}

export function ExpertReviewersSection({ reviews, totalCount }: ExpertReviewersSectionProps) {
  const [expandedVersions, setExpandedVersions] = useState<Set<string>>(new Set());

  const expertReviews = useMemo(() => {
    return (reviews || []).filter((rev) => !rev.isPSRManager);
  }, [reviews]);

  const groupedReviewsByVersion = useMemo(() => {
    if (!expertReviews || expertReviews.length === 0) return [];

    // Group reviews by version
    const grouped: Record<string, Reviewer[]> = {};
    expertReviews.forEach((rev) => {
      const version = rev.version || "v1.0.0";
      if (!grouped[version]) {
        grouped[version] = [];
      }
      grouped[version].push(rev);
    });

    // Sort versions in descending order (latest first)
    const sortedVersions = Object.keys(grouped).sort((a, b) => {
      const aNum = parseFloat(a.replace(/[^0-9.]/g, ""));
      const bNum = parseFloat(b.replace(/[^0-9.]/g, ""));
      return bNum - aNum;
    });

    return sortedVersions.map((version) => {
      const versionReviews = grouped[version];
      // Only calculate average from completed/graded reviews
      const completedReviews = versionReviews.filter((rev) => rev.status === "completed" && rev.score !== null);
      const averageScore = completedReviews.length > 0
        ? Math.round(completedReviews.reduce((sum: number, rev) => sum + (rev.score || 0), 0) / completedReviews.length)
        : null;

      return {
        version,
        reviews: versionReviews,
        isLatest: versionReviews.some((rev) => rev.isLatestVersion),
        averageScore,
        completedCount: completedReviews.length,
        pendingCount: versionReviews.filter((rev) => rev.status === "pending").length,
      };
    });
  }, [reviews]);

  // Auto-expand latest version on load
  useMemo(() => {
    if (groupedReviewsByVersion.length > 0 && expandedVersions.size === 0) {
      const latestVersion = groupedReviewsByVersion[0]?.version;
      if (latestVersion) {
        setExpandedVersions(new Set([latestVersion]));
      }
    }
  }, [groupedReviewsByVersion, expandedVersions.size]);

  const handleVersionToggle = (version: string, isOpen: boolean) => {
    const newExpanded = new Set<string>();
    if (isOpen) {
      newExpanded.add(version);
    }
    setExpandedVersions(newExpanded);
  };

  return (
    <Card className="shadow-xs border-border/60 overflow-hidden">
      <CardHeader className="py-3.5 px-5 border-b bg-muted/30 flex flex-row items-center justify-between">
        <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
          <Users className="h-3.5 w-3.5 text-primary" />
          <span>Expert Evaluations</span>
        </CardTitle>
        {expertReviews.length > 0 && (
          <Badge variant="outline" className="text-[10px] font-bold">
            {expertReviews.filter((r) => r.status === "completed").length}/{expertReviews.length} Graded
          </Badge>
        )}
      </CardHeader>
      <CardContent className="p-4 space-y-3">
        {expertReviews.length === 0 ? (
          <div className="text-center py-6 border border-dashed rounded-xl bg-muted/20 space-y-1.5">
            <Users className="h-6 w-6 text-muted-foreground/40 mx-auto" />
            <p className="text-xs font-semibold text-foreground">No Experts Assigned</p>
            <p className="text-[11px] text-muted-foreground">
              Expert evaluations will appear here once assigned and submitted.
            </p>
          </div>
        ) : (
          groupedReviewsByVersion.map((versionGroup) => (
            <Collapsible
              key={versionGroup.version}
              open={expandedVersions.has(versionGroup.version)}
              onOpenChange={(isOpen) => handleVersionToggle(versionGroup.version, isOpen)}
              className="space-y-2"
            >
              <CollapsibleTrigger asChild>
                <button className="w-full text-left hover:bg-muted/60 transition-colors p-3 rounded-xl border border-border/60 bg-muted/30 cursor-pointer">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0">
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 text-muted-foreground transition-transform flex-shrink-0",
                          expandedVersions.has(versionGroup.version) && "rotate-180",
                        )}
                      />
                      <span className="font-bold text-xs font-mono">{versionGroup.version}</span>
                      {versionGroup.isLatest && (
                        <Badge variant="secondary" className="text-[9px] font-bold bg-primary/10 text-primary">
                          Latest
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      {versionGroup.averageScore !== null && versionGroup.completedCount > 0 ? (
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-bold font-mono",
                            versionGroup.averageScore >= 75
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
                              : "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300",
                          )}
                        >
                          Avg: {versionGroup.averageScore}%
                        </Badge>
                      ) : (
                        <span className="text-[11px] text-muted-foreground font-medium">
                          {versionGroup.pendingCount} pending
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-2 pt-1">
                {versionGroup.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="flex items-center justify-between gap-2 p-2.5 bg-card rounded-xl border border-border/50 shadow-2xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <AvatarUI className="h-8 w-8 shrink-0 border ring-1 ring-border/40">
                        <AvatarFallbackUI className="text-[10px] font-bold bg-primary/10 text-primary">
                          {rev.reviewer.firstName[0]}
                          {rev.reviewer.lastName[0]}
                        </AvatarFallbackUI>
                      </AvatarUI>
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="text-xs font-bold truncate text-foreground">
                          {rev.reviewer.firstName} {rev.reviewer.lastName}
                        </span>
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                          {rev.status === "completed" ? (
                            <>
                              <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" />
                              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Graded</span>
                            </>
                          ) : (
                            <>
                              <Clock className="h-3 w-3 text-amber-500 shrink-0" />
                              <span className="text-amber-700 dark:text-amber-400 font-medium">Pending</span>
                            </>
                          )}
                        </span>
                      </div>
                    </div>
                    {rev.score !== null && (
                      <Badge
                        variant="outline"
                        className={cn(
                          "font-mono font-bold text-xs shrink-0 px-2 py-0.5",
                          rev.score >= 75
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300",
                        )}
                      >
                        {rev.score}%
                      </Badge>
                    )}
                  </div>
                ))}
              </CollapsibleContent>
            </Collapsible>
          ))
        )}
      </CardContent>
    </Card>
  );
}
