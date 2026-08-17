"use client";

import { FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface DraftOverviewProps {
  executiveSummary: string;
  metadata?: any;
  mode?: "draft" | "repository";
}

function formatParagraphs(text?: string | null): string[] {
  if (!text) return [];
  const clean = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const rawParagraphs = clean.split(/\n{2,}/);
  return rawParagraphs
    .map((para) => para.replace(/\n+/g, " ").trim())
    .filter(Boolean);
}

export function DraftOverview({ executiveSummary, metadata, mode }: DraftOverviewProps) {
  const isRepository = mode === "repository";
  const isDraft = mode === "draft";

  const isHtml = Boolean(
    executiveSummary &&
      executiveSummary.includes("<") &&
      executiveSummary.includes(">")
  );

  return (
    <div className="space-y-6">
      <Card className="shadow-sm border-primary/10">
        <CardHeader className="border-b bg-muted/30 pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" /> {isRepository ? "Policy Description" : "Executive Summary"}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6 p-6 sm:p-8">
          <div className="rounded-xl border border-border/50 bg-slate-50/50 dark:bg-slate-900/20 p-5 sm:p-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300 w-full max-w-none overflow-hidden space-y-4">
            {executiveSummary ? (
              isHtml ? (
                <div
                  className="prose prose-sm dark:prose-invert max-w-none w-full text-slate-700 dark:text-slate-300 leading-relaxed"
                  dangerouslySetInnerHTML={{
                    __html: executiveSummary,
                  }}
                />
              ) : (
                formatParagraphs(executiveSummary).map((para, idx) => (
                  <p
                    key={idx}
                    className="leading-relaxed text-sm text-slate-700 dark:text-slate-300 w-full break-words text-justify sm:text-left"
                  >
                    {para}
                  </p>
                ))
              )
            ) : (
              <p className="text-muted-foreground text-xs italic">
                No summary provided.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {isDraft && metadata && (
        <Card className="shadow-sm border-primary/10">
          <CardHeader className="border-b bg-muted/30 pb-4">
            <CardTitle className="text-base">Draft Details</CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <dl className="grid gap-4 sm:grid-cols-2">
              {[
                { label: "Title", value: metadata.title },
                { label: "Document Type", value: metadata.docTypeName || metadata.type },
                { label: "Organization", value: metadata.organizationName },
                { label: "Concept Note", value: metadata.conceptNoteLabel || metadata.conceptNoteId },
                { label: "Current Status", value: metadata.status },
                { label: "Version", value: metadata.versionNumber },
              ].map((item) => (
                <div key={item.label} className="space-y-1">
                  <dt className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    {item.label}
                  </dt>
                  <dd className="text-sm font-semibold">{item.value || "N/A"}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      )}

      {isRepository && metadata && (
        <>
          <Card className="shadow-sm border-primary/10">
            <CardHeader className="border-b bg-muted/30 pb-4">
              <CardTitle className="text-base">Registry Metadata</CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <dl className="grid gap-4 sm:grid-cols-2">
                {[
                  { label: "Serial Number", value: metadata.serialNumber },
                  { label: "Version Code", value: metadata.versionCode },
                  { label: "Document Type", value: metadata.type },
                  { label: "Source Draft", value: metadata.sourceDraft },
                  { label: "Approval Date", value: metadata.approvalDate },
                  { label: "Effective Date", value: metadata.effectiveDate },
                  { label: "Operational Period", value: metadata.operationalPeriod },
                  { label: "Next Review Date", value: metadata.nextReviewDate },
                ].map((item) => (
                  <div key={item.label} className="space-y-1">
                    <dt className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{item.label}</dt>
                    <dd className="text-sm font-semibold font-mono">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

        </>
      )}
    </div>
  );
}
