import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/layout/sidebar";
import InquiryTable from "@/components/inquiry/inquiry-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, RefreshCw, Download } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Inbox() {
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();

  const { data: inquiries = [], isLoading, refetch } = useQuery({
    queryKey: [`/api/inquiries?status=${statusFilter}`],
    enabled: true
  });

  const statusCounts = {
    ALL: inquiries.length,
    NEW: inquiries.filter((i: any) => i.status === 'NEW').length,
    EXTRACTED: inquiries.filter((i: any) => i.status === 'EXTRACTED').length,
    READY: inquiries.filter((i: any) => i.status === 'READY').length,
    PRICED: inquiries.filter((i: any) => i.status === 'PRICED').length,
    ESCALATED: inquiries.filter((i: any) => i.status === 'ESCALATED').length,
    SENT: inquiries.filter((i: any) => i.status === 'SENT').length,
  };

  const handlePollEmails = async () => {
    try {
      await apiRequest("POST", "/api/inboxes/imap/poll-now");
      toast({
        title: "Success",
        description: "Email polling initiated",
      });
      refetch();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to poll emails",
        variant: "destructive",
      });
    }
  };

  const todaysStats = {
    inquiries: inquiries.filter((i: any) => {
      const today = new Date().toDateString();
      return new Date(i.createdAt).toDateString() === today;
    }).length,
    processingTime: "2.4h",
    acceptance: "87%",
    escalation: "12%"
  };

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      
      <div className="pl-64">
        {/* Header */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-foreground">Freight Inquiries</h1>
              <p className="text-sm text-muted-foreground">Manage India → Germany air freight requests</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  type="text"
                  placeholder="Search inquiries..."
                  className="pl-10 w-64"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  data-testid="input-search"
                />
              </div>
              
              <Button onClick={handlePollEmails} data-testid="button-poll-emails">
                <RefreshCw className="mr-2 h-4 w-4" />
                Poll Emails
              </Button>
              <Button variant="outline" data-testid="button-export">
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>
            </div>
          </div>
        </header>

        {/* Filters and Stats */}
        <div className="p-6 bg-background">
          {/* Status Filters */}
          <div className="flex flex-wrap gap-2 mb-6">
            {Object.entries(statusCounts).map(([status, count]) => (
              <Button
                key={status}
                variant={statusFilter === status ? "default" : "outline"}
                size="sm"
                onClick={() => setStatusFilter(status)}
                className={`status-badge ${statusFilter === status ? 'bg-primary text-primary-foreground' : ''}`}
                data-testid={`filter-${status.toLowerCase()}`}
              >
                {status === 'ALL' ? 'All' : status.charAt(0) + status.slice(1).toLowerCase()} ({count})
              </Button>
            ))}
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Today's Inquiries</p>
                    <p className="text-2xl font-semibold text-foreground" data-testid="stat-todays-inquiries">{todaysStats.inquiries}</p>
                  </div>
                  <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                    <i className="fas fa-envelope text-blue-600 dark:text-blue-400"></i>
                  </div>
                </div>
                <p className="text-xs text-accent mt-1">+2 from yesterday</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Avg. Processing Time</p>
                    <p className="text-2xl font-semibold text-foreground" data-testid="stat-processing-time">{todaysStats.processingTime}</p>
                  </div>
                  <div className="w-10 h-10 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                    <i className="fas fa-clock text-green-600 dark:text-green-400"></i>
                  </div>
                </div>
                <p className="text-xs text-accent mt-1">-15min improvement</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Quote Acceptance</p>
                    <p className="text-2xl font-semibold text-foreground" data-testid="stat-acceptance">{todaysStats.acceptance}</p>
                  </div>
                  <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center">
                    <i className="fas fa-chart-line text-purple-600 dark:text-purple-400"></i>
                  </div>
                </div>
                <p className="text-xs text-accent mt-1">+3% this week</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Escalation Rate</p>
                    <p className="text-2xl font-semibold text-foreground" data-testid="stat-escalation">{todaysStats.escalation}</p>
                  </div>
                  <div className="w-10 h-10 bg-red-100 dark:bg-red-900 rounded-lg flex items-center justify-center">
                    <i className="fas fa-exclamation-triangle text-red-600 dark:text-red-400"></i>
                  </div>
                </div>
                <p className="text-xs text-destructive mt-1">+1% from target</p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Inquiries Table */}
        <div className="px-6 pb-6">
          <InquiryTable 
            inquiries={inquiries} 
            isLoading={isLoading}
            searchQuery={searchQuery}
            statusFilter={statusFilter}
          />
        </div>
      </div>
    </div>
  );
}
