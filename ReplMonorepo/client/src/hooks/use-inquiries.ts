import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export function useInquiries(filters?: { status?: string; limit?: number; offset?: number }) {
  return useQuery({
    queryKey: ["/api/inquiries", filters?.status || "ALL"],
    enabled: true
  });
}

export function useInquiry(id: string) {
  return useQuery({
    queryKey: ["/api/inquiries", id],
    enabled: !!id
  });
}

export function useInquiryActions(id: string) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const classifyInquiry = useMutation({
    mutationFn: () => apiRequest("POST", `/api/inquiries/${id}/classify`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inquiries"] });
      toast({
        title: "Success",
        description: "Inquiry classified successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to classify inquiry",
        variant: "destructive",
      });
    }
  });

  const escalateInquiry = useMutation({
    mutationFn: (reason: string) => 
      apiRequest("POST", `/api/inquiries/${id}/escalate`, { reason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inquiries"] });
      toast({
        title: "Success",
        description: "Inquiry escalated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to escalate inquiry",
        variant: "destructive",
      });
    }
  });

  return {
    classifyInquiry,
    escalateInquiry
  };
}
