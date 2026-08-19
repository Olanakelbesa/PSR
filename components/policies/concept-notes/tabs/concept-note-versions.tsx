"use client";

import { GitBranch, Download, Calendar, FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { resolveFileUrl } from "@/lib/utils/resolve-file-url";

interface ConceptNoteVersionsProps {
  note: any;
}

export function ConceptNoteVersions({ note }: ConceptNoteVersionsProps) {
  const versions = note.versions ?? [];
  const versionList =
    versions.length > 0
      ? versions
      : [
          {
            versionNumber: note.currentStatus?.version ?? "v1.0.0",
            file: note.overview?.file ?? "",
            isLatest: true,
            createdByName: note.submittedBy?.fullName ?? "System",
            createdAt: note.submittedBy?.submittedAt ?? new Date().toISOString(),
          },
        ];

  return (
    <Card className="shadow-xs border-border/60 overflow-hidden">
      <CardHeader className="border-b bg-muted/30 py-4 px-6 flex flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <GitBranch className="h-4 w-4" />
          </div>
          <div>
            <CardTitle className="text-base font-bold">Version History & Revisions</CardTitle>
            <p className="text-xs text-muted-foreground">Historical versions and resubmission archives</p>
          </div>
        </div>
        <Badge variant="outline" className="text-xs font-semibold px-2.5 py-1 bg-background border-border/60">
          {versionList.length} {versionList.length === 1 ? "Version" : "Versions"}
        </Badge>
      </CardHeader>
      <CardContent className="p-0 divide-y divide-border/50">
        {versionList.map((version: any) => (
          <div
            key={version.id ?? version.versionNumber}
            className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-muted/20 transition-colors"
          >
            <div className="flex items-start gap-3.5">
              <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                <GitBranch className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold font-mono text-foreground">
                    {version.versionNumber}
                  </p>
                  {version.isLatest && (
                    <Badge className="text-[9px] font-bold uppercase bg-primary text-primary-foreground px-2 py-0.5">
                      Current Active
                    </Badge>
                  )}
                  {version.isResubmission && (
                    <Badge variant="secondary" className="text-[9px] font-bold uppercase px-2 py-0.5">
                      Resubmission
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {version.file
                    ? "Attached PDF/Word document uploaded for this version."
                    : "No separate document uploaded."}
                </p>
                <div className="flex items-center gap-3 text-[11px] text-muted-foreground pt-0.5">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {new Date(version.createdAt).toLocaleDateString("en-US", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                  <span>•</span>
                  <span>{version.createdByName || "Author"}</span>
                </div>
              </div>
            </div>

            {version.file ? (
              <Button variant="outline" size="sm" className="h-8 text-xs font-semibold gap-1.5 shrink-0" asChild>
                <a
                  href={resolveFileUrl(version.file) ?? "#"}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Download className="h-3.5 w-3.5" /> Download File
                </a>
              </Button>
            ) : null}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

