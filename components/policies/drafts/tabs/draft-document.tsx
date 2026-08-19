"use client";

import { useEffect, useState } from "react";
import { FileText, FileCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConceptNoteAttachmentViewer } from "@/components/policies/concept-notes/concept-note-attachment-viewer";
import { getConceptNoteAttachmentKind } from "@/lib/utils/concept-note-attachments";

export interface DraftDocumentProps {
  url?: string;
  fileName?: string;
  version?: string;
  conceptNoteUrl?: string;
  conceptNoteFileName?: string;
  conceptNoteLabel?: string;
  conceptNoteVersion?: string;
  activeDocumentId?: "draft" | "concept_note";
  onActiveDocumentChange?: (docId: "draft" | "concept_note") => void;
}

export function DraftDocument({
  url: draftUrl = "",
  fileName: draftFileName = "Policy_Draft_Document.pdf",
  version: draftVersion = "v1.0.0",
  conceptNoteUrl = "",
  conceptNoteFileName = "Approved_Concept_Note.pdf",
  conceptNoteLabel = "Source Concept Note",
  conceptNoteVersion = "",
  activeDocumentId: externalActiveDocId,
  onActiveDocumentChange,
}: DraftDocumentProps) {
  const documents = [
    ...(draftUrl
      ? [
          {
            id: "draft" as const,
            label: "Policy Draft Document",
            subLabel: draftVersion || "Draft",
            url: draftUrl,
            fileName: draftFileName,
          },
        ]
      : []),
    ...(conceptNoteUrl
      ? [
          {
            id: "concept_note" as const,
            label: conceptNoteLabel || "Approved Concept Note",
            subLabel: conceptNoteVersion || "Concept Note",
            url: conceptNoteUrl,
            fileName: conceptNoteFileName,
          },
        ]
      : []),
  ];

  const [internalActiveDocId, setInternalActiveDocId] = useState<"draft" | "concept_note">(
    externalActiveDocId || (draftUrl ? "draft" : "concept_note"),
  );

  useEffect(() => {
    if (externalActiveDocId) {
      setInternalActiveDocId(externalActiveDocId);
    }
  }, [externalActiveDocId]);

  const currentActiveId = externalActiveDocId || internalActiveDocId;

  const handleSelectDoc = (docId: "draft" | "concept_note") => {
    setInternalActiveDocId(docId);
    onActiveDocumentChange?.(docId);
  };

  const activeDoc =
    documents.find((d) => d.id === currentActiveId) || documents[0] || null;

  if (documents.length === 0 || !activeDoc?.url) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-16 text-center bg-card">
        <FileText className="mb-3 h-12 w-12 text-muted-foreground/30" />
        <h3 className="font-bold text-base text-foreground">No Document Attached</h3>
        <p className="mt-1 text-xs text-muted-foreground max-w-sm">
          No document file was uploaded or attached to this policy draft yet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4" id="draft-document-viewer">
      {/* ── Document Sub-navigation Pills ── */}
      {documents.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-2.5 rounded-2xl border border-border/60 shadow-2xs">
          <div className="flex flex-wrap items-center gap-1.5 bg-muted/60 p-1 rounded-xl border border-border/50 w-full sm:w-auto">
            {documents.map((doc) => {
              const isActive = doc.id === activeDoc.id;
              const kind = getConceptNoteAttachmentKind(doc.url);

              return (
                <Button
                  key={doc.id}
                  variant={isActive ? "default" : "ghost"}
                  size="sm"
                  className="h-8 text-xs font-semibold rounded-lg gap-2 cursor-pointer"
                  onClick={() => handleSelectDoc(doc.id)}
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
      )}

      {/* ── Inline Document Previewer with built-in Open & Download ── */}
      <ConceptNoteAttachmentViewer
        url={activeDoc.url}
        title={activeDoc.fileName || activeDoc.label}
        viewerClassName="h-[750px]"
        className="rounded-2xl border-border/60 shadow-xs"
      />
    </div>
  );
}
