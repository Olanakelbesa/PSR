"use client";

import { useMemo } from "react";
import { FileText, ClipboardCheck, Clock, GitBranch, Paperclip } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

// Sub-components
import { ConceptNoteOverview } from "./tabs/concept-note-overview";
import { ConceptNoteDocument } from "./tabs/concept-note-document";
import { ConceptNoteFeedback } from "./tabs/concept-note-feedback";
import { ConceptNoteTimeline } from "./tabs/concept-note-timeline";
import { ConceptNoteVersions } from "./tabs/concept-note-versions";
import { resolveFileUrl } from "@/lib/utils/resolve-file-url";

interface ConceptNoteTabsProps {
  note: any;
  setViewingFile?: (file: any) => void;
  isReviewMode?: boolean;
}

export function ConceptNoteTabs({
  note,
  setViewingFile,
  isReviewMode,
}: ConceptNoteTabsProps) {
  const feedbackItems = note.expertFeedback ?? note.reviews ?? [];
  
  const assignedFeedbackCount = useMemo(() => {
    const hasNestedDetails = feedbackItems.some((item: any) =>
      Array.isArray(item.feedbackDetail),
    );

    if (hasNestedDetails) {
      return feedbackItems.reduce((acc: number, item: any) => {
        const details = item.feedbackDetail || [];
        const assignedInBlock = details.filter(
          (d: any) => d.expertReviewer !== null && d.expertReviewer !== undefined
        ).length;
        return acc + assignedInBlock;
      }, 0);
    }

    return feedbackItems.filter((item: any) => {
      const reviewer = item.reviewer || item.expertReviewer;
      const reviewerId = item.reviewerId || item.id;
      return reviewer !== null && reviewer !== undefined && reviewerId !== undefined;
    }).length;
  }, [feedbackItems]);

  const documentUrl =
    resolveFileUrl(
      note.overview?.file ??
        note.versions?.find((version: any) => version.isLatest)?.file ??
        note.attachments?.find((attachment: any) => attachment?.url && attachment.url !== "#")?.url ??
        note.attachments?.find((attachment: any) => attachment?.file && attachment.file !== "#")?.file ??
        null,
    ) ?? "";

  return (
    <Tabs defaultValue="overview" className="w-full">
      <div className="bg-muted/60 dark:bg-muted/40 p-1.5 rounded-2xl border border-border/40 shadow-xs backdrop-blur-md overflow-x-auto scrollbar-none">
        <TabsList className="w-full justify-start bg-transparent p-0 gap-1.5 h-auto border-none shadow-none min-w-max">
          {[
            { value: "overview", label: "Overview", icon: FileText },
            {
              value: "document",
              label: "Document",
              icon: Paperclip,
              badge: documentUrl ? 1 : undefined,
            },
            {
              value: "feedback",
              label: "Expert Feedback",
              icon: ClipboardCheck,
              badge: assignedFeedbackCount > 0 ? assignedFeedbackCount : undefined,
            },
            { value: "timeline", label: "Timeline", icon: Clock },
            {
              value: "versions",
              label: "Versions",
              icon: GitBranch,
              badge: note.versions?.length > 1 ? note.versions.length : undefined,
            },
          ].map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-xs rounded-xl h-10 px-4 font-semibold text-xs text-muted-foreground hover:text-foreground transition-all duration-200 border border-transparent data-[state=active]:border-border/60 gap-2 cursor-pointer"
            >
              <tab.icon className="h-4 w-4 shrink-0" />
              <span>{tab.label}</span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <Badge
                  variant="secondary"
                  className="text-[10px] px-1.5 py-0.5 font-bold bg-primary/10 text-primary border-none rounded-md"
                >
                  {tab.badge}
                </Badge>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>

      {/* Overview Tab */}
      <TabsContent value="overview" className="mt-6 space-y-6">
        <ConceptNoteOverview note={note} setViewingFile={setViewingFile} isReviewMode={isReviewMode} />
      </TabsContent>

      {/* Document Tab */}
      <TabsContent value="document" className="mt-6 space-y-6">
        <ConceptNoteDocument url={documentUrl} title={note.title} note={note} />
      </TabsContent>

      {/* Expert Feedback Tab */}
      <TabsContent value="feedback" className="mt-6 space-y-6">
        <ConceptNoteFeedback feedback={feedbackItems} />
      </TabsContent>

      {/* Timeline Tab */}
      <TabsContent value="timeline" className="mt-6 space-y-6">
        <ConceptNoteTimeline note={note} isReviewMode={isReviewMode} />
      </TabsContent>

      {/* Versions Tab */}
      <TabsContent value="versions" className="mt-6 space-y-6">
        <ConceptNoteVersions note={note} />
      </TabsContent>
    </Tabs>
  );
}
