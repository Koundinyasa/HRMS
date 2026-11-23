import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import type { SidebarProps } from "../dashboard/types/dashboard.types";
import {
  CircleUserRound,
  UserRound,
  CalendarDays,
  Package,
  LifeBuoy,
  GraduationCap,
  LogOut,
  ChevronRight,
  ChevronDown,
  LayoutDashboard,
  CalendarCheck,
  ClipboardCheck,
  ChartNoAxesColumnIncreasing,
  ScanFace,
  UsersRound,
  BriefcaseBusiness,
  Landmark,
  FileText,
  Plus,
  Clock,
  PieChart,
  History,
  CheckCircle2,
  BookOpen,
  ClipboardList,
  BadgeCheck,
  Inbox,
  CalendarClock,
  PackageSearch,
  Timer,
  FileSignature,
  CalendarRange,
  ClockAlert,
  CalendarCheck2,
  FingerprintPattern,
} from "lucide-react";
import { useDashboard } from "../dashboard/hooks/useDashboard";
import type { MenuItem } from "../dashboard/types/dashboard.types";

// ======================================================
// MODULE COLORS
// ======================================================

const MODULE_COLORS: Record<string, string> = {
  profile: "#2563EB",
  leave: "#8B5CF6",
  asset: "#3B82F6",
  helpdesk: "#16A34A",
  separation: "#EA580C",
  learning: "#06B6D4",
  dashboard: "#0F172A",
  review: "#994d00",
  reports: "#26cab7",
};

const DEFAULT_ICON_COLOR = "#0F172A";

// ======================================================
// FIND ACTIVE MODULE
// ======================================================

const getActiveModuleKey = (pathname: string): string | null => {
  const path = pathname.toLowerCase();

  if (path.includes("/profile")) return "profile";
  if (path.includes("/leave")) return "leave";
  if (path.includes("/asset") || path.includes("/assets")) return "asset";
  if (path.includes("/helpdesk") || path.includes("/help-desk"))
    return "helpdesk";
  if (path.includes("/separation")) return "separation";
  if (path.includes("/learning") || path.includes("/lnd")) return "learning";
  if (path.includes("/review")) return "review";
  if (path.includes("/reports")) {
    return "reports";
  }
  if (path.includes("/dashboard")) return "dashboard";

  return null;
};

// ======================================================
// MENU ICONS
// ======================================================

const menuIcons: Record<string, React.ReactNode> = {
  Dashboard: <LayoutDashboard size={20} strokeWidth={2.2} />,
  "My Profile": <CircleUserRound size={20} strokeWidth={2.2} />,
  "Leave Management": <CalendarDays size={20} strokeWidth={2.2} />,
  Assets: <Package size={20} strokeWidth={2.2} />,
  "Help Desk": <LifeBuoy size={20} strokeWidth={2.2} />,
  "Learning & Development": <GraduationCap size={20} strokeWidth={2.2} />,
  "Time Office": <Timer size={20} strokeWidth={2.2} />,
  Separation: <LogOut size={20} strokeWidth={2.2} />,
  Review: <ClipboardCheck size={20} strokeWidth={2.2} />,
  Reports: <ChartNoAxesColumnIncreasing size={20} strokeWidth={2.2} />,
  Recruitment: <ClipboardCheck size={20} strokeWidth={2.2} />,
};

const getMenuIcon = (menuName: string, faceApprovalVariant = 0) => {
  const normalizedName = menuName.toLowerCase();
 
  if (normalizedName.includes("personal information")) {
    return <UserRound size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("family details")) {
    return <UsersRound size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("education details")) {
    return <GraduationCap size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("experience details")) {
    return <BriefcaseBusiness size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("bank information")) {
    return <Landmark size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("uploaded documents")) {
    return <FileText size={20} strokeWidth={2.2} />;
  }
 
  if (normalizedName.includes("apply leave")) {
    return <Plus size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("leave status")) {
    return <Clock size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("leave balance")) {
    return <PieChart size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("leave history")) {
    return <History size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("holiday list")) {
    return <CalendarDays size={20} strokeWidth={2.2} />;
  }
 
  if (normalizedName.includes("asset requests")) {
    return <PackageSearch size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("asset request")) {
    return <FileText size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("asset status")) {
    return <CheckCircle2 size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("asset history")) {
    return <History size={20} strokeWidth={2.2} />;
  }
 
  if (normalizedName.includes("raise ticket")) {
    return <FileText size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("ticket status")) {
    return <ClipboardCheck size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("knowledge base")) {
    return <BookOpen size={20} strokeWidth={2.2} />;
  }
 
  if (normalizedName.includes("resignation requests")) {
    return <FileSignature size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("resignation request")) {
    return <FileText size={20} strokeWidth={2.2} />;
  }
  if (normalizedName === "status") {
    return <ClipboardList size={20} strokeWidth={2.2} />;
  }
  if (normalizedName === "withdraw") {
    return <LogOut size={20} strokeWidth={2.2} />;
  }
 
  if (normalizedName.includes("requisition")) {
    return <ClipboardList size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("applied leave")) {
    return <CalendarClock size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("helpdesk requests")) {
    return <Inbox size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("face re-registration approval")) {
    if (faceApprovalVariant > 0) {
      return <BadgeCheck size={20} strokeWidth={2.2} />;
    }
    return <ScanFace size={20} strokeWidth={2.2} />;
  }

  if (
    normalizedName.includes("leave calendar") ||
    normalizedName.includes("leavecalender")
  ) {
    return <CalendarDays size={20} strokeWidth={2.2} />;
  }

  if (normalizedName.includes("regularization")) {
    return <CalendarRange size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("missed punch")) {
    return <ClockAlert size={20} strokeWidth={2.2} />;
  }
  if (normalizedName.includes("attendance overview")) {
    return <CalendarCheck2 size={20} strokeWidth={2.2} />;
  }
  if (normalizedName === "attendance") {
    return <CalendarCheck size={20} strokeWidth={2.2} />;
  }
  if (normalizedName === "punch") {
    return <FingerprintPattern size={20} strokeWidth={2.2} />;
  }

  if (normalizedName.includes("face")) {
    return <ScanFace size={20} strokeWidth={2.2} />;
  }

  if (normalizedName.includes("ta insights")) {
    return <ClipboardCheck size={20} strokeWidth={2.2} />;
  }

  return menuIcons[menuName] || <UserRound size={20} strokeWidth={2.2} />;
};

// ======================================================
// SIDEBAR
// ======================================================

export default function Sidebar({
  isSidebarOpen,
  setIsSidebarOpen,
}: SidebarProps) {
  const navigate = useNavigate();
  const { domain } = useParams();
  const location = useLocation();
  const { menuData } = useDashboard();
  const [expandedMenus, setExpandedMenus] = useState<
    Record<number, number | null>
  >({});

  // ====================================================
  // GET MENU DATA FROM BACKEND
  // ====================================================

  const menuItems = menuData?.data?.[0]?.children || [];
  const faceApprovalIconVariants = new Map<number, number>();
  let faceApprovalIndex = 0;
  const indexFaceApprovalIcons = (items: MenuItem[]) => {
    items.forEach((item) => {
      if (item.menuName.toLowerCase().includes("face re-registration approval")) {
        faceApprovalIconVariants.set(item.menuId, faceApprovalIndex++);
      }
      if (item.children?.length) {
        indexFaceApprovalIcons(item.children);
      }
    });
  };
  indexFaceApprovalIcons(menuItems);
  const activeModule = getActiveModuleKey(location.pathname);
  const iconColor = activeModule
    ? MODULE_COLORS[activeModule] || DEFAULT_ICON_COLOR
    : DEFAULT_ICON_COLOR;

  // ====================================================
  // TOGGLE MENU
  // ====================================================

  const toggleMenu = (parentId: number, menuId: number) => {
    setExpandedMenus((prev) => ({
      ...prev,
      [parentId]: prev[parentId] === menuId ? null : menuId,
    }));
  };

  // ====================================================
  // BUILD ROUTE
  // ====================================================

  const getRoute = (menu: MenuItem) => {
    if (menu.menuName === "Applied Leave") {
      return `/${domain}/employee/review/requisition`;
    }

    let route =
      menu.routeUrl?.replace(/^\/Employee/i, `/${domain}/employee`) ?? "";

    // ==================================================
    // PROFILE DOCUMENTS FIX
    // ==================================================

    if (menu.menuName === "Uploaded Documents") {
      route = `/${domain}/employee/profile/documents`;
    }

    return route;
  };

  // ====================================================
  // NAVIGATE TO MENU
  // ====================================================

  const handleNavigation = (menu: MenuItem) => {
    const route = getRoute(menu);
    if (!route) return;
    navigate(route);

    // Close mobile sidebar
    setIsSidebarOpen(false);
  };

  // ====================================================
  // RENDER MENU RECURSIVELY
  // ====================================================

  const renderMenu = (
    item: MenuItem,
    level = 0,
    parentId = 0
  ): React.ReactNode => {
    const hasChildren = !!item.children && item.children.length > 0;
    const isExpanded = expandedMenus[parentId] === item.menuId;

    return (
      <div key={item.menuId} className="w-full">
        {/* =================================================
            MAIN MENU / CHILD MENU
           ================================================= */}

        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            if (item.menuName === "Dashboard") {
              navigate(`/${domain}/employee/dashboard`);

              setIsSidebarOpen(false);

              return;
            }
            if (hasChildren) {
              if (!isSidebarOpen) {
                const firstChild = item.children?.[0];

                if (firstChild) {
                  const route = getRoute(firstChild);

                  if (route) {
                    navigate(route);

                    setIsSidebarOpen(false);
                  }
                }

                return;
              }
              toggleMenu(parentId, item.menuId);
              return;
            }
            handleNavigation(item);
          }}
          className={`
            flex
            h-auto
            w-full
            items-center
            justify-between
            rounded-none
            px-4
            py-3
            text-[#1E3A5F]
            hover:bg-white/70
            hover:text-[#1E3A5F]
 
            ${level > 0 ? "text-sm" : ""}
          `}
        >
          <div
            className={`
              flex
              min-w-0
              flex-1
              items-center
              gap-3
 
              ${level > 0 ? "pl-8" : ""}
            `}
          >
            <span
              className="shrink-0 transition-colors duration-200"
              style={{
                color: iconColor,
              }}
            >
              {getMenuIcon(
                item.menuName,
                faceApprovalIconVariants.get(item.menuId) ?? 0
              )}
            </span>

            {/* Menu name */}

            {isSidebarOpen && (
              <span
                className="
                  truncate
                  whitespace-nowrap
                "
              >
                {item.menuName}
              </span>
            )}
          </div>

          {/* =================================================
              ARROW
             ================================================= */}

          {isSidebarOpen &&
            hasChildren &&
            (isExpanded ? (
              <ChevronDown
                size={16}
                strokeWidth={2.2}
                className="
                    shrink-0
                  "
                style={{
                  color: iconColor,
                }}
              />
            ) : (
              <ChevronRight
                size={16}
                strokeWidth={2.2}
                className="
                    shrink-0
                  "
                style={{
                  color: iconColor,
                }}
              />
            ))}
        </Button>

        {/* =================================================
            CHILDREN
           ================================================= */}

        {isSidebarOpen && isExpanded && hasChildren && (
          <div className="w-full">
            {item.children?.map((child: MenuItem) =>
              renderMenu(child, level + 1, item.menuId)
            )}
          </div>
        )}
      </div>
    );
  };

  // ======================================================
  // RETURN
  // ======================================================

  return (
    <>
      {/* ==================================================
          MOBILE BACKDROP
         ================================================== */}

      {isSidebarOpen && (
        <div
          className="
            fixed
            inset-0
            z-40
            bg-black/40
            lg:hidden
          "
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* ==================================================
          SIDEBAR
         ================================================== */}

      <aside
        className={`
          z-50
          overflow-y-auto
          border-r
          transition-all
          duration-300
          ease-in-out
 
          /* Desktop */
 
          lg:relative
          lg:h-[calc(100vh-64px)]
          lg:translate-x-0
 
          ${isSidebarOpen ? "lg:w-72" : "lg:w-20"}
 
          /* Mobile */
 
          max-lg:fixed
          max-lg:left-0
          max-lg:top-16
          max-lg:h-[calc(100vh-64px)]
          max-lg:w-[280px]
          max-lg:max-w-[80vw]
          max-lg:shadow-2xl
 
          ${isSidebarOpen ? "max-lg:translate-x-0" : "max-lg:-translate-x-full"}
        `}
        style={{
          backgroundColor: "#E8F6FF",

          borderRightColor: iconColor,
        }}
      >
        <nav className="py-4">
          {menuItems.map((item: MenuItem) => renderMenu(item))}
        </nav>
      </aside>
    </>
  );
}
