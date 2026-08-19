"use client";

import { useState, useEffect } from "react";
import {
  FileText,
  ClipboardCheck,
  Clock,
  Activity,
  MessageSquare,
  Paperclip,
  GitBranch,
  Loader2,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

// Sub-components
import { DraftOverview } from "./tabs/draft-overview";
import { DraftDocument } from "./tabs/draft-document";
import { DraftFeedback } from "./tabs/draft-feedback";
import { DraftVersions } from "./tabs/draft-versions";
import { DraftTimeline } from "./tabs/draft-timeline";
import { resolveFileUrl } from "@/lib/utils/resolve-file-url";
import type { DocumentFeedbackItem } from "@/api/services/document-feedback.service";

interface DraftTabsProps {
  draft: any;
  mode?: "draft" | "repository";
  isFeedbackVisible?: boolean;
  isReviewMode?: boolean;
  publicFeedbacks?: DocumentFeedbackItem[];
  loadingPublicFeedbacks?: boolean;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  activeDocumentId?: "draft" | "concept_note";
  onActiveDocumentChange?: (docId: "draft" | "concept_note") => void;
}

export function DraftTabs({
  draft,
  mode = "draft",
  isFeedbackVisible = true,
  isReviewMode = false,
  publicFeedbacks = [],
  loadingPublicFeedbacks = false,
  activeTab: externalActiveTab,
  onTabChange,
  activeDocumentId,
  onActiveDocumentChange,
}: DraftTabsProps) {
  const isRepository = mode === "repository";

  const [internalActiveTab, setInternalActiveTab] = useState("overview");

  useEffect(() => {
    if (externalActiveTab) {
      setInternalActiveTab(externalActiveTab);
    }
  }, [externalActiveTab]);

  const currentTab = externalActiveTab || internalActiveTab;

  const handleTabChange = (val: string) => {
    setInternalActiveTab(val);
    onTabChange?.(val);
  };

  const documentUrl = resolveFileUrl(
    isRepository
      ? typeof draft.draftFile === "string"
        ? draft.draftFile
        : draft.documentUrl ?? ""
      : draft.documentUrl ??
          (typeof draft.draftFile === "string" ? draft.draftFile : draft.url) ??
          "",
  ) ?? "";

  const documentFileName =
    draft.documentFileName ??
    draft.draftFile?.name ??
    draft.serialNumber ??
    draft.title ??
    "Document";

  const conceptNoteUrl = resolveFileUrl(
    draft.conceptNoteFile ?? draft.concept_note?.file ?? draft.conceptNote?.file ?? "",
  ) ?? "";

  const conceptNoteFileName =
    draft.conceptNoteFileName ??
    (draft.conceptNoteTitle ? `${draft.conceptNoteTitle}.pdf` : undefined) ??
    (draft.conceptNoteLabel ? `${draft.conceptNoteLabel}_Document.pdf` : "Approved_Concept_Note.pdf");

  const totalDocumentsCount = (documentUrl ? 1 : 0) + (conceptNoteUrl ? 1 : 0);

  return (
    <Tabs value={currentTab} onValueChange={handleTabChange} className="w-full">
      <div className="bg-muted/60 dark:bg-muted/40 p-1.5 rounded-2xl border border-border/40 shadow-xs backdrop-blur-md overflow-x-auto scrollbar-none">
        <TabsList className="w-full justify-start bg-transparent p-0 gap-1.5 h-auto border-none shadow-none min-w-max">
          {[
            { value: "overview", label: "Overview", icon: FileText },
            {
              value: "document",
              label: "Document",
              icon: Paperclip,
              badge: totalDocumentsCount > 0 ? totalDocumentsCount : undefined,
            },
            ...(!isRepository && isFeedbackVisible
              ? [
                  {
                    value: "feedback",
                    label: "Expert Feedback",
                    icon: ClipboardCheck,
                    badge: draft.reviews?.length > 0 ? draft.reviews.length : undefined,
                  },
                ]
              : []),
            ...(isRepository
              ? [
                  {
                    value: "reader-feedback",
                    label: "Feedback",
                    icon: MessageSquare,
                    badge: publicFeedbacks?.length > 0 ? publicFeedbacks.length : undefined,
                  },
                ]
              : []),
            {
              value: "versions",
              label: "Versions",
              icon: GitBranch,
              badge: draft.versionHistory?.length > 1 ? draft.versionHistory.length : undefined,
            },
            { value: "timeline", label: "Timeline", icon: Clock },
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
        <DraftOverview
          executiveSummary={draft.executiveSummary || draft.description}
          metadata={draft}
          mode={mode}
        />
      </TabsContent>

      {/* Document Tab */}
      <TabsContent value="document" className="mt-6 space-y-6">
        <DraftDocument
          url={documentUrl}
          fileName={documentFileName}
          version={draft.versionNumber}
          conceptNoteUrl={conceptNoteUrl}
          conceptNoteFileName={conceptNoteFileName}
          conceptNoteLabel={draft.conceptNoteLabel ? `Concept Note (${draft.conceptNoteLabel})` : "Approved Concept Note"}
          conceptNoteVersion={draft.conceptNoteVersion}
          activeDocumentId={activeDocumentId}
          onActiveDocumentChange={onActiveDocumentChange}
        />
      </TabsContent>

      {/* Expert Feedback Tab */}
      {!isRepository && (
        <TabsContent value="feedback" className="mt-6 space-y-6">
          <DraftFeedback reviews={draft.reviews} />
        </TabsContent>
      )}

      {/* Public Feedback Tab (Repository Mode) */}
      {isRepository && (
        <TabsContent value="reader-feedback" className="mt-6 space-y-6">
          <Card className="border border-border/80 shadow-xs">
            <CardHeader className="border-b bg-muted/30 pb-3 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <MessageSquare className="h-4.5 w-4.5 text-primary" />
                Public Feedback & Comments ({publicFeedbacks.length})
              </CardTitle>
              <Badge variant="outline" className="text-[10px] font-semibold">
                Public Feedback
              </Badge>
            </CardHeader>
            <CardContent className="p-6">
              {loadingPublicFeedbacks ? (
                <div className="py-8 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  Loading feedback...
                </div>
              ) : publicFeedbacks.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-xl p-4">
                  No public feedback submitted for this policy document yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {publicFeedbacks.map((fb) => (
                    <div
                      key={fb.id}
                      className="p-4 rounded-2xl border border-border/50 bg-card/70 space-y-2 shadow-2xs hover:border-border transition-all text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <Avatar className="h-7 w-7 border border-border/50 shrink-0">
                            <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-semibold">
                              {(fb.organization_name || fb.organizationName || "O")
                                .slice(0, 2)
                                .toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <span className="text-xs font-semibold text-foreground leading-none block">
                              {fb.organization_name || fb.organizationName}
                            </span>
                            <p className="text-[11px] text-muted-foreground/80 mt-0.5">
                              <span className="font-medium text-foreground/70">
                                Purpose:{" "}
                              </span>
                              {fb.usage_purpose || fb.usagePurpose}
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] text-muted-foreground/70 font-mono shrink-0">
                          {fb.submitted_at
                            ? new Date(fb.submitted_at).toLocaleDateString()
                            : ""}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-foreground/85 leading-relaxed font-normal pt-1.5 border-t border-border/30">
                        {fb.feedback}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      )}

      {/* Versions Tab */}
      <TabsContent value="versions" className="mt-6 space-y-6">
        <DraftVersions versionHistory={draft.versionHistory} />
      </TabsContent>

      {/* Timeline Tab */}
      <TabsContent value="timeline" className="mt-6 space-y-6">
        <DraftTimeline draft={draft} mode={mode} isReviewMode={isReviewMode} />
      </TabsContent>
    </Tabs>
  );
}
