import { Link, useLocation } from "wouter";
import { 
  Inbox, 
  Package, 
  AlertTriangle, 
  FileText, 
  Building, 
  TrendingUp, 
  Percent,
  Settings,
  Plane
} from "lucide-react";

const navigationItems = [
  {
    section: "Operations",
    items: [
      { 
        href: "/inbox", 
        icon: Inbox, 
        label: "Inbox", 
        badge: "12",
        active: true
      },
      { 
        href: "/processing", 
        icon: Package, 
        label: "Processing", 
        badge: "8" 
      },
      { 
        href: "/escalated", 
        icon: AlertTriangle, 
        label: "Escalated", 
        badge: "3" 
      },
      { 
        href: "/quotes", 
        icon: FileText, 
        label: "Quotes" 
      }
    ]
  },
  {
    section: "Administration", 
    items: [
      { 
        href: "/carriers", 
        icon: Building, 
        label: "Carriers" 
      },
      { 
        href: "/rates", 
        icon: TrendingUp, 
        label: "Rate Management" 
      },
      { 
        href: "/margins", 
        icon: Percent, 
        label: "Margin Rules" 
      }
    ]
  }
];

export default function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border">
      <div className="flex flex-col h-full">
        {/* Logo and Brand */}
        <div className="flex items-center gap-2 p-6 border-b border-border">
          <div className="w-8 h-8 gradient-bg rounded-lg flex items-center justify-center">
            <Plane className="text-primary-foreground text-sm h-4 w-4" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground">FreightFlow</h1>
            <p className="text-xs text-muted-foreground">India → Germany</p>
          </div>
        </div>
        
        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2">
          {navigationItems.map((section) => (
            <div key={section.section} className="mb-4">
              <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                {section.section}
              </h3>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const isActive = location === item.href || (item.href === "/inbox" && location === "/");
                  const Icon = item.icon;
                  
                  return (
                    <Link key={item.href} href={item.href}>
                      <a 
                        className={`flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors ${
                          isActive 
                            ? 'bg-primary text-primary-foreground' 
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                        }`}
                        data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                        {item.badge && (
                          <span className={`ml-auto text-xs rounded-full px-2 py-0.5 ${
                            isActive 
                              ? 'bg-primary-foreground text-primary' 
                              : item.label === "Escalated" 
                                ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                                : item.label === "Processing"
                                  ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                                  : 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                          }`}>
                            {item.badge}
                          </span>
                        )}
                      </a>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        
        {/* User Profile */}
        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-primary-foreground">JS</span>
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium">John Smith</p>
              <p className="text-xs text-muted-foreground">Operations Manager</p>
            </div>
            <button className="text-muted-foreground hover:text-foreground" data-testid="button-settings">
              <Settings className="text-sm h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
