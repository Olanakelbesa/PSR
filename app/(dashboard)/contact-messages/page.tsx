"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  Inbox,
  Loader2,
  Mail,
  MailOpen,
  MoreHorizontal,
  Paperclip,
  Phone,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
  User,
} from "lucide-react";
import { PageContainer } from "@/components/layout";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ContactUsMessage,
  deleteContactUsMessage,
  getContactUsMessages,
  updateContactUsMessage,
} from "@/api/services/contact-us.service";

export default function ContactMessagesAdminPage() {
  const [messages, setMessages] = useState<ContactUsMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "unread" | "read" | "responded" | "attachments"
  >("all");

  // Column visibility state
  const [columnVisibility, setColumnVisibility] = useState({
    sender: true,
    subject: true,
    status: true,
    dateSent: true,
    attachment: true,
    actions: true,
  });

  // Selected message for details view modal
  const [selectedMessage, setSelectedMessage] = useState<ContactUsMessage | null>(null);

  // Selected message for delete confirmation dialog
  const [deleteTarget, setDeleteTarget] = useState<ContactUsMessage | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Action status updates
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const fetchMessages = useCallback(async (showRefreshSpinner = false) => {
    if (showRefreshSpinner) setIsRefreshing(true);
    else setIsLoading(true);
    setErrorMessage(null);

    try {
      const data = await getContactUsMessages();
      setMessages(data);
    } catch (err) {
      console.error("Failed to load contact messages:", err);
      setErrorMessage("Could not load contact messages. Please try again.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  // Read status helper
  function isMessageRead(msg: ContactUsMessage) {
    return Boolean(msg.is_read || msg.isRead || msg.responded);
  }

  // Derived metrics
  const totalCount = messages.length;
  const unreadCount = messages.filter((m) => !isMessageRead(m)).length;
  const readPendingCount = messages.filter((m) => isMessageRead(m) && !m.responded).length;
  const respondedCount = messages.filter((m) => m.responded).length;
  const withAttachmentCount = messages.filter((m) => Boolean(m.attachment)).length;

  // Filtered messages list
  const filteredMessages = messages.filter((msg) => {
    // Status & Attachment filter
    if (statusFilter === "unread" && isMessageRead(msg)) return false;
    if (statusFilter === "read" && (!isMessageRead(msg) || msg.responded)) return false;
    if (statusFilter === "responded" && !msg.responded) return false;
    if (statusFilter === "attachments" && !msg.attachment) return false;

    // Search filter
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const nameMatch = msg.name?.toLowerCase().includes(q);
    const emailMatch = msg.email?.toLowerCase().includes(q);
    const subjectMatch = msg.subject?.toLowerCase().includes(q);
    const messageMatch = msg.message?.toLowerCase().includes(q);

    return nameMatch || emailMatch || subjectMatch || messageMatch;
  });

  // Open message detail modal and automatically mark as read
  async function handleOpenMessage(msg: ContactUsMessage) {
    setSelectedMessage(msg);

    if (!isMessageRead(msg)) {
      // Optimistic update
      setMessages((prev) =>
        prev.map((item) =>
          item.id === msg.id ? { ...item, is_read: true, isRead: true } : item
        )
      );

      try {
        await updateContactUsMessage(msg.id, { is_read: true });
      } catch (err) {
        console.error("Failed to mark message as read:", err);
      }
    }
  }

  // Toggle Read / Unread status
  async function handleToggleRead(msg: ContactUsMessage) {
    setUpdatingId(msg.id);
    const currentRead = isMessageRead(msg);
    const nextRead = !currentRead;

    try {
      const updated = await updateContactUsMessage(msg.id, { is_read: nextRead });
      setMessages((prev) =>
        prev.map((item) =>
          item.id === msg.id ? { ...item, is_read: nextRead, isRead: nextRead, ...updated } : item
        )
      );
      if (selectedMessage?.id === msg.id) {
        setSelectedMessage((prev) =>
          prev ? { ...prev, is_read: nextRead, isRead: nextRead } : null
        );
      }
    } catch (err) {
      console.error("Failed to update read status:", err);
    } finally {
      setUpdatingId(null);
    }
  }

  // Toggle message responded state
  async function handleToggleResponded(msg: ContactUsMessage) {
    setUpdatingId(msg.id);
    const nextState = !msg.responded;

    try {
      const updated = await updateContactUsMessage(msg.id, { responded: nextState, is_read: true });
      setMessages((prev) =>
        prev.map((item) =>
          item.id === msg.id ? { ...item, responded: nextState, is_read: true, isRead: true, ...updated } : item
        )
      );
      if (selectedMessage?.id === msg.id) {
        setSelectedMessage((prev) =>
          prev ? { ...prev, responded: nextState, is_read: true, isRead: true } : null
        );
      }
    } catch (err) {
      console.error("Failed to update message status:", err);
    } finally {
      setUpdatingId(null);
    }
  }

  // Delete message
  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setIsDeleting(true);

    try {
      await deleteContactUsMessage(deleteTarget.id);
      setMessages((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      if (selectedMessage?.id === deleteTarget.id) {
        setSelectedMessage(null);
      }
      setDeleteTarget(null);
    } catch (err) {
      console.error("Failed to delete message:", err);
    } finally {
      setIsDeleting(false);
    }
  }

  function handleCopyEmail(email: string) {
    navigator.clipboard.writeText(email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  }

  function formatDate(rawDate?: string | null) {
    if (!rawDate) return "N/A";
    try {
      const d = new Date(rawDate);
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }).format(d);
    } catch {
      return rawDate;
    }
  }

  function getInitials(name?: string) {
    if (!name) return "U";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  return (
    <PageContainer
      title="Contact Messages"
      description="View, track read status, filter, respond to, and manage messages sent from the public Contact Us page."
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => fetchMessages(true)}
          disabled={isRefreshing || isLoading}
          className="rounded-xl"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      }
    >
      {/* Metrics Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {/* Total */}
        <Card
          onClick={() => setStatusFilter("all")}
          className={`cursor-pointer transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 select-none ${
            statusFilter === "all"
              ? "ring-2 ring-primary border-primary bg-primary/5"
              : "border-border/60 bg-card hover:border-primary/40"
          }`}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Total Messages
            </CardTitle>
            <Inbox className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCount}</div>
            <p className="text-xs text-muted-foreground mt-1">All contact submissions</p>
          </CardContent>
        </Card>

        {/* Unread (New) */}
        <Card
          onClick={() => setStatusFilter("unread")}
          className={`cursor-pointer transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 select-none ${
            statusFilter === "unread"
              ? "ring-2 ring-blue-500 border-blue-500 bg-blue-500/15"
              : "border-blue-500/30 bg-blue-500/5 hover:border-blue-500/50"
          }`}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500" />
              </span>
              Unread (New)
            </CardTitle>
            <Mail className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">
              {unreadCount}
            </div>
            <p className="text-xs text-blue-600/80 dark:text-blue-400/80 mt-1">
              Newly received messages
            </p>
          </CardContent>
        </Card>

        {/* Read (Pending Response) */}
        <Card
          onClick={() => setStatusFilter("read")}
          className={`cursor-pointer transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 select-none ${
            statusFilter === "read"
              ? "ring-2 ring-amber-500 border-amber-500 bg-amber-500/15"
              : "border-amber-500/20 bg-amber-500/5 hover:border-amber-500/40"
          }`}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Read (Pending)
            </CardTitle>
            <MailOpen className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-700 dark:text-amber-300">
              {readPendingCount}
            </div>
            <p className="text-xs text-amber-600/80 dark:text-amber-400/80 mt-1">
              Opened, awaiting reply
            </p>
          </CardContent>
        </Card>

        {/* Responded */}
        <Card
          onClick={() => setStatusFilter("responded")}
          className={`cursor-pointer transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 select-none ${
            statusFilter === "responded"
              ? "ring-2 ring-emerald-500 border-emerald-500 bg-emerald-500/15"
              : "border-emerald-500/20 bg-emerald-500/5 hover:border-emerald-500/40"
          }`}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Responded
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
              {respondedCount}
            </div>
            <p className="text-xs text-emerald-600/80 dark:text-emerald-400/80 mt-1">
              Completed follow-ups
            </p>
          </CardContent>
        </Card>

        {/* With Attachments */}
        <Card
          onClick={() => setStatusFilter("attachments")}
          className={`cursor-pointer transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 select-none ${
            statusFilter === "attachments"
              ? "ring-2 ring-primary border-primary bg-primary/5"
              : "border-border/60 bg-card hover:border-primary/40"
          }`}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Attachments
            </CardTitle>
            <Paperclip className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{withAttachmentCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Files attached</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Card */}
      <Card className="border-border/80 bg-card shadow-md overflow-hidden">
        <CardHeader className="border-b border-border/60 p-4 sm:p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Filter Tabs */}
            <Tabs
              value={statusFilter}
              onValueChange={(val) => setStatusFilter(val as typeof statusFilter)}
              className="w-full md:w-auto"
            >
              <TabsList className="grid w-full grid-cols-5 md:w-auto rounded-xl">
                <TabsTrigger value="all" className="rounded-lg text-xs font-semibold">
                  All ({totalCount})
                </TabsTrigger>
                <TabsTrigger value="unread" className="rounded-lg text-xs font-semibold">
                  Unread ({unreadCount})
                </TabsTrigger>
                <TabsTrigger value="read" className="rounded-lg text-xs font-semibold">
                  Read ({readPendingCount})
                </TabsTrigger>
                <TabsTrigger value="responded" className="rounded-lg text-xs font-semibold">
                  Responded ({respondedCount})
                </TabsTrigger>
                <TabsTrigger value="attachments" className="rounded-lg text-xs font-semibold">
                  Attachments ({withAttachmentCount})
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Controls: Search Bar & Column Toggle Dropdown */}
            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="relative flex-1 md:w-72">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search sender, email, subject..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-10 rounded-xl bg-background/60"
                />
              </div>

              {/* Column Visibility Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-10 rounded-xl gap-2 font-semibold">
                    <SlidersHorizontal className="h-4 w-4" />
                    <span className="hidden sm:inline">Columns</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 rounded-xl">
                  <DropdownMenuLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Toggle Columns
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuCheckboxItem
                    checked={columnVisibility.sender}
                    onCheckedChange={(val) =>
                      setColumnVisibility((prev) => ({ ...prev, sender: val }))
                    }
                    className="text-xs font-medium"
                  >
                    Sender
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuCheckboxItem
                    checked={columnVisibility.subject}
                    onCheckedChange={(val) =>
                      setColumnVisibility((prev) => ({ ...prev, subject: val }))
                    }
                    className="text-xs font-medium"
                  >
                    Subject
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuCheckboxItem
                    checked={columnVisibility.status}
                    onCheckedChange={(val) =>
                      setColumnVisibility((prev) => ({ ...prev, status: val }))
                    }
                    className="text-xs font-medium"
                  >
                    Status
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuCheckboxItem
                    checked={columnVisibility.dateSent}
                    onCheckedChange={(val) =>
                      setColumnVisibility((prev) => ({ ...prev, dateSent: val }))
                    }
                    className="text-xs font-medium"
                  >
                    Date Sent
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuCheckboxItem
                    checked={columnVisibility.attachment}
                    onCheckedChange={(val) =>
                      setColumnVisibility((prev) => ({ ...prev, attachment: val }))
                    }
                    className="text-xs font-medium"
                  >
                    Attachment
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuCheckboxItem
                    checked={columnVisibility.actions}
                    onCheckedChange={(val) =>
                      setColumnVisibility((prev) => ({ ...prev, actions: val }))
                    }
                    className="text-xs font-medium"
                  >
                    Actions
                  </DropdownMenuCheckboxItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-6 space-y-4">
          {errorMessage && (
            <div className="p-4 m-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {isLoading ? (
            <div className="p-12 text-center text-muted-foreground space-y-3">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
              <p className="text-sm font-medium">Loading contact messages...</p>
            </div>
          ) : filteredMessages.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground space-y-3">
              <Inbox className="h-10 w-10 mx-auto text-muted-foreground/50" />
              <p className="text-base font-semibold text-foreground">No messages found</p>
              <p className="text-xs max-w-sm mx-auto">
                {searchQuery
                  ? "No contact messages matched your search query. Try clearing your search."
                  : "No contact messages found in this category."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    {columnVisibility.sender && <TableHead>Sender</TableHead>}
                    {columnVisibility.subject && <TableHead>Subject</TableHead>}
                    {columnVisibility.status && <TableHead>Status</TableHead>}
                    {columnVisibility.dateSent && <TableHead>Date Sent</TableHead>}
                    {columnVisibility.attachment && <TableHead>Attachment</TableHead>}
                    {columnVisibility.actions && (
                      <TableHead className="w-12 text-right">Actions</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMessages.map((msg) => {
                    const dateFormatted = formatDate(msg.createdAt || msg.created_at);
                    const isRead = isMessageRead(msg);
                    const isUnread = !isRead;

                    return (
                      <TableRow
                        key={msg.id}
                        className={`group transition-colors cursor-pointer ${
                          isUnread
                            ? "bg-blue-500/5 hover:bg-blue-500/10 font-semibold"
                            : "hover:bg-muted/40 text-muted-foreground"
                        }`}
                        onClick={() => handleOpenMessage(msg)}
                      >
                        {/* Sender */}
                        {columnVisibility.sender && (
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="relative">
                                <Avatar className="h-9 w-9 border border-border">
                                  <AvatarFallback
                                    className={
                                      isUnread
                                        ? "bg-blue-500 text-white font-bold text-xs"
                                        : "bg-muted text-muted-foreground text-xs"
                                    }
                                  >
                                    {getInitials(msg.name)}
                                  </AvatarFallback>
                                </Avatar>
                                {isUnread && (
                                  <span className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-blue-500 ring-2 ring-background" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p
                                  className={`text-sm truncate ${
                                    isUnread ? "font-bold text-foreground" : "font-medium text-foreground/90"
                                  }`}
                                >
                                  {msg.name}
                                </p>
                                <p className="text-xs text-muted-foreground truncate">
                                  {msg.email}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                        )}

                        {/* Subject ONLY (No Excerpt) */}
                        {columnVisibility.subject && (
                          <TableCell className="max-w-md">
                            <p
                              className={`text-sm truncate ${
                                isUnread ? "font-bold text-foreground" : "font-semibold text-foreground/90"
                              }`}
                            >
                              {msg.subject}
                            </p>
                          </TableCell>
                        )}

                        {/* Status */}
                        {columnVisibility.status && (
                          <TableCell onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center gap-1.5">
                              {msg.responded ? (
                                <Badge
                                  variant="outline"
                                  className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 gap-1"
                                >
                                  <CheckCircle2 className="h-3 w-3" />
                                  Responded
                                </Badge>
                              ) : isRead ? (
                                <Badge
                                  variant="outline"
                                  className="border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400 gap-1"
                                >
                                  <MailOpen className="h-3 w-3" />
                                  Read
                                </Badge>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className="border-blue-500/40 bg-blue-500/15 text-blue-700 dark:text-blue-300 gap-1 animate-pulse"
                                >
                                  <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                                  New
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                        )}

                        {/* Date Sent */}
                        {columnVisibility.dateSent && (
                          <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                            {dateFormatted}
                          </TableCell>
                        )}

                        {/* Attachment */}
                        {columnVisibility.attachment && (
                          <TableCell onClick={(e) => e.stopPropagation()}>
                            {msg.attachment ? (
                              <a
                                href={msg.attachment}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline bg-primary/5 border border-primary/20 px-2.5 py-1 rounded-lg"
                              >
                                <Paperclip className="h-3.5 w-3.5" />
                                View file
                              </a>
                            ) : (
                              <span className="text-xs text-muted-foreground/60">—</span>
                            )}
                          </TableCell>
                        )}

                        {/* Actions Dropdown */}
                        {columnVisibility.actions && (
                          <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-48 rounded-xl">
                                <DropdownMenuItem onClick={() => handleOpenMessage(msg)}>
                                  <Eye className="mr-2 h-4 w-4" />
                                  View Details
                                </DropdownMenuItem>

                                <DropdownMenuItem
                                  disabled={updatingId === msg.id}
                                  onClick={() => handleToggleRead(msg)}
                                >
                                  {isRead ? (
                                    <>
                                      <Mail className="mr-2 h-4 w-4" />
                                      Mark as Unread
                                    </>
                                  ) : (
                                    <>
                                      <MailOpen className="mr-2 h-4 w-4 text-blue-500" />
                                      Mark as Read
                                    </>
                                  )}
                                </DropdownMenuItem>

                                <DropdownMenuItem
                                  disabled={updatingId === msg.id}
                                  onClick={() => handleToggleResponded(msg)}
                                >
                                  {msg.responded ? (
                                    <>
                                      <Clock className="mr-2 h-4 w-4 text-amber-500" />
                                      Mark as Pending
                                    </>
                                  ) : (
                                    <>
                                      <CheckCircle2 className="mr-2 h-4 w-4 text-emerald-500" />
                                      Mark as Responded
                                    </>
                                  )}
                                </DropdownMenuItem>

                                <DropdownMenuItem asChild>
                                  <a
                                    href={`mailto:${msg.email}?subject=Re: ${encodeURIComponent(
                                      msg.subject
                                    )}`}
                                  >
                                    <Mail className="mr-2 h-4 w-4" />
                                    Reply via Email
                                  </a>
                                </DropdownMenuItem>

                                <DropdownMenuSeparator />

                                <DropdownMenuItem
                                  className="text-destructive focus:text-destructive"
                                  onClick={() => setDeleteTarget(msg)}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete Message
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Enhanced Message Detail View Dialog */}
      <Dialog open={Boolean(selectedMessage)} onOpenChange={(open) => !open && setSelectedMessage(null)}>
        {selectedMessage && (
          <DialogContent className="max-w-2xl rounded-2xl p-6 sm:p-7 space-y-6">
            {/* Modal Header */}
            <DialogHeader className="space-y-3 border-b border-border pb-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pr-8">
                <div className="flex items-center gap-2">
                  {selectedMessage.responded ? (
                    <Badge
                      variant="outline"
                      className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 gap-1.5 px-2.5 py-0.5 text-xs font-semibold"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Responded
                    </Badge>
                  ) : isMessageRead(selectedMessage) ? (
                    <Badge
                      variant="outline"
                      className="border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400 gap-1.5 px-2.5 py-0.5 text-xs font-semibold"
                    >
                      <MailOpen className="h-3.5 w-3.5" />
                      Read (Pending)
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="border-blue-500/40 bg-blue-500/15 text-blue-700 dark:text-blue-300 gap-1.5 px-2.5 py-0.5 text-xs font-semibold"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                      New Unread
                    </Badge>
                  )}
                  <Badge variant="secondary" className="text-xs font-mono">
                    ID #{selectedMessage.id}
                  </Badge>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  {formatDate(selectedMessage.createdAt || selectedMessage.created_at)}
                </div>
              </div>

              <DialogTitle className="text-xl font-bold text-foreground leading-snug pt-1">
                {selectedMessage.subject}
              </DialogTitle>
            </DialogHeader>

            {/* Sender Information Section */}
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 p-4 rounded-xl bg-muted/30 border border-border/70 text-sm">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-primary" />
                    Sender Name
                  </span>
                  <p className="font-semibold text-foreground">
                    {selectedMessage.name}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-primary" />
                    Email Address
                  </span>
                  <div className="flex items-center gap-2">
                    <a
                      href={`mailto:${selectedMessage.email}`}
                      className="font-semibold text-primary hover:underline inline-flex items-center gap-1 truncate"
                    >
                      {selectedMessage.email}
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                    </a>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 rounded text-muted-foreground hover:text-foreground shrink-0"
                      onClick={() => handleCopyEmail(selectedMessage.email)}
                      title="Copy Email"
                    >
                      {copiedEmail ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </div>
                </div>

                {selectedMessage.phone && (
                  <div className="space-y-1 sm:col-span-2 pt-1 border-t border-border/40">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-primary" />
                      Phone Number
                    </span>
                    <p className="font-medium text-foreground">
                      {selectedMessage.phone}
                    </p>
                  </div>
                )}
              </div>

              {/* Full Message Body */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-primary" />
                  Message Content
                </span>
                <div className="p-4 rounded-xl bg-background border border-border/80 text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap max-h-72 overflow-y-auto font-sans shadow-inner">
                  {selectedMessage.message}
                </div>
              </div>

              {/* Attachment if present */}
              {selectedMessage.attachment && (
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Paperclip className="h-3.5 w-3.5 text-primary" />
                    Attachment File
                  </span>
                  <div className="flex items-center justify-between p-3.5 rounded-xl border border-primary/30 bg-primary/5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                        <FileText className="h-5 w-5" />
                      </div>
                      <span className="text-sm font-semibold truncate text-foreground">
                        {selectedMessage.attachment.split("/").pop() || "Attached File"}
                      </span>
                    </div>
                    <Button asChild size="sm" variant="outline" className="rounded-xl font-semibold">
                      <a href={selectedMessage.attachment} target="_blank" rel="noreferrer">
                        <ExternalLink className="h-4 w-4 mr-1.5" />
                        Open File
                      </a>
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Actions Footer */}
            <DialogFooter className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-border">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleToggleRead(selectedMessage)}
                  disabled={updatingId === selectedMessage.id}
                  className="rounded-xl font-semibold"
                >
                  {isMessageRead(selectedMessage) ? (
                    <>
                      <Mail className="h-4 w-4 mr-1.5" />
                      Mark Unread
                    </>
                  ) : (
                    <>
                      <MailOpen className="h-4 w-4 mr-1.5 text-blue-500" />
                      Mark Read
                    </>
                  )}
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleToggleResponded(selectedMessage)}
                  disabled={updatingId === selectedMessage.id}
                  className="rounded-xl font-semibold"
                >
                  {updatingId === selectedMessage.id ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                  ) : selectedMessage.responded ? (
                    <Clock className="h-4 w-4 mr-1.5 text-amber-500" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 mr-1.5 text-emerald-500" />
                  )}
                  {selectedMessage.responded ? "Mark Pending" : "Mark Responded"}
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <Button asChild size="sm" className="rounded-xl font-semibold">
                  <a
                    href={`mailto:${selectedMessage.email}?subject=Re: ${encodeURIComponent(
                      selectedMessage.subject
                    )}`}
                  >
                    <Mail className="h-4 w-4 mr-1.5" />
                    Reply Email
                  </a>
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  className="rounded-xl text-red-600 hover:text-red-700 hover:bg-red-500/10 font-semibold"
                  onClick={() => {
                    const target = selectedMessage;
                    setSelectedMessage(null);
                    setDeleteTarget(target);
                  }}
                >
                  <Trash2 className="h-4 w-4 mr-1.5" />
                  Delete
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        {deleteTarget && (
          <DialogContent className="max-w-md rounded-2xl">
            <DialogHeader className="space-y-2">
              <DialogTitle className="text-xl font-bold text-red-600 dark:text-red-400 flex items-center gap-2">
                <Trash2 className="h-5 w-5" />
                Delete Contact Message?
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">
                Are you sure you want to delete the message from{" "}
                <span className="font-semibold text-foreground">{deleteTarget.name}</span> (&quot;
                {deleteTarget.subject}&quot;)? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>

            <DialogFooter className="gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="rounded-xl"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="rounded-xl font-semibold"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Deleting...
                  </>
                ) : (
                  "Delete Message"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </PageContainer>
  );
}
