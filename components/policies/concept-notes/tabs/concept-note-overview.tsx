"use client";

import { useMemo } from "react";
import {
  FileText,
  Tag,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { countWords } from "@/lib/utils/word-count";

interface ConceptNoteOverviewProps {
  note: any;
  setViewingFile?: (file: any) => void;
  isReviewMode?: boolean;
}

export function ConceptNoteOverview({
  note,
  isReviewMode,
}: ConceptNoteOverviewProps) {
  const summary = note.overview?.executiveSummary ?? note.background ?? "";
  const strategicObjectives =
    note.strategicObjectives ?? note.strategic_objectives ?? [];

  const currentStatus = (
    note.currentStatus?.status ||
    note.status?.name ||
    note.status ||
    ""
  )
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  const isRevisionRequired = currentStatus === "revision_required";
  const isNotAccepted =
    currentStatus === "not_accepted" || currentStatus === "rejected";
  const rejectionFeedback =
    note.rejectionReason ||
    note.screeningDecisionRemarks ||
    note.remarks ||
    null;

  const summaryWordCount = useMemo(() => countWords(summary), [summary]);

  return (
    <div className="space-y-6">
      {/* Rejection / Revision Required Alert Banner */}
      {(isRevisionRequired || isNotAccepted) && rejectionFeedback && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5 text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200 shadow-2xs">
          <div className="flex items-center gap-2.5 font-bold text-sm">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            <span>Reviewer Feedback & Rationale</span>
          </div>
          <p className="mt-2.5 text-xs italic leading-relaxed pl-6 border-l-2 border-rose-400">
            &ldquo;{rejectionFeedback}&rdquo;
          </p>
          {isRevisionRequired && (
            <p className="mt-3 text-[11px] text-rose-700/90 dark:text-rose-300/90 font-medium">
              Please review the feedback above, update your concept note, and resubmit for review.
            </p>
          )}
        </div>
      )}

      {/* Executive Summary Card (Clean without nested inner borders) */}
      <Card className="shadow-xs border-border/60 overflow-hidden">
        <CardHeader className="border-b bg-muted/30 py-3.5 px-6 flex flex-row items-center justify-between gap-4">
          <CardTitle className="text-sm font-bold flex items-center gap-2 text-foreground">
            <FileText className="h-4 w-4 text-primary" />
            Executive Summary
          </CardTitle>
          {summaryWordCount > 0 && (
            <Badge variant="outline" className="text-[11px] font-semibold px-2.5 py-0.5 bg-background border-border/60">
              {summaryWordCount} {summaryWordCount === 1 ? "word" : "words"}
            </Badge>
          )}
        </CardHeader>
        <CardContent className="p-6 sm:p-8">
          {summary ? (
            summary.includes("<") && summary.includes(">") ? (
              <div
                className="prose prose-sm dark:prose-invert max-w-none w-full text-foreground/90 leading-relaxed break-words space-y-4"
                dangerouslySetInnerHTML={{ __html: summary }}
              />
            ) : (
              <div className="space-y-4 text-sm text-foreground/90 leading-relaxed break-words">
                {summary
                  .replace(/\r\n/g, "\n")
                  .replace(/\r/g, "\n")
                  .split(/\n{2,}/)
                  .map((para: string) => para.replace(/\n+/g, " ").trim())
                  .filter(Boolean)
                  .map((para: string, idx: number) => (
                    <p
                      key={idx}
                      className="leading-relaxed text-sm text-foreground/90 text-justify sm:text-left break-words"
                    >
                      {para}
                    </p>
                  ))}
              </div>
            )
          ) : (
            <p className="text-muted-foreground text-xs italic">
              No executive summary provided for this concept note.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Strategic Objectives (Full Width & Responsive) */}
      <Card className="shadow-xs border-border/60 overflow-hidden">
        <CardHeader className="border-b bg-muted/30 py-3.5 px-6 flex flex-row items-center justify-between gap-4">
          <CardTitle className="text-sm font-bold flex items-center gap-2 text-foreground">
            <Tag className="h-4 w-4 text-primary" />
            Strategic Objectives
          </CardTitle>
          {strategicObjectives.length > 0 && (
            <Badge variant="outline" className="text-[11px] font-semibold px-2.5 py-0.5 bg-background border-border/60">
              {strategicObjectives.length} {strategicObjectives.length === 1 ? "Objective" : "Objectives"}
            </Badge>
          )}
        </CardHeader>
        <CardContent className="p-5 sm:p-6">
          {strategicObjectives.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {strategicObjectives.map((objective: any, idx: number) => {
                const title =
                  objective.name ??
                  objective.title ??
                  objective.description ??
                  String(objective.id ?? `Objective ${idx + 1}`);

                return (
                  <div
                    key={String(objective.id ?? idx)}
                    className="flex items-start gap-3 p-3.5 rounded-xl border border-border/50 bg-card hover:bg-muted/30 transition-colors shadow-2xs"
                  >
                    <div className="h-6 w-6 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-foreground leading-snug break-words">
                        {title}
                      </p>
                      {objective.code && (
                        <span className="text-[10px] font-mono text-muted-foreground mt-1 block">
                          Code: {objective.code}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center border border-dashed rounded-xl bg-muted/10">
              <Tag className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
              <p className="text-xs font-semibold text-foreground">No Strategic Objectives Linked</p>
              <p className="text-[11px] text-muted-foreground mt-0.5 max-w-xs mx-auto">
                No strategic objectives were linked to this concept note during creation.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
