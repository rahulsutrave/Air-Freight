import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export function useExtraction(inquiryId: string) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const extractInquiry = useMutation({
    mutationFn: () => apiRequest("POST", `/api/inquiries/${inquiryId}/extract`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inquiries", inquiryId] });
      queryClient.invalidateQueries({ queryKey: ["/api/inquiries"] });
      toast({
        title: "Success",
        description: "Data extracted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to extract data",
        variant: "destructive",
      });
    }
  });

  const validateAndEnrich = useMutation({
    mutationFn: () => apiRequest("POST", `/api/inquiries/${inquiryId}/validate-enrich`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inquiries", inquiryId] });
      queryClient.invalidateQueries({ queryKey: ["/api/inquiries"] });
      toast({
        title: "Success",
        description: "Data validated and enriched successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to validate and enrich data",
        variant: "destructive",
      });
    }
  });

  const priceInquiry = useMutation({
    mutationFn: () => apiRequest("POST", `/api/inquiries/${inquiryId}/price`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inquiries", inquiryId] });
      queryClient.invalidateQueries({ queryKey: ["/api/inquiries"] });
      toast({
        title: "Success",
        description: "Pricing calculated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to calculate pricing",
        variant: "destructive",
      });
    }
  });

  return {
    extractInquiry,
    validateAndEnrich,
    priceInquiry
  };
}
