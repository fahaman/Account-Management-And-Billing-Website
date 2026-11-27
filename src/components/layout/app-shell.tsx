import { Link, useLocation } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Boxes,
  Building2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  FileText,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  Receipt,
  Settings2,
  ShoppingBag,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const navItems = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "Invoices & Delivery", path: "/invoices", icon: FileText },
  { name: "Products & Inventory", path: "/inventory", icon: Boxes },
  { name: "Amount & Accounts", path: "/accounts", icon: Wallet },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useLocation({ select: (l) => l.pathname });
  const [open, setOpen] = useState(false);
  const settings = pathname === "/settings";

  const getPageTitle = () => {
    if (pathname === "/settings") return "Business settings";
    if (pathname.startsWith("/invoices")) return "Delivery Notes & Invoices";
    if (pathname.startsWith("/inventory")) return "Inventory & Products";
    if (pathname.startsWith("/accounts")) return "Amount Management & Accounts";
    return "Dashboard";
  };

  return (
    <div className="app-shell">
      {open && <div className="sidebar-scrim" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? "is-open" : ""}`}>
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-symbol">
            <Receipt size={23} strokeWidth={2.2} />
          </span>
          <span>
            Delivery
            <br />
            Invoice<span className="brand-dot">.</span>
          </span>
        </Link>
        <div className="workspace-label">
          <span className="workspace-avatar">
            <Building2 size={17} />
          </span>
          <div>
            <strong>Tech Bay Electronics</strong>
            <span>Business workspace</span>
          </div>
          <ChevronDown size={14} />
        </div>
        <div className="nav-caption">WORKSPACE</div>
        <nav aria-label="Main navigation">
          {navItems.map(({ name, path, icon: Icon }) => {
            const isActive = path === "/" ? pathname === "/" : pathname.startsWith(path);
            return (
              <Button
                key={path}
                asChild
                variant="nav"
                className={isActive ? "nav-active" : ""}
              >
                <Link to={path as any} onClick={() => setOpen(false)}>
                  <Icon />
                  {name}
                </Link>
              </Button>
            );
          })}
        </nav>
        <div className="nav-caption manage-caption">MANAGE</div>
        <Button asChild variant="nav" className={settings ? "nav-active" : ""}>
          <Link to="/settings" onClick={() => setOpen(false)}>
            <Settings2 />
            Business settings
          </Link>
        </Button>
        <div className="sidebar-bottom">
          <div className="phase-status">
            <span className="status-dot" />
            Active <span>Billing & Ledger</span>
          </div>
          <Button
            variant="nav"
            onClick={() =>
              toast.info(
                "Delivery Note, Inventory, and Accounts Debit/Credit system active.",
              )
            }
          >
            <CircleHelp />
            Help & information
            <ArrowUpRight className="ml-auto" />
          </Button>
          <div className="sidebar-footer">
            <span>One business. All together.</span>
            <PanelLeftClose size={15} />
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="sidebar-close"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        >
          <X />
        </Button>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <Button
              size="icon"
              variant="ghost"
              className="mobile-menu"
              aria-label="Open navigation"
              onClick={() => setOpen(true)}
            >
              <Menu />
            </Button>
            <span>Workspace</span>
            <ChevronRight size={13} />
            <strong>{getPageTitle()}</strong>
          </div>
          <div className="topbar-right">
            <span className="organization-chip">
              <span className="status-dot" />
              Tech Bay Electronics
            </span>
            <span className="topbar-divider" />
            <span className="profile-avatar" title="Business workspace">
              <Building2 size={17} />
            </span>
          </div>
        </header>
        <main className="page-content">{children}</main>
        <footer className="page-footer">
          <span>Delivery Invoice © 2026</span>
          <span>Billing. Inventory. Peace of mind.</span>
        </footer>
      </div>
    </div>
  );
}
