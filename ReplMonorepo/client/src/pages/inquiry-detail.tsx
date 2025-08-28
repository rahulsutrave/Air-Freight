import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/layout/sidebar";
import InquiryModal from "@/components/inquiry/inquiry-modal";

export default function InquiryDetail() {
  const { id } = useParams<{ id: string }>();

  const { data: inquiryData, isLoading } = useQuery({
    queryKey: ["/api/inquiries", id],
    enabled: !!id
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Sidebar />
        <div className="pl-64 p-6">
          <div className="flex items-center justify-center h-64">
            <div className="text-muted-foreground">Loading inquiry details...</div>
          </div>
        </div>
      </div>
    );
  }

  if (!inquiryData) {
    return (
      <div className="min-h-screen bg-background">
        <Sidebar />
        <div className="pl-64 p-6">
          <div className="flex items-center justify-center h-64">
            <div className="text-destructive">Inquiry not found</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <div className="pl-64">
        <InquiryModal
          inquiry={inquiryData.inquiry}
          rawMessage={inquiryData.rawMessage}
          extraction={inquiryData.extraction}
          shipment={inquiryData.shipment}
          quotes={inquiryData.quotes}
          isFullPage={true}
        />
      </div>
    </div>
  );
}
