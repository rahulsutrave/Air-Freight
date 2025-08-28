import { useState } from "react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Play, MoreHorizontal, Paperclip, CheckCircle, AlertTriangle, Users } from "lucide-react";

interface Inquiry {
  id: string;
  status: string;
  subject?: string;
  fromEmail?: string;
  isIndiaToGermany: boolean;
  createdAt: string;
  confidence?: number;
}

interface InquiryTableProps {
  inquiries: Inquiry[];
  isLoading: boolean;
  searchQuery: string;
  statusFilter: string;
}

const getStatusBadge = (status: string) => {
  const statusClasses = {
    NEW: "status-new",
    EXTRACTED: "status-extracted", 
    READY: "status-ready",
    PRICED: "status-priced",
    ESCALATED: "status-escalated",
    SENT: "status-sent",
    OTHER: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"
  };
  
  return (
    <Badge className={statusClasses[status as keyof typeof statusClasses] || statusClasses.OTHER}>
      {status}
    </Badge>
  );
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'NEW':
      return <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center flex-shrink-0">
        <i className="fas fa-envelope text-blue-600 dark:text-blue-400 text-sm"></i>
      </div>;
    case 'EXTRACTED':
      return <div className="w-8 h-8 bg-yellow-100 dark:bg-yellow-900 rounded-lg flex items-center justify-center flex-shrink-0">
        <i className="fas fa-cog text-yellow-600 dark:text-yellow-400 text-sm"></i>
      </div>;
    case 'ESCALATED':
      return <div className="w-8 h-8 bg-red-100 dark:bg-red-900 rounded-lg flex items-center justify-center flex-shrink-0">
        <AlertTriangle className="text-red-600 dark:text-red-400 h-4 w-4" />
      </div>;
    default:
      return <div className="w-8 h-8 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center flex-shrink-0">
        <i className="fas fa-file text-gray-600 dark:text-gray-400 text-sm"></i>
      </div>;
  }
};

export default function InquiryTable({ 
  inquiries, 
  isLoading, 
  searchQuery, 
  statusFilter 
}: InquiryTableProps) {
  const [selectedInquiries, setSelectedInquiries] = useState<string[]>([]);

  // Filter inquiries based on search and status
  const filteredInquiries = inquiries.filter((inquiry) => {
    const matchesSearch = !searchQuery || 
      inquiry.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (inquiry.subject || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (inquiry.fromEmail || '').toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'ALL' || inquiry.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedInquiries(filteredInquiries.map(i => i.id));
    } else {
      setSelectedInquiries([]);
    }
  };

  const handleSelectInquiry = (inquiryId: string, checked: boolean) => {
    if (checked) {
      setSelectedInquiries(prev => [...prev, inquiryId]);
    } else {
      setSelectedInquiries(prev => prev.filter(id => id !== inquiryId));
    }
  };

  if (isLoading) {
    return (
      <Card className="overflow-hidden">
        <div className="p-8 text-center text-muted-foreground">
          Loading inquiries...
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-12">
                <Checkbox 
                  checked={selectedInquiries.length === filteredInquiries.length && filteredInquiries.length > 0}
                  onCheckedChange={handleSelectAll}
                  data-testid="checkbox-select-all"
                />
              </TableHead>
              <TableHead>Inquiry</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Route</TableHead>
              <TableHead>Weight</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Received</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredInquiries.map((inquiry) => (
              <TableRow 
                key={inquiry.id} 
                className="hover:bg-muted/50 cursor-pointer transition-colors"
                data-testid={`inquiry-row-${inquiry.id}`}
              >
                <TableCell>
                  <Checkbox 
                    checked={selectedInquiries.includes(inquiry.id)}
                    onCheckedChange={(checked) => handleSelectInquiry(inquiry.id, checked as boolean)}
                    onClick={(e) => e.stopPropagation()}
                    data-testid={`checkbox-inquiry-${inquiry.id}`}
                  />
                </TableCell>
                
                <TableCell>
                  <Link href={`/inquiry/${inquiry.id}`}>
                    <a className="block">
                      <div className="flex items-start gap-3">
                        {getStatusIcon(inquiry.status)}
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {inquiry.subject || `Inquiry ${inquiry.id.slice(0, 8)}`}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            From: {inquiry.fromEmail || 'Unknown'}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            {inquiry.status === 'EXTRACTED' && (
                              <span className="inline-flex items-center text-xs text-blue-600 bg-blue-100 dark:bg-blue-900 dark:text-blue-200 px-2 py-0.5 rounded">
                                <i className="fas fa-robot text-xs mr-1"></i>
                                AI Extracted
                              </span>
                            )}
                            <span className="inline-flex items-center text-xs text-orange-600 bg-orange-100 dark:bg-orange-900 dark:text-orange-200 px-2 py-0.5 rounded">
                              <Paperclip className="h-3 w-3 mr-1" />
                              2 attachments
                            </span>
                          </div>
                        </div>
                      </div>
                    </a>
                  </Link>
                </TableCell>
                
                <TableCell>
                  {getStatusBadge(inquiry.status)}
                </TableCell>
                
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">BOM</span>
                    <i className="fas fa-arrow-right text-xs text-muted-foreground"></i>
                    <span className="text-sm font-medium">FRA</span>
                  </div>
                  <p className="text-xs text-muted-foreground">Mumbai → Frankfurt</p>
                </TableCell>
                
                <TableCell>
                  <div>
                    <p className="text-sm font-medium">1,250 kg</p>
                    <p className="text-xs text-muted-foreground">15 pieces</p>
                  </div>
                </TableCell>
                
                <TableCell>
                  <div>
                    <p className="text-sm font-medium">TechExports India</p>
                    <p className="text-xs text-muted-foreground">Premium customer</p>
                  </div>
                </TableCell>
                
                <TableCell>
                  <div>
                    <p className="text-sm">{new Date(inquiry.createdAt).toLocaleDateString()}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(inquiry.createdAt).toLocaleTimeString()}
                    </p>
                  </div>
                </TableCell>
                
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Button 
                      variant="ghost" 
                      size="sm"
                      data-testid={`button-process-${inquiry.id}`}
                    >
                      {inquiry.status === 'NEW' ? (
                        <Play className="h-4 w-4 text-primary" />
                      ) : inquiry.status === 'EXTRACTED' ? (
                        <CheckCircle className="h-4 w-4 text-primary" />
                      ) : inquiry.status === 'ESCALATED' ? (
                        <Users className="h-4 w-4 text-destructive" />
                      ) : (
                        <Play className="h-4 w-4 text-primary" />
                      )}
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      data-testid={`button-more-${inquiry.id}`}
                    >
                      <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      
      {/* Pagination */}
      <div className="flex items-center justify-between px-4 py-3 border-t border-border">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">
            Showing 1-{filteredInquiries.length} of {filteredInquiries.length} inquiries
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled data-testid="button-previous">
            <i className="fas fa-chevron-left mr-1"></i>
            Previous
          </Button>
          <Button size="sm" className="bg-primary text-primary-foreground">1</Button>
          <Button variant="outline" size="sm">2</Button>
          <Button variant="outline" size="sm">3</Button>
          <Button variant="outline" size="sm" data-testid="button-next">
            Next
            <i className="fas fa-chevron-right ml-1"></i>
          </Button>
        </div>
      </div>
    </Card>
  );
}
