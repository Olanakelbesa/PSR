"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  GitBranch,
  Globe,
  History,
  Lock,
  MessageSquare,
  Paperclip,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  User,
  XCircle,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type {
  RepositoryApplicationAuditEvent,
  RepositoryApplicationItem,
  RepositoryApplicationTimelineEvent,
  RepositoryApplicationVersionItem,
} from "@/lib/queries/policy-repository";
import { cn } from "@/lib/utils";
import { extractFileName } from "@/lib/utils/resolve-file-url";

interface ApplicationDetailTabsProps {
  application: RepositoryApplicationItem;
  overviewContent: ReactNode;
  documentContent: ReactNode;
  hasDocument?: boolean;
  resubmitHref?: string;
}

const EVENT_TYPE_LABELS: Record<string, string> = {
  CREATED: "Created",
  SUBMITTED: "Submitted",
  RESUBMITTED: "Resubmitted",
  ACCEPTED: "Approved & Registered",
  NOT_ACCEPTED: "Rejected",
  REVISION_REQUIRED: "Revision Required",
  STATUS_CHANGED: "Status Changed",
  UPDATED: "Updated",
};

function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDateOnly(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getTimelineStyle(eventType: string) {
  switch (eventType) {
    case "ACCEPTED":
      return {
        icon: CheckCircle2,
        ringClass:
          "bg-emerald-600 border-emerald-600 text-white dark:bg-emerald-500 dark:border-emerald-500",
        badgeClass:
          "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
      };
    case "NOT_ACCEPTED":
    case "REVISION_REQUIRED":
      return {
        icon: XCircle,
        ringClass:
          "bg-red-600 border-red-600 text-white dark:bg-red-500 dark:border-red-500",
        badgeClass:
          "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300",
      };
    case "RESUBMITTED":
      return {
        icon: RotateCcw,
        ringClass:
          "bg-blue-600 border-blue-600 text-white dark:bg-blue-500 dark:border-blue-500",
        badgeClass:
          "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300",
      };
    default:
      return {
        icon: Clock,
        ringClass: "bg-primary border-primary text-primary-foreground",
        badgeClass: "border-primary/20 bg-primary/10 text-primary",
      };
  }
}

function getAuditEventBadgeClass(eventType: string): string {
  switch (eventType) {
    case "ACCEPTED":
      return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300";
    case "NOT_ACCEPTED":
    case "REVISION_REQUIRED":
      return "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300";
    case "RESUBMITTED":
      return "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300";
    default:
      return "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300";
  }
}

function VersionsPanel({
  versions,
}: {
  versions: RepositoryApplicationVersionItem[];
}) {
  if (versions.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-sm text-muted-foreground">
          No application submission versions recorded yet.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {versions.map((ver) => {
        const docUrl = ver.policyDocumentSource || null;
        return (
          <Card
            key={ver.versionNumber}
            className={cn(
              "relative overflow-hidden border transition-all",
              ver.isLatest
                ? "border-primary/35 bg-primary/[0.02] shadow-sm"
                : "border-border/70 bg-card",
            )}
          >
            {ver.isLatest && (
              <div className="bg-primary text-primary-foreground text-[10px] font-semibold px-3 py-1 rounded-bl-lg absolute top-0 right-0 shadow-xs">
                Latest Submission
              </div>
            )}
            <CardContent className="p-5 sm:p-6">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  <div
                    className={cn(
                      "h-12 w-12 rounded-xl flex items-center justify-center shrink-0 shadow-xs",
                      ver.isLatest
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    <GitBranch className="h-5 w-5" />
                  </div>
                  <div className="space-y-2.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 pr-24">
                      <h3 className="text-base font-bold text-foreground font-mono">
                        {ver.versionNumber}
                      </h3>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[11px] capitalize",
                          ver.statusAtSubmission === "resubmitted"
                            ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
                            : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
                        )}
                      >
                        {ver.statusAtSubmission === "resubmitted"
                          ? "Resubmission"
                          : "Initial Submission"}
                      </Badge>
                      <Badge variant="secondary" className="text-[11px] gap-1">
                        {ver.accessLevel === "restricted" ? (
                          <Lock className="h-3 w-3 text-amber-600" />
                        ) : (
                          <Globe className="h-3 w-3 text-emerald-600" />
                        )}
                        {ver.accessLevel === "restricted" ? "Restricted" : "Public"}
                      </Badge>
                    </div>

                    {ver.changeSummary && (
                      <div className="rounded-lg border bg-muted/40 p-3 text-sm">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                          {ver.versionSeq > 1
                            ? "Summary of Changes"
                            : "Submission Summary"}
                        </p>
                        <p className="text-foreground/90 whitespace-pre-wrap">
                          {ver.changeSummary}
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 text-xs text-muted-foreground pt-1">
                      <div>
                        <span className="font-medium text-foreground">
                          Issue Type:
                        </span>{" "}
                        {ver.issueTypeName || "—"}
                      </div>
                      <div>
                        <span className="font-medium text-foreground">
                          Classification:
                        </span>{" "}
                        {ver.classificationName || "—"}
                      </div>
                      <div>
                        <span className="font-medium text-foreground">
                          Approval Date:
                        </span>{" "}
                        {formatDateOnly(ver.approvalDate)}
                      </div>
                      <div>
                        <span className="font-medium text-foreground">
                          Effective Date:
                        </span>{" "}
                        {formatDateOnly(ver.effectiveDate)}
                      </div>
                      <div>
                        <span className="font-medium text-foreground">
                          Next Review:
                        </span>{" "}
                        {formatDateOnly(ver.nextReviewDate)}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          {ver.createdByName || "Applicant"}
                        </span>
                      </div>
                    </div>

                    {ver.applicantNotes && (
                      <p className="text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">
                          Applicant Notes:{" "}
                        </span>
                        {ver.applicantNotes}
                      </p>
                    )}

                    {ver.reviewComments && (
                      <div className="rounded-lg border border-red-200 bg-red-50/70 dark:border-red-900/50 dark:bg-red-950/20 p-3 text-xs text-red-900 dark:text-red-200">
                        <p className="font-semibold mb-0.5 flex items-center gap-1.5">
                          <MessageSquare className="h-3.5 w-3.5" />
                          PSR Reviewer Decision Feedback
                        </p>
                        <p className="whitespace-pre-wrap">{ver.reviewComments}</p>
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-xs text-muted-foreground pt-0.5">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>Submitted {formatDateTime(ver.createdAt)}</span>
                    </div>
                  </div>
                </div>

                {docUrl && (
                  <div className="flex flex-wrap lg:flex-col items-center lg:items-end gap-2 shrink-0 lg:border-l lg:pl-5 border-border/60">
                    <span className="text-[11px] font-mono text-muted-foreground max-w-[180px] truncate">
                      {extractFileName(docUrl) || "policy-document.pdf"}
                    </span>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" asChild className="gap-1.5">
                        <a href={docUrl} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-3.5 w-3.5" />
                          Open
                        </a>
                      </Button>
                      <Button variant="secondary" size="sm" asChild className="gap-1.5">
                        <a href={docUrl} download>
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </a>
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function TimelinePanel({
  timeline,
}: {
  timeline: RepositoryApplicationTimelineEvent[];
}) {
  return (
    <Card className="shadow-xs">
      <CardHeader className="border-b bg-muted/30 pb-4">
        <CardTitle className="text-base flex items-center gap-2">
          <Clock className="h-4.5 w-4.5 text-primary" />
          Application Lifecycle Timeline
        </CardTitle>
        <CardDescription>
          Chronological history of submissions, rejections, revisions, and approval.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        {timeline.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            No lifecycle events recorded for this application yet.
          </p>
        ) : (
          <div className="relative">
            {timeline.map((event, idx) => {
              const style = getTimelineStyle(event.eventType);
              const Icon = style.icon;
              const summary = event.metadataSummary || {};
              const comments =
                typeof summary.comments === "string" ? summary.comments : "";
              const changeSummary =
                typeof summary.changeSummary === "string"
                  ? summary.changeSummary
                  : "";
              const serialNumber =
                typeof summary.serialNumber === "string"
                  ? summary.serialNumber
                  : "";

              return (
                <div key={`${event.eventType}-${idx}`} className="flex gap-4 pb-6 last:pb-0">
                  <div className="flex flex-col items-center">
                    <div
                      className={cn(
                        "h-8 w-8 rounded-full border-2 flex items-center justify-center shrink-0 z-10",
                        style.ringClass,
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    {idx < timeline.length - 1 && (
                      <div className="w-0.5 flex-1 mt-1.5 bg-border" />
                    )}
                  </div>

                  <div className="flex-1 pt-0.5 space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">
                        {event.title}
                      </p>
                      {event.version && (
                        <Badge
                          variant="outline"
                          className="font-mono text-[10px] px-1.5 py-0"
                        >
                          {event.version}
                        </Badge>
                      )}
                      <Badge
                        variant="outline"
                        className={cn("text-[10px] font-medium", style.badgeClass)}
                      >
                        {EVENT_TYPE_LABELS[event.eventType] || event.eventType}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <Avatar className="h-5 w-5 border">
                          {event.actorPhoto ? (
                            <AvatarImage src={event.actorPhoto} alt={event.actor} />
                          ) : null}
                          <AvatarFallback className="text-[9px]">
                            {(event.actor || "SY").slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium text-foreground/80">
                          {event.actor}
                        </span>
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDateTime(event.timestamp)}
                      </span>
                    </div>

                    {changeSummary && (
                      <div className="rounded-md border bg-muted/40 px-3 py-2 text-xs text-foreground/90">
                        <span className="font-semibold">Changes addressed: </span>
                        {changeSummary}
                      </div>
                    )}

                    {comments && (
                      <div className="rounded-md border bg-card px-3 py-2 text-xs text-muted-foreground whitespace-pre-wrap">
                        <span className="font-semibold text-foreground">Notes / Feedback: </span>
                        {comments}
                      </div>
                    )}

                    {serialNumber && (
                      <div className="text-xs font-mono text-emerald-700 dark:text-emerald-300">
                        Assigned Serial: {serialNumber}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AuditTrailPanel({
  auditTrail,
}: {
  auditTrail: RepositoryApplicationAuditEvent[];
}) {
  return (
    <Card className="shadow-xs">
      <CardHeader className="border-b bg-muted/30 pb-4">
        <CardTitle className="text-base flex items-center gap-2">
          <Activity className="h-4.5 w-4.5 text-primary" />
          Governance Audit Trail
        </CardTitle>
        <CardDescription>
          Immutable log of status transitions, actors, roles, versions, and review comments.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {auditTrail.length === 0 ? (
          <p className="text-sm text-muted-foreground py-10 text-center">
            No audit trail entries recorded yet.
          </p>
        ) : (
          <div className="divide-y">
            {auditTrail.map((entry) => {
              const meta = entry.metadata || {};
              const comments =
                typeof meta.comments === "string" ? meta.comments : "";
              const changeSummary =
                typeof meta.changeSummary === "string" ? meta.changeSummary : "";
              const serialNumber =
                typeof meta.serialNumber === "string" ? meta.serialNumber : "";

              return (
                <div key={entry.eventId} className="p-4 sm:p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[11px] font-semibold",
                          getAuditEventBadgeClass(entry.eventType),
                        )}
                      >
                        {EVENT_TYPE_LABELS[entry.eventType] || entry.eventType}
                      </Badge>
                      {entry.relatedVersion && (
                        <Badge variant="secondary" className="font-mono text-[11px]">
                          {entry.relatedVersion}
                        </Badge>
                      )}
                      {(entry.fromStatus || entry.toStatus) && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
                          <span>{entry.fromStatus || "new"}</span>
                          <ArrowRight className="h-3 w-3" />
                          <span className="font-semibold text-foreground">
                            {entry.toStatus || "—"}
                          </span>
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(entry.timestamp)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      <strong className="text-foreground">Actor:</strong>{" "}
                      {entry.actor?.name || "System"}
                    </span>
                    {entry.actorRole && (
                      <span>
                        <strong className="text-foreground">Role:</strong>{" "}
                        {entry.actorRole}
                      </span>
                    )}
                    {entry.ipAddress && (
                      <span className="font-mono">
                        <strong className="font-sans text-foreground">IP:</strong>{" "}
                        {entry.ipAddress}
                      </span>
                    )}
                    <span className="font-mono text-[11px] opacity-75">
                      ID: {entry.eventId.slice(0, 8)}
                    </span>
                  </div>

                  {changeSummary && (
                    <div className="rounded-md border bg-muted/35 p-2.5 text-xs">
                      <span className="font-semibold text-foreground">
                        Summary of Changes:{" "}
                      </span>
                      <span className="text-foreground/90">{changeSummary}</span>
                    </div>
                  )}

                  {comments && (
                    <div className="rounded-md border bg-muted/25 p-2.5 text-xs whitespace-pre-wrap">
                      <span className="font-semibold text-foreground">
                        Comments:{" "}
                      </span>
                      <span className="text-muted-foreground">{comments}</span>
                    </div>
                  )}

                  {serialNumber && (
                    <div className="text-xs font-mono text-emerald-700 dark:text-emerald-300">
                      Registered Serial: {serialNumber}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function ApplicationDetailTabs({
  application,
  overviewContent,
  documentContent,
  hasDocument = true,
  resubmitHref,
}: ApplicationDetailTabsProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const versions = application.versions ?? [];
  const timeline = application.timeline ?? [];
  const auditTrail = application.auditTrail ?? [];

  return (
    <div className="space-y-5">
      {application.status === "rejected" && (
        <div className="rounded-xl border border-red-200 bg-red-50/80 dark:border-red-900/60 dark:bg-red-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-red-900 dark:text-red-200 flex items-center gap-2">
              <XCircle className="h-4 w-4 shrink-0" />
              Application Rejected — Action Required
            </p>
            <p className="text-xs text-red-800 dark:text-red-300 whitespace-pre-wrap">
              {application.reviewComments ||
                "Review feedback was recorded. Address the issues and resubmit a new version."}
            </p>
          </div>
          {resubmitHref && (
            <Button size="sm" asChild className="shrink-0 gap-1.5">
              <Link href={resubmitHref}>
                <RefreshCw className="h-3.5 w-3.5" />
                Resubmit Application
              </Link>
            </Button>
          )}
        </div>
      )}

      {application.status === "resubmitted" && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/80 dark:border-blue-900/60 dark:bg-blue-950/30 p-4 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-blue-900 dark:text-blue-200 flex items-center gap-2">
              <RotateCcw className="h-4 w-4 shrink-0" />
              Resubmitted for PSR Review ({application.latestVersionNumber || "Latest"})
            </p>
            <p className="text-xs text-blue-800 dark:text-blue-300">
              Revised application has been submitted and is awaiting PSR decision.
            </p>
          </div>
          <Badge variant="outline" className="font-mono text-xs shrink-0">
            Submission #{application.submissionCount || versions.length || 1}
          </Badge>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="bg-muted/60 dark:bg-muted/40 p-1.5 rounded-2xl border border-border/40 shadow-2xs overflow-x-auto scrollbar-none">
          <TabsList className="w-full justify-start bg-transparent p-0 gap-1.5 h-auto border-none shadow-none min-w-max">
            {[
              { value: "overview", label: "Overview", icon: FileText },
              {
                value: "document",
                label: "Document",
                icon: Paperclip,
                badge: hasDocument ? 1 : undefined,
              },
              {
                value: "versions",
                label: "Versions",
                icon: History,
                badge: versions.length > 0 ? versions.length : undefined,
              },
              {
                value: "timeline",
                label: "Timeline",
                icon: Clock,
                badge: timeline.length > 0 ? timeline.length : undefined,
              },
              {
                value: "audit-trail",
                label: "Audit Trail",
                icon: ShieldCheck,
                badge: auditTrail.length > 0 ? auditTrail.length : undefined,
              },
            ].map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-2xs rounded-xl h-10 px-4 font-semibold text-xs text-muted-foreground hover:text-foreground transition-all duration-200 border border-transparent data-[state=active]:border-border/60 gap-2 cursor-pointer"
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

        <TabsContent value="overview" className="mt-6 space-y-6">
          {overviewContent}
        </TabsContent>

        <TabsContent value="document" className="mt-6 space-y-6">
          {documentContent}
        </TabsContent>

        <TabsContent value="versions" className="mt-6 space-y-6">
          <VersionsPanel versions={versions} />
        </TabsContent>

        <TabsContent value="timeline" className="mt-6 space-y-6">
          <TimelinePanel timeline={timeline} />
        </TabsContent>

        <TabsContent value="audit-trail" className="mt-6 space-y-6">
          <AuditTrailPanel auditTrail={auditTrail} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
