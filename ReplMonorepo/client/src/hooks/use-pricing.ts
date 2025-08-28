import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export function usePricing(inquiryId: string) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const draftReply = useMutation({
    mutationFn: (data: { selectedOptionId: string }) => 
      apiRequest("POST", `/api/inquiries/${inquiryId}/draft-reply`, data),
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Quote email drafted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to draft reply",
        variant: "destructive",
      });
    }
  });

  const sendQuote = useMutation({
    mutationFn: (data: { selectedOptionId: string; emailContent?: any; quoteId?: string }) => 
      apiRequest("POST", `/api/inquiries/${inquiryId}/send`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inquiries", inquiryId] });
      queryClient.invalidateQueries({ queryKey: ["/api/inquiries"] });
      toast({
        title: "Success",
        description: "Quote sent successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send quote",
        variant: "destructive",
      });
    }
  });

  const generateQuote = useMutation({
    mutationFn: (data: { selectedOptionId: string }) => 
      apiRequest("POST", `/api/inquiries/${inquiryId}/draft-reply`, data),
    onSuccess: () => {
      toast({
        title: "Success",
        description: "PDF quote generated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to generate PDF",
        variant: "destructive",
      });
    }
  });

  return {
    draftReply,
    sendQuote,
    generateQuote
  };
}
