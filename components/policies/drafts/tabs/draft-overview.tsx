"use client";

import { FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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

export function DraftOverview({ executiveSummary, metadata, mode = "draft" }: DraftOverviewProps) {
  const isRepository = mode === "repository";

  const isHtml = Boolean(
    executiveSummary &&
      executiveSummary.includes("<") &&
      executiveSummary.includes(">"),
  );

  return (
    <div className="space-y-6">
      {/* Executive Summary / Description */}
      <Card className="shadow-xs border-border/60 overflow-hidden">
        <CardHeader className="border-b bg-muted/30 py-4 px-6">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <FileText className="h-4.5 w-4.5 text-primary" />
            <span>{isRepository ? "Policy Description" : "Executive Summary"}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 sm:p-8">
          {executiveSummary ? (
            isHtml ? (
              <div
                className="prose prose-sm dark:prose-invert max-w-none w-full text-foreground/90 leading-relaxed"
                dangerouslySetInnerHTML={{
                  __html: executiveSummary,
                }}
              />
            ) : (
              <div className="space-y-4 text-sm leading-relaxed text-foreground/90">
                {formatParagraphs(executiveSummary).map((para, idx) => (
                  <p
                    key={idx}
                    className="leading-relaxed text-sm text-foreground/90 break-words text-left"
                  >
                    {para}
                  </p>
                ))}
              </div>
            )
          ) : (
            <p className="text-muted-foreground text-xs italic">
              No summary provided.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Registry Metadata (Repository Mode Only) */}
      {isRepository && metadata && (
        <Card className="shadow-xs border-border/60 overflow-hidden">
          <CardHeader className="border-b bg-muted/30 py-4 px-6">
            <CardTitle className="text-base font-bold">Registry Metadata</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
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
                  <dt className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    {item.label}
                  </dt>
                  <dd className="text-sm font-semibold font-mono">{item.value || "—"}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
