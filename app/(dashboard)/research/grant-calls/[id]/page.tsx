"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { format, parseISO } from "date-fns";
import {
  Calendar,
  Clock,
  ArrowLeft,
  ChevronLeft,
  Banknote,
  GraduationCap,
  Layers,
  CheckCircle2,
  FileText,
  Share2,
  ShieldAlert,
  ArrowUpRight,
  Info,
} from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PageContainer } from "@/components/layout";
import { useGrantCall } from "@/lib/queries/grant-calls";
import { HtmlContentRenderer } from "@/components/research/proposal/steps/HtmlContentRenderer";
import { GrantImageWithFallback } from "@/components/features/research/grant-calls/GrantImageWithFallback";
import { GrantProposalTracksSection } from "@/components/features/research/grant-calls/GrantProposalTracksSection";
import {
  isGrantCallOpen,
  getGrantCallDeadlineInfo,
  formatBudget,
} from "@/components/features/research/grant-calls/GrantCallCard";
import { cn } from "@/lib/utils";

export default function CallDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const { data: call, isLoading, isError } = useGrantCall(id);

  const openStatus = useMemo(() => {
    if (!call) return { isOpen: false, deadline: null, daysRemaining: null, isClosingSoon: false };
    const isOpen = isGrantCallOpen(call);
    const deadlineInfo = getGrantCallDeadlineInfo(call);
    return {
      isOpen,
      ...deadlineInfo,
    };
  }, [call]);

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Grant opportunity link copied to clipboard!");
    }
  };

  if (isLoading) {
    return (
      <PageContainer>
        <div className="space-y-6 w-full max-w-full">
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-40 rounded-xl" />
          </div>
          <Skeleton className="h-56 sm:h-72 lg:h-80 w-full rounded-2xl sm:rounded-3xl" />
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px] gap-6 w-full">
            <div className="space-y-6">
              <Card className="rounded-2xl">
                <CardHeader>
                  <Skeleton className="h-6 w-48" />
                </CardHeader>
                <CardContent className="space-y-3">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-4/6" />
                </CardContent>
              </Card>
            </div>
            <div className="space-y-6">
              <Card className="rounded-2xl">
                <CardHeader>
                  <Skeleton className="h-6 w-32" />
                </CardHeader>
                <CardContent className="space-y-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </PageContainer>
    );
  }

  if (isError || !call) {
    return (
      <PageContainer>
        <div className="space-y-6 max-w-2xl mx-auto py-8">
          <Button variant="ghost" asChild className="rounded-xl">
            <Link href="/research/grant-calls">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Grant Calls
            </Link>
          </Button>
          <Card className="rounded-2xl border-dashed border-border/80 text-center p-8">
            <CardContent className="space-y-4 pt-4">
              <ShieldAlert className="h-12 w-12 text-destructive mx-auto opacity-80" />
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-foreground">
                  Grant Call Not Found
                </h2>
                <p className="text-sm text-muted-foreground">
                  The requested grant call does not exist or may have been archived.
                </p>
              </div>
              <Button asChild className="rounded-xl mt-2">
                <Link href="/research/grant-calls">Browse Opportunities</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </PageContainer>
    );
  }

  const { isOpen, deadline, daysRemaining, isClosingSoon } = openStatus;
  const proposalTypes = call.proposalTypes ?? [];
  const budgetStr = formatBudget(call.budget);
  const openDate = call.openDate ? parseISO(call.openDate) : null;
  const closeDate = call.closeDate ? parseISO(call.closeDate) : null;

  return (
    <PageContainer>
      <div className="space-y-6 w-full max-w-full">
        {/* Top Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/research/grant-calls"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1.5 rounded-lg hover:bg-accent/40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Back to All Grant Calls</span>
          </Link>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyLink}
              className="rounded-xl text-xs gap-1.5 h-8 font-medium"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Share Call</span>
            </Button>
          </div>
        </div>

        {/* Hero Banner Section */}
        <div className="relative w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-border/70 bg-card shadow-sm contain-paint">
          {/* Banner Image with Fallback */}
          <div className="relative h-52 sm:h-64 md:h-72 lg:h-80 w-full overflow-hidden bg-muted">
            <GrantImageWithFallback
              src={call.bannerImage || call.thumbnailImage}
              alt={call.title}
              fallbackSrc="/grant-banner.png"
              sizes="100vw"
              priority
            />
            {/* Subtle gradient overlay for image depth */}
            <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/40 to-transparent pointer-events-none" />

            {/* Floating Badges */}
            <div className="absolute top-4 left-4 sm:top-6 sm:left-6 flex flex-wrap items-center gap-2 z-10">
              <Badge
                variant="outline"
                className={cn(
                  "font-bold text-xs px-3 py-1 shadow-sm border",
                  isOpen
                    ? "bg-card/95 text-emerald-600 border-emerald-500/40 dark:text-emerald-400"
                    : "bg-muted text-muted-foreground border-border",
                )}
              >
                {isOpen && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2 animate-pulse inline-block" />
                )}
                {isOpen ? "Open for Application" : "Call Closed"}
              </Badge>

              {isOpen && isClosingSoon && daysRemaining !== null && (
                <Badge className="bg-amber-500 text-amber-950 font-bold border-amber-400 text-xs px-2.5 py-1 shadow-sm flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  {daysRemaining === 0
                    ? "Closes Today!"
                    : `${daysRemaining} Days Left to Apply`}
                </Badge>
              )}

              {call.currentYear && (
                <Badge
                  variant="secondary"
                  className="bg-card/95 text-foreground text-xs font-semibold shadow-sm border border-border/60"
                >
                  <GraduationCap className="w-3.5 h-3.5 mr-1 text-primary inline-block" />
                  {call.currentYear}
                </Badge>
              )}
            </div>
          </div>

          {/* Title & Quick Action Bar */}
          <div className="p-6 sm:p-8 bg-card border-t border-border/60">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3 flex-1 min-w-0">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground leading-tight">
                  {call.title}
                </h1>

                {/* Proposal Type Badges */}
                {proposalTypes.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-xs font-medium text-muted-foreground mr-1">
                      Eligible Tracks:
                    </span>
                    {proposalTypes.map((type) => (
                      <Badge
                        key={type.id}
                        variant="secondary"
                        className="bg-primary/5 text-primary border border-primary/20 text-xs font-medium px-2.5 py-0.5 rounded-lg"
                      >
                        <Layers className="w-3 h-3 mr-1 inline-block opacity-70" />
                        {type.name}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* Direct Header Action Button */}
              <div className="flex items-center gap-3 shrink-0">
                {isOpen ? (
                  <Button
                    size="lg"
                    className="rounded-xl font-bold px-6 h-12 shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90 text-primary-foreground transition-colors duration-150"
                    onClick={() => {
                      router.push(
                        `/research/proposals/my-proposals/new?callId=${call.id}`,
                      );
                    }}
                  >
                    Apply for this Grant
                    <ArrowUpRight className="ml-2 h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    size="lg"
                    disabled
                    className="rounded-xl font-semibold h-12 bg-muted text-muted-foreground cursor-not-allowed"
                  >
                    Applications Closed
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Flexible 2-Column Responsive Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start w-full">
          {/* Main Column: Overview, Eligibility, Tracks, Installments */}
          <div className="space-y-6 min-w-0">
            {/* Overview & Objective */}
            <Card className="rounded-2xl border-border/70 shadow-sm overflow-hidden bg-card">
              <CardHeader className="pb-4 border-b border-border/40">
                <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  Call Overview & Objective
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5 leading-relaxed text-sm text-muted-foreground space-y-4">
                <HtmlContentRenderer
                  content={
                    call.description ||
                    call.shortDescription ||
                    "No detailed description provided for this grant call."
                  }
                  showFullContent
                />
              </CardContent>
            </Card>

            {/* Eligibility Criteria */}
            <Card className="rounded-2xl border-border/70 shadow-sm overflow-hidden bg-card">
              <CardHeader className="pb-4 border-b border-border/40">
                <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  Eligibility Criteria & Requirements
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5 space-y-4">
                <div className="rounded-xl border border-primary/15 bg-primary/5 p-4 text-xs sm:text-sm text-foreground/90 leading-relaxed">
                  <HtmlContentRenderer
                    content={
                      call.eligibilityCriteria ||
                      "General institutional research requirements apply. Please review standard guidelines before submitting your proposal."
                    }
                    showFullContent
                  />
                </div>
              </CardContent>
            </Card>

            {/* Supported Proposal Tracks (Scalable Section) */}
            <GrantProposalTracksSection
              proposalTypes={proposalTypes}
            />

            {/* Installment Plan Structure (if available) */}
            {(call.installmentPlans ?? []).length > 0 && (
              <Card className="rounded-2xl border-border/70 shadow-sm overflow-hidden bg-card">
                <CardHeader className="pb-4 border-b border-border/40">
                  <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                    <Banknote className="h-5 w-5 text-emerald-600" />
                    Disbursement & Installment Structure
                  </CardTitle>
                  <CardDescription>
                    Grant funding is released based on milestone completion
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-5">
                  <div className="space-y-3">
                    {call.installmentPlans!.map((plan, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl border border-border/60 bg-muted/15"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-full bg-emerald-500/10 text-emerald-600 font-bold text-xs flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              {plan.installment_order
                                ? `Stage ${plan.installment_order}`
                                : `Installment ${idx + 1}`}
                            </p>
                            {plan.milestone_name && (
                              <p className="text-xs text-muted-foreground">
                                {plan.milestone_name}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="text-left sm:text-right">
                          <Badge variant="outline" className="font-semibold text-xs">
                            {plan.percentage}% Allocation
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sticky Sidebar: Timeline, Action CTA, Help */}
          <div className="space-y-6 xl:sticky xl:top-6">
            {/* Key Timeline Card */}
            <Card className="rounded-2xl border-border/70 shadow-sm bg-card overflow-hidden">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" />
                  Key Dates & Timeline
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <div className="space-y-3.5 text-xs">
                  {/* Open Date */}
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0 mt-0.5">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-muted-foreground font-medium block">
                        Call Open Date
                      </span>
                      <span className="text-sm font-bold text-foreground mt-0.5 block">
                        {openDate
                          ? format(openDate, "MMMM d, yyyy")
                          : "Not specified"}
                      </span>
                    </div>
                  </div>

                  {/* Close Date */}
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-600 shrink-0 mt-0.5">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-muted-foreground font-medium block">
                        Submission Deadline
                      </span>
                      <span className="text-sm font-bold text-foreground mt-0.5 block">
                        {closeDate
                          ? format(closeDate, "MMMM d, yyyy")
                          : "Open until filled"}
                      </span>
                    </div>
                  </div>

                  {/* Budget */}
                  {budgetStr && (
                    <div className="flex items-start gap-3 pt-2 border-t border-border/50">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600 shrink-0 mt-0.5">
                        <Banknote className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-muted-foreground font-medium block">
                          Estimated Budget
                        </span>
                        <span className="text-sm font-bold text-foreground mt-0.5 block">
                          {budgetStr}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Sticky CTA Application Card */}
            <Card className="rounded-2xl border-primary/30 bg-primary/[0.02] shadow-md overflow-hidden">
              <CardContent className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-foreground">
                    {isOpen ? "Ready to Apply?" : "Opportunity Status"}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {isOpen
                      ? "Prepare your proposal document, research team members, and budget breakdown."
                      : "The submission window for this grant call is currently closed."}
                  </p>
                </div>

                <div className="space-y-2 pt-1">
                  {isOpen ? (
                    <Button
                      size="lg"
                      className="w-full rounded-xl font-bold h-11 shadow-md bg-primary hover:bg-primary/90 text-primary-foreground text-sm transition-colors duration-150"
                      asChild
                    >
                      <Link
                        href={`/research/proposals/my-proposals/new?callId=${call.id}`}
                      >
                        Start Application
                        <ArrowUpRight className="ml-1.5 h-4 w-4" />
                      </Link>
                    </Button>
                  ) : (
                    <Button
                      size="lg"
                      variant="outline"
                      className="w-full rounded-xl font-medium h-11 text-xs"
                      asChild
                    >
                      <Link href="/research/grant-calls">
                        Explore Other Active Calls
                      </Link>
                    </Button>
                  )}

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCopyLink}
                    className="w-full rounded-xl text-xs font-semibold text-muted-foreground h-9"
                  >
                    <Share2 className="w-3.5 h-3.5 mr-2" />
                    Copy Shareable Link
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Quick Help / Note Box */}
            <div className="p-4 rounded-xl bg-muted/40 border border-border/60 text-xs text-muted-foreground space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <Info className="h-4 w-4 text-primary" />
                Need Application Help?
              </div>
              <p className="leading-relaxed text-[11px]">
                Review standard proposal templates and guidelines from the system resources before submitting.
              </p>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
