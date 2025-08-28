import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/layout/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default function RatesAdmin() {
  const { data: carriers = [] } = useQuery({
    queryKey: ["/api/rates/carriers"]
  });

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      
      <div className="pl-64">
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-foreground">Rate Management</h1>
              <p className="text-sm text-muted-foreground">Manage carriers, rates, and margin rules</p>
            </div>
            <Button data-testid="button-add-carrier">
              <Plus className="mr-2 h-4 w-4" />
              Add Carrier
            </Button>
          </div>
        </header>

        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Carriers */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Carriers</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {carriers.map((carrier: any) => (
                    <div 
                      key={carrier.id} 
                      className="flex items-center justify-between p-2 border border-border rounded"
                      data-testid={`carrier-${carrier.id}`}
                    >
                      <div>
                        <p className="font-medium">{carrier.name}</p>
                        <p className="text-sm text-muted-foreground">{carrier.iataCode}</p>
                      </div>
                      <Button variant="ghost" size="sm" data-testid={`button-edit-carrier-${carrier.id}`}>
                        Edit
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Rate Tiers */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Rate Tiers</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center text-muted-foreground py-8">
                  Select a carrier to view rate tiers
                </div>
              </CardContent>
            </Card>

            {/* Surcharges */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Surcharges</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center text-muted-foreground py-8">
                  Select a carrier to view surcharges
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
