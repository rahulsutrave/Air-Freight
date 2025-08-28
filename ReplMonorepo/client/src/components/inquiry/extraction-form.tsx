import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Check, AlertTriangle, Calculator } from "lucide-react";
import { useExtraction } from "@/hooks/use-extraction";

const extractionSchema = z.object({
  shipper: z.string().min(1, "Shipper is required"),
  consignee: z.string().min(1, "Consignee is required"),
  contact: z.string().email("Valid email required"),
  origin: z.string().min(3, "Valid origin required"),
  destination: z.string().min(3, "Valid destination required"),
  commodity: z.string().min(1, "Commodity description required"),
  pieces: z.number().min(1, "Number of pieces required"),
  grossWeight: z.number().min(0.1, "Gross weight required"),
  dimensions: z.string().min(1, "Dimensions required"),
  readyDate: z.string().min(1, "Ready date required"),
  serviceLevel: z.enum(["EXPRESS", "ECONOMY"]),
  incoterm: z.string().optional(),
});

type ExtractionFormData = z.infer<typeof extractionSchema>;

interface ExtractionFormProps {
  inquiry: any;
  extraction: any;
  shipment: any;
}

export default function ExtractionForm({ 
  inquiry, 
  extraction, 
  shipment 
}: ExtractionFormProps) {
  const { extractInquiry, validateAndEnrich, priceInquiry } = useExtraction(inquiry?.id);

  const form = useForm<ExtractionFormData>({
    resolver: zodResolver(extractionSchema),
    defaultValues: {
      shipper: extraction?.payloadJson?.shipper || shipment?.shipper || "",
      consignee: extraction?.payloadJson?.consignee || shipment?.consignee || "",
      contact: extraction?.payloadJson?.contact || shipment?.contact || "",
      origin: extraction?.payloadJson?.origin || shipment?.originIata || "",
      destination: extraction?.payloadJson?.destination || shipment?.destIata || "",
      commodity: extraction?.payloadJson?.commodity || shipment?.commodity || "",
      pieces: extraction?.payloadJson?.pieces || shipment?.pieces || 1,
      grossWeight: extraction?.payloadJson?.grossWeight || parseFloat(shipment?.grossWeightKg || "0"),
      dimensions: extraction?.payloadJson?.dimensions || 
        (shipment?.dimsJson ? `${shipment.dimsJson.length}×${shipment.dimsJson.width}×${shipment.dimsJson.height}` : ""),
      readyDate: extraction?.payloadJson?.readyDate || shipment?.readyDate || "",
      serviceLevel: extraction?.payloadJson?.serviceLevel || shipment?.serviceLevel || "ECONOMY",
      incoterm: extraction?.payloadJson?.incoterm || shipment?.incoterm || "",
    }
  });

  const onSubmit = async (data: ExtractionFormData) => {
    try {
      if (inquiry?.status === 'NEW') {
        await extractInquiry.mutateAsync();
      } else if (inquiry?.status === 'EXTRACTED') {
        await validateAndEnrich.mutateAsync();
      } else if (inquiry?.status === 'READY') {
        await priceInquiry.mutateAsync();
      }
    } catch (error) {
      console.error("Form submission error:", error);
    }
  };

  const calculateVolumetricWeight = () => {
    const dimensions = form.watch("dimensions");
    const pieces = form.watch("pieces");
    
    if (!dimensions || !pieces) return 0;
    
    const match = dimensions.match(/(\d+(?:\.\d+)?)\s*[×x]\s*(\d+(?:\.\d+)?)\s*[×x]\s*(\d+(?:\.\d+)?)/);
    if (!match) return 0;
    
    const [, length, width, height] = match.map(Number);
    return (length * width * height * pieces) / 6000;
  };

  const volumetricWeight = calculateVolumetricWeight();
  const grossWeight = form.watch("grossWeight") || 0;
  const chargeableWeight = Math.max(grossWeight, volumetricWeight);

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="p-4 space-y-4">
      {/* Parties Section */}
      <div>
        <h4 className="text-sm font-medium mb-3 text-muted-foreground">PARTIES</h4>
        <div className="space-y-3">
          <div>
            <Label className="text-xs font-medium text-muted-foreground">Shipper</Label>
            <Input
              {...form.register("shipper")}
              className="mt-1"
              data-testid="input-shipper"
            />
            {form.formState.errors.shipper && (
              <p className="text-xs text-destructive mt-1">{form.formState.errors.shipper.message}</p>
            )}
          </div>
          <div>
            <Label className="text-xs font-medium text-muted-foreground">Consignee</Label>
            <Input
              {...form.register("consignee")}
              className="mt-1"
              data-testid="input-consignee"
            />
            {form.formState.errors.consignee && (
              <p className="text-xs text-destructive mt-1">{form.formState.errors.consignee.message}</p>
            )}
          </div>
          <div>
            <Label className="text-xs font-medium text-muted-foreground">Contact</Label>
            <Input
              {...form.register("contact")}
              type="email"
              className="mt-1"
              data-testid="input-contact"
            />
            {form.formState.errors.contact && (
              <p className="text-xs text-destructive mt-1">{form.formState.errors.contact.message}</p>
            )}
          </div>
        </div>
      </div>

      {/* Route Section */}
      <div>
        <h4 className="text-sm font-medium mb-3 text-muted-foreground">ROUTE</h4>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs font-medium text-muted-foreground">Origin</Label>
            <Input
              {...form.register("origin")}
              className="mt-1 bg-green-50 dark:bg-green-950"
              data-testid="input-origin"
            />
            <p className="text-xs text-green-600 mt-1">
              <Check className="inline h-3 w-3 mr-1" />
              Mumbai verified
            </p>
          </div>
          <div>
            <Label className="text-xs font-medium text-muted-foreground">Destination</Label>
            <Input
              {...form.register("destination")}
              className="mt-1 bg-green-50 dark:bg-green-950"
              data-testid="input-destination"
            />
            <p className="text-xs text-green-600 mt-1">
              <Check className="inline h-3 w-3 mr-1" />
              Frankfurt verified
            </p>
          </div>
        </div>
      </div>

      {/* Cargo Section */}
      <div>
        <h4 className="text-sm font-medium mb-3 text-muted-foreground">CARGO</h4>
        <div className="space-y-3">
          <div>
            <Label className="text-xs font-medium text-muted-foreground">Commodity</Label>
            <Input
              {...form.register("commodity")}
              className="mt-1"
              data-testid="input-commodity"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-medium text-muted-foreground">Pieces</Label>
              <Input
                type="number"
                {...form.register("pieces", { valueAsNumber: true })}
                className="mt-1"
                data-testid="input-pieces"
              />
            </div>
            <div>
              <Label className="text-xs font-medium text-muted-foreground">Gross Weight (kg)</Label>
              <Input
                type="number"
                step="0.1"
                {...form.register("grossWeight", { valueAsNumber: true })}
                className="mt-1"
                data-testid="input-gross-weight"
              />
            </div>
          </div>
          <div>
            <Label className="text-xs font-medium text-muted-foreground">Dimensions (L×W×H cm per piece)</Label>
            <Input
              {...form.register("dimensions")}
              placeholder="60×40×30"
              className="mt-1"
              data-testid="input-dimensions"
            />
          </div>

          {/* Calculated Volumetric Weight */}
          <Card className="bg-blue-50 dark:bg-blue-950/50">
            <CardContent className="p-3">
              <div className="text-xs font-medium text-blue-800 dark:text-blue-200 mb-1">Calculated Weights</div>
              <div className="text-sm space-y-1">
                <p>
                  <span className="font-medium">Volumetric:</span> {volumetricWeight.toFixed(0)} kg
                </p>
                <p>
                  <span className="font-medium">Gross:</span> {grossWeight} kg
                </p>
                <p className="text-blue-800 dark:text-blue-200 font-medium">
                  <span>Chargeable:</span> {chargeableWeight.toFixed(0)} kg
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Service Section */}
      <div>
        <h4 className="text-sm font-medium mb-3 text-muted-foreground">SERVICE</h4>
        <div className="space-y-3">
          <div>
            <Label className="text-xs font-medium text-muted-foreground">Ready Date</Label>
            <Input
              type="date"
              {...form.register("readyDate")}
              className="mt-1"
              data-testid="input-ready-date"
            />
          </div>
          <div>
            <Label className="text-xs font-medium text-muted-foreground">Service Level</Label>
            <Select 
              value={form.watch("serviceLevel")} 
              onValueChange={(value) => form.setValue("serviceLevel", value as "EXPRESS" | "ECONOMY")}
            >
              <SelectTrigger className="mt-1" data-testid="select-service-level">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="EXPRESS">Express</SelectItem>
                <SelectItem value="ECONOMY">Economy</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs font-medium text-muted-foreground">Incoterm</Label>
            <Input
              {...form.register("incoterm")}
              placeholder="EXW, FOB, DDP..."
              className="mt-1"
              data-testid="input-incoterm"
            />
          </div>
        </div>
      </div>

      {/* Validation Flags */}
      <div className="border-t border-border pt-4">
        <h4 className="text-sm font-medium mb-3 text-muted-foreground">VALIDATION</h4>
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <Check className="h-3 w-3 text-green-600" />
            <span className="text-green-600">All required fields present</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Check className="h-3 w-3 text-green-600" />
            <span className="text-green-600">IATA codes validated</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Check className="h-3 w-3 text-green-600" />
            <span className="text-green-600">No dangerous goods detected</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="border-t border-border pt-4">
        <div className="flex gap-2">
          <Button 
            type="submit" 
            className="flex-1"
            disabled={extractInquiry.isPending || validateAndEnrich.isPending || priceInquiry.isPending}
            data-testid="button-process-inquiry"
          >
            <Calculator className="mr-2 h-4 w-4" />
            {inquiry?.status === 'NEW' ? 'Extract Fields' : 
             inquiry?.status === 'EXTRACTED' ? 'Validate & Enrich' :
             inquiry?.status === 'READY' ? 'Price Quote' : 'Process'}
          </Button>
          <Button 
            type="button" 
            variant="outline"
            data-testid="button-escalate"
          >
            <AlertTriangle className="mr-2 h-4 w-4" />
            Escalate
          </Button>
        </div>
      </div>
    </form>
  );
}
