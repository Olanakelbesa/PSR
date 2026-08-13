"use client";

import { 
  FileText, 
  ClipboardCheck, 
  Clock, 
  Activity,
  MessageSquare,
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
  publicFeedbacks?: DocumentFeedbackItem[];
  loadingPublicFeedbacks?: boolean;
}

export function DraftTabs({
  draft,
  mode = "draft",
  isFeedbackVisible = true,
  publicFeedbacks = [],
  loadingPublicFeedbacks = false,
}: DraftTabsProps) {
  const isRepository = mode === "repository";

  return (
    <Tabs defaultValue="overview" className="w-full">
      <TabsList className="bg-muted/50 p-1 w-full justify-start overflow-x-auto">
        <TabsTrigger value="overview" className="gap-2">
          <FileText className="h-4 w-4" /> Overview
        </TabsTrigger>
        <TabsTrigger value="document" className="gap-2">
          <FileText className="h-4 w-4" /> Document
        </TabsTrigger>
        {!isRepository && isFeedbackVisible && (
          <TabsTrigger value="feedback" className="gap-2">
            <ClipboardCheck className="h-4 w-4" /> Expert Feedback
            <Badge variant="secondary" className="ml-1 text-[10px] px-1 h-4">
              {draft.reviews?.length || 0}
            </Badge>
          </TabsTrigger>
        )}
        {isRepository && (
          <TabsTrigger value="reader-feedback" className="gap-2">
            <MessageSquare className="h-4 w-4" /> Reader Feedback
            {publicFeedbacks && publicFeedbacks.length > 0 && (
              <Badge variant="secondary" className="ml-1 text-[10px] px-1 h-4">
                {publicFeedbacks.length}
              </Badge>
            )}
          </TabsTrigger>
        )}
        <TabsTrigger value="versions" className="gap-2">
          <Activity className="h-4 w-4" /> Versions
        </TabsTrigger>
        <TabsTrigger value="timeline" className="gap-2">
          <Clock className="h-4 w-4" /> Timeline
        </TabsTrigger>
      </TabsList>

      {/* Overview Tab */}
      <TabsContent value="overview" className="mt-6 space-y-6">
        <DraftOverview 
          executiveSummary={draft.executiveSummary || draft.description} 
          metadata={draft}
          mode={mode}
        />
      </TabsContent>

      {/* Document Tab */}
      <TabsContent value="document" className="mt-6">
        <DraftDocument
          url={
            resolveFileUrl(
              isRepository
                ? typeof draft.draftFile === "string"
                  ? draft.draftFile
                  : draft.documentUrl ?? ""
                : draft.documentUrl ??
                    (typeof draft.draftFile === "string"
                      ? draft.draftFile
                      : draft.url) ??
                    "",
            ) ?? ""
          }
          fileName={
            draft.documentFileName ??
            draft.draftFile?.name ??
            draft.serialNumber ??
            draft.title ??
            "Document"
          }
        />
      </TabsContent>

      {/* Expert Feedback Tab */}
      {!isRepository && (
        <TabsContent value="feedback" className="mt-6 space-y-6">
          <DraftFeedback reviews={draft.reviews} />
        </TabsContent>
      )}

      {/* Public Reader Feedback Tab (Repository Mode) */}
      {isRepository && (
        <TabsContent value="reader-feedback" className="mt-6 space-y-6">
          <Card className="border border-border/80 shadow-xs">
            <CardHeader className="border-b bg-muted/30 pb-3 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <MessageSquare className="h-4.5 w-4.5 text-primary" />
                Public Reader Feedback & Comments ({publicFeedbacks.length})
              </CardTitle>
              <Badge variant="outline" className="text-[10px] font-semibold">
                Public Reader Feedback
              </Badge>
            </CardHeader>
            <CardContent className="p-6">
              {loadingPublicFeedbacks ? (
                <div className="py-8 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  Loading reader feedback...
                </div>
              ) : publicFeedbacks.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-xl p-4">
                  No public reader feedback submitted for this policy document yet.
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
      <TabsContent value="versions" className="mt-6">
        <DraftVersions versionHistory={draft.versionHistory} />
      </TabsContent>

      {/* Timeline Tab */}
      <TabsContent value="timeline" className="mt-6">
        <DraftTimeline draft={draft} mode={mode} />
      </TabsContent>
    </Tabs>
  );
}

