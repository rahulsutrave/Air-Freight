import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, Truck, Plane, FileText, Send, Save } from "lucide-react";
import { usePricing } from "@/hooks/use-pricing";

interface PricingOptionsProps {
  inquiry: any;
  shipment: any;
  quotes: any[];
}

export default function PricingOptions({ 
  inquiry, 
  shipment, 
  quotes 
}: PricingOptionsProps) {
  const [selectedOptionId, setSelectedOptionId] = useState<string>("");
  const { generateQuote, sendQuote, draftReply } = usePricing(inquiry?.id);

  // Mock pricing options - in real app this would come from quotes data
  const pricingOptions = [
    {
      id: "lh-direct",
      carrier: "Lufthansa Direct",
      carrierCode: "LH",
      route: "BOM → FRA",
      transitTime: "2-3 days",
      serviceLevel: "Express",
      baseRate: 3330,
      surcharges: [
        { code: "FSC", description: "Fuel surcharge (15%)", amount: 500 },
        { code: "SSC", description: "Security surcharge", amount: 180 },
        { code: "THC", description: "Terminal handling", amount: 150 },
        { code: "DOC", description: "Documentation", amount: 75 },
        { code: "AWB", description: "AWB fee", amount: 85 }
      ],
      total: 4320,
      currency: "EUR",
      cutoffTime: "Jan 17, 4:00 PM",
      notes: ["Direct flight", "Pickup available"]
    },
    {
      id: "ek-transit",
      carrier: "Emirates via Dubai",
      carrierCode: "EK",
      route: "BOM → DXB → FRA",
      transitTime: "3-4 days",
      serviceLevel: "Express",
      baseRate: 2970,
      surcharges: [
        { code: "FSC", description: "Fuel surcharge (18%)", amount: 535 },
        { code: "SSC", description: "Security surcharge", amount: 180 },
        { code: "THC", description: "Terminal handling", amount: 150 },
        { code: "DOC", description: "Documentation", amount: 75 },
        { code: "AWB", description: "AWB fee", amount: 50 }
      ],
      total: 3960,
      currency: "EUR",
      cutoffTime: "Jan 17, 6:00 PM",
      notes: ["1 transit stop", "Space subject to availability"]
    }
  ];

  const handleSelectOption = (optionId: string) => {
    setSelectedOptionId(optionId);
  };

  const handleDraftReply = async () => {
    try {
      await draftReply.mutateAsync({ selectedOptionId });
    } catch (error) {
      console.error("Failed to draft reply:", error);
    }
  };

  const handleSendQuote = async () => {
    try {
      await sendQuote.mutateAsync({ selectedOptionId });
    } catch (error) {
      console.error("Failed to send quote:", error);
    }
  };

  const handleGeneratePDF = async () => {
    try {
      await generateQuote.mutateAsync({ selectedOptionId });
    } catch (error) {
      console.error("Failed to generate PDF:", error);
    }
  };

  if (!shipment?.chargeableWeightKg) {
    return (
      <div className="p-4">
        <div className="text-center text-muted-foreground py-8">
          Complete extraction and validation to see pricing options
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      {pricingOptions.map((option) => (
        <Card 
          key={option.id}
          className={`cursor-pointer transition-colors hover:border-primary/50 ${
            selectedOptionId === option.id ? 'border-primary bg-primary/5' : ''
          }`}
          onClick={() => handleSelectOption(option.id)}
          data-testid={`pricing-option-${option.id}`}
        >
          <CardContent className="p-4">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h4 className="font-medium text-sm">{option.carrier}</h4>
                <p className="text-xs text-muted-foreground">
                  {option.route} • {option.serviceLevel} • {option.transitTime}
                </p>
              </div>
              <div className="text-right">
                <p className="text-lg font-semibold text-primary">
                  €{option.total.toLocaleString()}
                </p>
                <p className="text-xs text-muted-foreground">
                  €{(option.total / parseFloat(shipment.chargeableWeightKg)).toFixed(2)}/kg
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Base rate ({shipment.chargeableWeightKg} kg @ €{(option.baseRate / parseFloat(shipment.chargeableWeightKg)).toFixed(2)})
                </span>
                <span>€{option.baseRate.toLocaleString()}</span>
              </div>
              {option.surcharges.map((surcharge) => (
                <div key={surcharge.code} className="flex justify-between">
                  <span className="text-muted-foreground">{surcharge.description}</span>
                  <span>€{surcharge.amount}</span>
                </div>
              ))}
              <div className="border-t border-border pt-2 flex justify-between font-medium">
                <span>Total</span>
                <span>€{option.total.toLocaleString()}</span>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-border">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="h-3 w-3 text-green-600" />
                <span className="text-xs text-green-600">Cut-off: {option.cutoffTime}</span>
              </div>
              <div className="flex items-center gap-2">
                {option.notes.includes("Direct flight") ? (
                  <Truck className="h-3 w-3 text-blue-600" />
                ) : (
                  <Plane className="h-3 w-3 text-orange-600" />
                )}
                <span className="text-xs text-muted-foreground">
                  {option.notes.join(", ")}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}

      {/* Quote Actions */}
      {selectedOptionId && (
        <Card className="bg-muted/50">
          <CardHeader>
            <CardTitle className="text-sm">Quote Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button 
              className="w-full" 
              onClick={handleDraftReply}
              disabled={draftReply.isPending}
              data-testid="button-draft-email"
            >
              <FileText className="mr-2 h-4 w-4" />
              Draft Email Quote
            </Button>
            <Button 
              variant="outline" 
              className="w-full"
              onClick={handleGeneratePDF}
              disabled={generateQuote.isPending}
              data-testid="button-generate-pdf"
            >
              <FileText className="mr-2 h-4 w-4" />
              Generate PDF Quote
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button 
                variant="outline" 
                size="sm"
                data-testid="button-save-quote"
              >
                <Save className="mr-1 h-3 w-3" />
                Save
              </Button>
              <Button 
                size="sm" 
                className="bg-accent text-accent-foreground hover:bg-accent/90"
                onClick={handleSendQuote}
                disabled={sendQuote.isPending}
                data-testid="button-send-quote"
              >
                <Send className="mr-1 h-3 w-3" />
                Send
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
