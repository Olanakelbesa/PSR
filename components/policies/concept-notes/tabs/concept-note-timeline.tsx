"use client";

import {
  Calendar,
  CheckCircle2,
  Clock,
  Send,
  Search,
  RotateCcw,
  XCircle,
  History,
  MessageSquare,
  FileText,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface ConceptNoteTimelineProps {
  note: any;
  isReviewMode?: boolean;
}

function replaceManagerWithPsr(value?: string | null) {
  if (!value) return value ?? "";
  return value
    .replace(/\bPSR\s+manager\b/gi, "PSR")
    .replace(/\bManager\b/g, "PSR")
    .replace(/\bmanager\b/g, "PSR");
}

export function ConceptNoteTimeline({ note, isReviewMode }: ConceptNoteTimelineProps) {
  const timeline = note.timeline ?? [];

  return (
    <Card className="shadow-xs border-border/60 overflow-hidden">
      <CardHeader className="border-b bg-muted/30 py-4 px-6 flex flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <History className="h-4 w-4" />
          </div>
          <div>
            <CardTitle className="text-base font-bold">Document Lifecycle & Audit Trail</CardTitle>
            <p className="text-xs text-muted-foreground">Complete traceability from submission to PSR decision</p>
          </div>
        </div>
        {timeline.length > 0 && (
          <Badge variant="outline" className="text-xs font-semibold px-2.5 py-1 bg-background border-border/60">
            {timeline.length} {timeline.length === 1 ? "Event" : "Events"}
          </Badge>
        )}
      </CardHeader>
      <CardContent className="p-6">
        {timeline.length > 0 ? (
          <div className="relative pl-3 space-y-8 before:absolute before:left-6 before:top-3 before:bottom-3 before:w-0.5 before:bg-gradient-to-b before:from-primary/40 before:via-border before:to-muted">
            {timeline.map((event: any, index: number) => {
              const eventType = (event.eventType || event.action || event.title || "").toLowerCase();
              let Icon = Clock;
              let nodeStyle = "bg-primary text-primary-foreground shadow-xs ring-4 ring-primary/10";
              let borderStyle = "border-l-4 border-l-primary";
              let badgeStyle = "bg-primary/10 text-primary border-primary/20";
              let eventLabel = replaceManagerWithPsr(event.title) || "Status Update";

              if (eventType.includes("approved") || eventType.includes("accept")) {
                Icon = CheckCircle2;
                nodeStyle = "bg-emerald-600 text-white shadow-emerald-500/20 ring-4 ring-emerald-500/15";
                borderStyle = "border-l-4 border-l-emerald-500";
                badgeStyle = "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";
              } else if (eventType.includes("rejected") || eventType.includes("not_accepted")) {
                Icon = XCircle;
                nodeStyle = "bg-rose-600 text-white shadow-rose-500/20 ring-4 ring-rose-500/15";
                borderStyle = "border-l-4 border-l-rose-500";
                badgeStyle = "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30";
              } else if (eventType.includes("revision") || eventType.includes("resubmit")) {
                Icon = RotateCcw;
                nodeStyle = "bg-amber-600 text-white shadow-amber-500/20 ring-4 ring-amber-500/15";
                borderStyle = "border-l-4 border-l-amber-500";
                badgeStyle = "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30";
              } else if (eventType.includes("review") || eventType.includes("assigned")) {
                Icon = Search;
                nodeStyle = "bg-blue-600 text-white shadow-blue-500/20 ring-4 ring-blue-500/15";
                borderStyle = "border-l-4 border-l-blue-500";
                badgeStyle = "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30";
              } else if (eventType.includes("submit")) {
                Icon = Send;
                nodeStyle = "bg-indigo-600 text-white shadow-indigo-500/20 ring-4 ring-indigo-500/15";
                borderStyle = "border-l-4 border-l-indigo-500";
                badgeStyle = "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/30";
              }

              const comment = event.comment || event.remarks || event.description;

              return (
                <div key={`${event.eventType}-${event.timestamp}-${index}`} className="relative flex items-start gap-5 group">
                  {/* Step Node Icon */}
                  <div className={cn("relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-110", nodeStyle)}>
                    <Icon className="h-3.5 w-3.5" />
                  </div>

                  {/* Event Card */}
                  <div className="flex-1 min-w-0">
                    <div className={cn("rounded-2xl border bg-card p-4 shadow-xs transition-all duration-200 hover:shadow-md", borderStyle)}>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/40 pb-2.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <h4 className="font-bold text-sm text-foreground truncate">
                            {eventLabel}
                          </h4>
                          {event.actor && (
                            <Badge variant="outline" className={cn("text-[9px] uppercase tracking-wider font-extrabold px-2 py-0.5", badgeStyle)}>
                              {isReviewMode &&
                              event.actor !== "System" &&
                              !event.actor.toLowerCase().includes("psr") &&
                              !event.actor.toLowerCase().includes("reviewer") &&
                              !event.actor.toLowerCase().includes("anonymous")
                                ? "Anonymous Submitter"
                                : replaceManagerWithPsr(event.actor)}
                            </Badge>
                          )}
                        </div>

                        {/* Timestamp Badge */}
                        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/40 px-2.5 py-1 rounded-lg border border-border/40 shrink-0">
                          <Calendar className="h-3 w-3 text-muted-foreground/70" />
                          <span className="font-medium">
                            {event.timestamp
                              ? new Date(event.timestamp).toLocaleDateString("en-US", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "N/A"}
                          </span>
                          {event.timestamp && (
                            <>
                              <span className="text-muted-foreground/40">•</span>
                              <Clock className="h-3 w-3 text-muted-foreground/70" />
                              <span className="font-medium">
                                {new Date(event.timestamp).toLocaleTimeString("en-US", {
                                  hour: "numeric",
                                  minute: "2-digit",
                                  hour12: true,
                                })}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Comment / Remarks */}
                      {comment ? (
                        <div className="mt-3 p-3 rounded-xl bg-muted/40 border border-border/50 text-xs space-y-1.5">
                          <div className="flex items-center gap-1.5 font-bold text-foreground">
                            <MessageSquare className="h-3.5 w-3.5 text-primary shrink-0" />
                            Activity Remarks
                          </div>
                          <p className="text-muted-foreground leading-relaxed italic pl-5 border-l-2 border-primary/30">
                            &ldquo;{comment}&rdquo;
                          </p>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-12 text-center border-2 border-dashed rounded-2xl bg-muted/10">
            <div className="h-12 w-12 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-3 text-muted-foreground">
              <History className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-foreground text-sm">Initial Submission Stage</h3>
            <p className="text-xs text-muted-foreground max-w-xs mx-auto mt-1">
              This concept note was submitted on{" "}
              {new Date(note.submittedBy?.submittedAt ?? note.createdAt).toLocaleDateString()}. Further review events will be logged here automatically.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

