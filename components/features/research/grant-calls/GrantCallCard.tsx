"use client";

import Link from "next/link";
import { format, isAfter, isBefore, parseISO } from "date-fns";
import {
  Calendar,
  Clock,
  ArrowUpRight,
  Banknote,
  GraduationCap,
  Layers,
  ExternalLink,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { GrantImageWithFallback } from "./GrantImageWithFallback";
import { cn } from "@/lib/utils";
import type { GrantCall } from "@/types/grant-call";

interface GrantCallCardProps {
  call: GrantCall;
  viewMode?: "grid" | "list";
}

export function isGrantCallOpen(call: GrantCall): boolean {
  const status = (call.status ?? "").toLowerCase();
  if (status && status !== "published" && status !== "open") return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (call.openDate) {
    const openDate = parseISO(call.openDate);
    openDate.setHours(0, 0, 0, 0);
    if (isBefore(today, openDate)) return false;
  }

  if (call.closeDate) {
    const closeDate = parseISO(call.closeDate);
    closeDate.setHours(23, 59, 59, 999);
    if (isAfter(today, closeDate)) return false;
  }

  return true;
}

export function getGrantCallDeadlineInfo(call: GrantCall) {
  const deadline = call.closeDate ? parseISO(call.closeDate) : null;
  if (!deadline || Number.isNaN(deadline.getTime())) {
    return { deadline: null, daysRemaining: null, isClosingSoon: false };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  deadline.setHours(23, 59, 59, 999);

  const daysRemaining = Math.ceil(
    (deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  );

  return {
    deadline,
    daysRemaining,
    isClosingSoon: daysRemaining >= 0 && daysRemaining <= 14,
  };
}

export function formatBudget(budget: GrantCall["budget"]): string {
  if (budget === null || budget === undefined || budget === "") return "";
  const numericBudget = typeof budget === "string" ? Number(budget) : budget;
  if (Number.isNaN(numericBudget)) return String(budget);
  return `ETB ${numericBudget.toLocaleString()}`;
}

export function stripHtmlTags(html?: string | null): string {
  if (!html) return "";
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function GrantCallCard({ call, viewMode = "grid" }: GrantCallCardProps) {
  const isOpen = isGrantCallOpen(call);
  const { deadline, daysRemaining, isClosingSoon } = getGrantCallDeadlineInfo(call);
  const proposalTypes = call.proposalTypes ?? [];
  const budgetStr = formatBudget(call.budget);
  const descriptionSnippet =
    stripHtmlTags(call.shortDescription) ||
    stripHtmlTags(call.description) ||
    "Funding opportunity for research and strategic policy development.";

  const statusLabel = isOpen ? "Open" : "Closed";
  const statusColor = isOpen
    ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-700"
    : "bg-muted text-muted-foreground border-border";

  // List View Mode
  if (viewMode === "list") {
    return (
      <Card className="group border-border/70 bg-card hover:border-primary/40 hover:shadow-md transition-shadow duration-150 rounded-2xl overflow-hidden w-full contain-paint p-0 pb-0 gap-0">
        <div className="flex flex-col sm:flex-row items-stretch">
          {/* List View Thumbnail */}
          <div className="relative w-full sm:w-56 md:w-72 shrink-0 bg-muted aspect-[16/9] sm:aspect-auto sm:self-stretch min-h-[160px] sm:min-h-full overflow-hidden">
            <GrantImageWithFallback
              src={call.thumbnailImage || call.bannerImage}
              alt={call.title}
              fallbackSrc="/grant-call.png"
              containerClassName="absolute inset-0 w-full h-full"
              className="group-hover:scale-105 transition-transform duration-300 ease-out object-cover w-full h-full"
            />
            {/* Status overlay */}
            <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 z-10">
              <Badge
                variant="outline"
                className={cn(
                  "font-semibold text-[11px] px-2.5 py-0.5 shadow-sm border",
                  statusColor,
                )}
              >
                {isOpen && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse inline-block" />
                )}
                {statusLabel}
              </Badge>

              {isOpen && isClosingSoon && daysRemaining !== null && (
                <Badge
                  variant="outline"
                  className="bg-amber-500 text-amber-950 font-bold border-amber-400 text-[10px] px-2 py-0.5 shadow-sm flex items-center gap-1"
                >
                  <Clock className="w-3 h-3" />
                  {daysRemaining === 0 ? "Closes Today" : `${daysRemaining}d left`}
                </Badge>
              )}
            </div>
          </div>

          {/* List Content */}
          <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3 min-w-0">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {call.currentYear && (
                    <Badge
                      variant="secondary"
                      className="text-[10px] font-semibold bg-primary/5 text-primary border border-primary/20 px-2 py-0.5"
                    >
                      <GraduationCap className="w-3 h-3 mr-1 inline-block" />
                      {call.currentYear}
                    </Badge>
                  )}
                  {proposalTypes.map((type) => (
                    <Badge
                      key={type.id}
                      variant="outline"
                      className="text-[10px] text-muted-foreground px-2 py-0.5 max-w-[150px] truncate"
                    >
                      <Layers className="w-2.5 h-2.5 mr-1 inline-block opacity-70 shrink-0" />
                      <span className="truncate">{type.name}</span>
                    </Badge>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>
                      {deadline ? format(deadline, "MMM d, yyyy") : "Open until filled"}
                    </span>
                  </div>
                  {budgetStr && (
                    <div className="flex items-center gap-1 font-medium text-foreground">
                      <Banknote className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{budgetStr}</span>
                    </div>
                  )}
                </div>
              </div>

              <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors duration-150 leading-snug">
                <Link href={`/research/grant-calls/${call.id}`}>
                  {call.title}
                </Link>
              </h3>

              <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                {descriptionSnippet}
              </p>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-border/50">
              <div className="text-[11px] text-muted-foreground hidden sm:block">
                View eligibility criteria & application guidelines
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="rounded-xl h-8 text-xs font-medium flex-1 sm:flex-initial"
                >
                  <Link href={`/research/grant-calls/${call.id}`}>
                    <span>View Details</span>
                    <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
                  </Link>
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  asChild
                  title="Open in new tab"
                  className="rounded-xl h-8 w-8 p-0 text-muted-foreground hover:text-foreground shrink-0"
                >
                  <Link
                    href={`/research/grant-calls/${call.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span className="sr-only">Open in new tab</span>
                  </Link>
                </Button>

                {isOpen && (
                  <Button
                    size="sm"
                    className="rounded-xl h-8 text-xs font-semibold px-3.5 bg-primary hover:bg-primary/90 flex-1 sm:flex-initial"
                    asChild
                  >
                    <Link
                      href={`/research/proposals/my-proposals/new?callId=${call.id}`}
                    >
                      Apply Now
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  // Grid View Mode (Default)
  return (
    <Card className="group flex flex-col h-full overflow-hidden border-border/70 bg-card hover:border-primary/40 hover:shadow-lg transition-shadow duration-150 rounded-2xl w-full contain-paint p-0 pb-0 gap-0">
      {/* Card Image Banner */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
        <GrantImageWithFallback
          src={call.thumbnailImage || call.bannerImage}
          alt={call.title}
          fallbackSrc="/grant-call.png"
          className="group-hover:scale-105 transition-transform duration-300 ease-out"
        />

        {/* Status Badge Overlay */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 z-10">
          <Badge
            variant="outline"
            className={cn(
              "font-semibold text-[11px] px-2.5 py-0.5 shadow-sm border",
              statusColor,
            )}
          >
            {isOpen && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse inline-block" />
            )}
            {statusLabel}
          </Badge>

          {isOpen && isClosingSoon && daysRemaining !== null && (
            <Badge
              variant="outline"
              className="bg-amber-500 text-amber-950 font-bold border-amber-400 text-[10px] px-2 py-0.5 shadow-sm flex items-center gap-1"
            >
              <Clock className="w-3 h-3" />
              {daysRemaining === 0 ? "Closes Today" : `${daysRemaining}d left`}
            </Badge>
          )}
        </div>

        {/* Academic Year Tag Overlay & New Tab link */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
          {call.currentYear && (
            <Badge
              variant="secondary"
              className="bg-card/95 text-foreground text-[10px] font-medium shadow-sm border border-border/60"
            >
              <GraduationCap className="w-3 h-3 mr-1 text-primary inline-block" />
              {call.currentYear}
            </Badge>
          )}
          <Link
            href={`/research/grant-calls/${call.id}`}
            target="_blank"
            rel="noopener noreferrer"
            title="Open in new tab"
            className="p-1 rounded-md bg-card/95 hover:bg-card text-muted-foreground hover:text-foreground shadow-sm border border-border/50 transition-colors"
          >
            <ExternalLink className="w-3 h-3" />
            <span className="sr-only">Open in new tab</span>
          </Link>
        </div>
      </div>

      {/* Card Body */}
      <CardContent className="p-4 sm:p-5 flex flex-1 flex-col justify-between space-y-4">
        <div className="space-y-2.5">
          {/* Proposal Types Pills */}
          {proposalTypes.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {proposalTypes.slice(0, 2).map((type) => (
                <Badge
                  key={type.id}
                  variant="secondary"
                  className="bg-primary/5 text-primary border border-primary/20 text-[10px] font-medium px-2 py-0.5 rounded-md max-w-[140px] truncate"
                >
                  <Layers className="w-2.5 h-2.5 mr-1 inline-block opacity-70 shrink-0" />
                  <span className="truncate">{type.name}</span>
                </Badge>
              ))}
              {proposalTypes.length > 2 && (
                <Badge
                  variant="outline"
                  className="text-[10px] text-muted-foreground font-medium px-1.5 py-0.5 rounded-md"
                >
                  +{proposalTypes.length - 2} more
                </Badge>
              )}
            </div>
          )}

          {/* Title */}
          <div>
            <h3 className="text-base font-bold leading-snug line-clamp-2 text-foreground group-hover:text-primary transition-colors duration-150">
              <Link href={`/research/grant-calls/${call.id}`}>{call.title}</Link>
            </h3>
          </div>

          {/* Clean Description Preview */}
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            {descriptionSnippet}
          </p>
        </div>

        {/* Metadata & Actions */}
        <div className="space-y-3 pt-2">
          {/* Key Meta row: Wrap-friendly */}
          <div className="flex flex-wrap items-center justify-between gap-y-1.5 gap-x-2 pt-2 border-t border-border/60 text-xs">
            <div className="flex items-center gap-1.5 text-muted-foreground min-w-0">
              <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className="truncate">
                {deadline ? format(deadline, "MMM d, yyyy") : "Open until filled"}
              </span>
            </div>

            {budgetStr ? (
              <div className="flex items-center gap-1.5 text-muted-foreground min-w-0 font-medium text-foreground ml-auto">
                <Banknote className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate font-semibold">{budgetStr}</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-muted-foreground text-[11px] ml-auto">
                <span>Funding Available</span>
              </div>
            )}
          </div>

          {/* Action Buttons: Responsive */}
          <div className="flex items-center gap-2 pt-1">
            <Button
              variant="outline"
              size="sm"
              className={cn(
                "h-9 rounded-xl font-medium text-xs transition-colors duration-150 min-w-0",
                isOpen ? "flex-1" : "w-full",
              )}
              asChild
            >
              <Link href={`/research/grant-calls/${call.id}`}>
                <span className="truncate">View Details</span>
                <ArrowUpRight className="w-3.5 h-3.5 ml-1 shrink-0" />
              </Link>
            </Button>

            {isOpen && (
              <Button
                size="sm"
                className="flex-1 min-w-0 h-9 rounded-xl font-semibold text-xs shadow-sm bg-primary hover:bg-primary/90 text-primary-foreground transition-colors duration-150"
                asChild
              >
                <Link
                  href={`/research/proposals/my-proposals/new?callId=${call.id}`}
                >
                  <span className="truncate">Apply Now</span>
                </Link>
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
