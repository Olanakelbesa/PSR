"use client";

import { useMemo, useState } from "react";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConceptNoteAttachmentViewer } from "@/components/policies/concept-notes/concept-note-attachment-viewer";
import { getConceptNoteAttachmentKind } from "@/lib/utils/concept-note-attachments";
import { resolveFileUrl } from "@/lib/utils/resolve-file-url";

interface ConceptNoteDocumentProps {
  url?: string;
  title?: string;
  note?: any;
}

export function ConceptNoteDocument({ url, title, note }: ConceptNoteDocumentProps) {
  const documentList = useMemo(() => {
    const list: Array<{ key: string; label: string; filePath: string }> = [];

    const primaryFile =
      url ||
      note?.overview?.file ||
      note?.versions?.find((v: any) => v.isLatest)?.file ||
      note?.file ||
      null;

    if (primaryFile) {
      list.push({
        key: "primary",
        label: "Concept Note Document",
        filePath: primaryFile,
      });
    }

    if (note?.attachments && Array.isArray(note.attachments)) {
      note.attachments.forEach((att: any, idx: number) => {
        const filePath = att?.url || att?.file;
        if (filePath && filePath !== "#" && filePath !== primaryFile) {
          list.push({
            key: `attachment-${idx}`,
            label: att.name || `Supporting Document ${idx + 1}`,
            filePath,
          });
        }
      });
    }

    return list;
  }, [url, note]);

  const [activeKey, setActiveKey] = useState<string>("primary");

  const activeDoc = useMemo(() => {
    return documentList.find((d) => d.key === activeKey) || documentList[0];
  }, [documentList, activeKey]);

  const resolvedUrl = activeDoc?.filePath
    ? resolveFileUrl(activeDoc.filePath) || activeDoc.filePath
    : "";

  if (documentList.length === 0 || !resolvedUrl) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-16 text-center bg-card">
        <FileText className="mb-3 h-12 w-12 text-muted-foreground/30" />
        <h3 className="font-bold text-base text-foreground">No Document Attached</h3>
        <p className="mt-1 text-xs text-muted-foreground max-w-sm">
          No PDF or Word document was attached to this concept note submission.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Document Sub-navigation Pills (Identical to Research My Proposal style) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-2.5 rounded-2xl border border-border/60 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5 bg-muted/60 p-1 rounded-xl border border-border/50 w-full sm:w-auto">
          {documentList.map((doc) => {
            const isActive = doc.key === (activeDoc?.key || documentList[0]?.key);
            const res = resolveFileUrl(doc.filePath) || doc.filePath || "";
            const kind = getConceptNoteAttachmentKind(res);

            return (
              <Button
                key={doc.key}
                variant={isActive ? "default" : "ghost"}
                size="sm"
                className="h-8 text-xs font-semibold rounded-lg gap-2 cursor-pointer"
                onClick={() => setActiveKey(doc.key)}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>{doc.label}</span>
                <Badge
                  variant={isActive ? "secondary" : "outline"}
                  className="text-[9px] uppercase px-1.5 py-0 font-bold"
                >
                  {kind.toUpperCase()}
                </Badge>
              </Button>
            );
          })}
        </div>
      </div>

      {/* Inline Document Previewer */}
      <ConceptNoteAttachmentViewer
        url={resolvedUrl}
        title={activeDoc?.label || title || "Concept Note Document"}
        viewerClassName="h-[750px]"
        className="rounded-2xl border-border/60 shadow-xs"
      />
    </div>
  );
}
