import { useState } from "react";
import { X, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import ExtractionForm from "./extraction-form";
import PricingOptions from "./pricing-options";
import { useLocation } from "wouter";

interface InquiryModalProps {
  inquiry: any;
  rawMessage: any;
  extraction: any;
  shipment: any;
  quotes: any[];
  isFullPage?: boolean;
  onClose?: () => void;
}

const workflowSteps = [
  { key: 'classify', label: 'Classify', statuses: ['NEW'] },
  { key: 'extract', label: 'Extract', statuses: ['EXTRACTED'] },
  { key: 'validate', label: 'Validate', statuses: ['READY'] },
  { key: 'price', label: 'Price', statuses: ['PRICED'] },
  { key: 'send', label: 'Send', statuses: ['SENT'] }
];

export default function InquiryModal({
  inquiry,
  rawMessage,
  extraction,
  shipment,
  quotes,
  isFullPage = false,
  onClose
}: InquiryModalProps) {
  const [, setLocation] = useLocation();

  const getCurrentStepIndex = () => {
    const status = inquiry?.status;
    return workflowSteps.findIndex(step => step.statuses.includes(status)) + 1;
  };

  const handleClose = () => {
    if (isFullPage) {
      setLocation("/inbox");
    } else {
      onClose?.();
    }
  };

  const modalContent = (
    <div className={`bg-card rounded-lg shadow-2xl flex flex-col ${isFullPage ? 'h-screen' : 'w-full max-w-7xl h-[90vh]'}`}>
      {/* Modal Header */}
      <div className="flex items-center justify-between p-6 border-b border-border">
        <div>
          <h2 className="text-xl font-semibold" data-testid="modal-title">
            {rawMessage?.subject || `Inquiry ${inquiry?.id?.slice(0, 8)}`}
          </h2>
          <p className="text-sm text-muted-foreground">
            Inquiry #{inquiry?.id} • From: {rawMessage?.fromEmail || 'Unknown'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Workflow Progress */}
          <div className="flex items-center gap-2 mr-4">
            {workflowSteps.map((step, index) => {
              const isActive = index < getCurrentStepIndex();
              const isCurrent = index === getCurrentStepIndex() - 1;
              
              return (
                <div key={step.key} className="flex items-center">
                  <div className={`flex items-center text-xs px-2 py-1 rounded ${
                    isActive 
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' 
                      : 'bg-muted text-muted-foreground'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mr-1 ${
                      isActive ? 'bg-blue-600 dark:bg-blue-400' : 'bg-muted-foreground'
                    }`} />
                    {step.label}
                  </div>
                  {index < workflowSteps.length - 1 && (
                    <ArrowRight className="h-3 w-3 text-muted-foreground mx-1" />
                  )}
                </div>
              );
            })}
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleClose}
            data-testid="button-close-modal"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      {/* Modal Content - 3 Column Layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Column - Raw Email */}
        <div className="w-1/3 border-r border-border flex flex-col">
          <div className="p-4 border-b border-border">
            <h3 className="font-medium text-sm">Original Email</h3>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <Card className="bg-muted/50">
              <CardContent className="p-3">
                <div className="font-medium mb-2 text-sm">
                  Subject: {rawMessage?.subject || 'No subject'}
                </div>
                <div className="text-xs text-muted-foreground space-y-1">
                  <p><strong>From:</strong> {rawMessage?.fromEmail || 'Unknown'}</p>
                  <p><strong>To:</strong> {rawMessage?.toEmails || 'Unknown'}</p>
                  <p><strong>Date:</strong> {rawMessage?.receivedAt ? new Date(rawMessage.receivedAt).toLocaleString() : 'Unknown'}</p>
                </div>
              </CardContent>
            </Card>
            
            <div className="prose prose-sm max-w-none">
              <div className="text-sm leading-relaxed whitespace-pre-wrap">
                {rawMessage?.bodyText || rawMessage?.bodyHtml || 'No email content available'}
              </div>
            </div>
            
            {rawMessage?.attachmentsJson && (
              <div className="border-t border-border pt-4">
                <h4 className="text-sm font-medium mb-2">Attachments</h4>
                <div className="space-y-2">
                  {(rawMessage.attachmentsJson as any[])?.map((attachment, index) => (
                    <div key={index} className="flex items-center gap-2 p-2 bg-muted/50 rounded text-sm">
                      <i className={`fas ${attachment.filename?.endsWith('.pdf') ? 'fa-file-pdf text-red-600' : 'fa-file-excel text-green-600'}`}></i>
                      <span>{attachment.filename || `Attachment ${index + 1}`}</span>
                      <span className="text-xs text-muted-foreground ml-auto">
                        {attachment.size || 'Unknown size'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        
        {/* Middle Column - Extracted Fields */}
        <div className="w-1/3 border-r border-border flex flex-col">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h3 className="font-medium text-sm">Extracted Information</h3>
            {inquiry?.status === 'NEW' && (
              <Button 
                size="sm" 
                data-testid="button-extract-fields"
                className="text-xs"
              >
                <i className="fas fa-robot mr-1"></i>
                Extract
              </Button>
            )}
          </div>
          <div className="flex-1 overflow-y-auto">
            <ExtractionForm 
              inquiry={inquiry}
              extraction={extraction}
              shipment={shipment}
            />
          </div>
        </div>
        
        {/* Right Column - Pricing Options */}
        <div className="w-1/3 flex flex-col">
          <div className="p-4 border-b border-border">
            <h3 className="font-medium text-sm">Pricing Options</h3>
            {shipment?.chargeableWeightKg && (
              <p className="text-xs text-muted-foreground">
                Chargeable weight: {shipment.chargeableWeightKg} kg
              </p>
            )}
          </div>
          <div className="flex-1 overflow-y-auto">
            <PricingOptions 
              inquiry={inquiry}
              shipment={shipment}
              quotes={quotes}
            />
          </div>
        </div>
      </div>
    </div>
  );

  if (isFullPage) {
    return <div className="min-h-screen bg-background p-4">{modalContent}</div>;
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      {modalContent}
    </div>
  );
}
