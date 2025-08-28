import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Inbox from "@/pages/inbox";
import InquiryDetail from "@/pages/inquiry-detail";
import RatesAdmin from "@/pages/rates-admin";
import Quotes from "@/pages/quotes";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Inbox} />
      <Route path="/inbox" component={Inbox} />
      <Route path="/inquiry/:id" component={InquiryDetail} />
      <Route path="/rates" component={RatesAdmin} />
      <Route path="/quotes" component={Quotes} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
