import { useGetCurrentUser, useLogout, getGetCurrentUserQueryKey } from "@workspace/api-client-react";
import { Link, useLocation } from "wouter";
import { 
  GraduationCap, 
  LayoutDashboard, 
  Users, 
  UserSquare2, 
  School, 
  BookOpen, 
  CalendarCheck, 
  FileText, 
  GraduationCap as GradesIcon, 
  CalendarDays, 
  Wallet, 
  Bell, 
  Settings,
  LogOut,
  Menu
} from "lucide-react";
import { Button } from "./ui/button";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { data: user, error, isPending } = useGetCurrentUser();
  const logout = useLogout();
  const queryClient = useQueryClient();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (error) {
      setLocation("/login");
    }
  }, [error, setLocation]);

  if (isPending || !user) {
    return <div className="min-h-screen bg-background flex items-center justify-center">Loading...</div>;
  }

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        queryClient.removeQueries({ queryKey: getGetCurrentUserQueryKey() });
        setLocation("/login");
      }
    });
  };

  const navItems = [
    { label: "Dashboard", href: "/dashboard", icon: <LayoutDashboard size={20} />, roles: ["admin", "teacher", "student"] },
    { label: "Students", href: "/students", icon: <Users size={20} />, roles: ["admin", "teacher"] },
    { label: "Teachers", href: "/teachers", icon: <UserSquare2 size={20} />, roles: ["admin"] },
    { label: "Classes", href: "/classes", icon: <School size={20} />, roles: ["admin"] },
    { label: "Subjects", href: "/subjects", icon: <BookOpen size={20} />, roles: ["admin"] },
    { label: "Attendance", href: "/attendance", icon: <CalendarCheck size={20} />, roles: ["admin", "teacher", "student"] },
    { label: "Exams", href: "/exams", icon: <FileText size={20} />, roles: ["admin", "teacher"] },
    { label: "Grades", href: "/grades", icon: <GradesIcon size={20} />, roles: ["admin", "teacher", "student"] },
    { label: "Timetable", href: "/timetable", icon: <CalendarDays size={20} />, roles: ["admin", "teacher", "student"] },
    { label: "Fees", href: "/fees", icon: <Wallet size={20} />, roles: ["admin", "student"] },
    { label: "Announcements", href: "/announcements", icon: <Bell size={20} />, roles: ["admin", "teacher", "student"] },
    { label: "Settings", href: "/settings", icon: <Settings size={20} />, roles: ["admin", "teacher", "student"] },
  ];

  const filteredNav = navItems.filter(item => item.roles.includes(user.role));

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-sidebar border-r border-sidebar-border w-64 p-4 text-sidebar-foreground">
      <div className="flex items-center gap-3 px-2 mb-8 mt-2">
        <div className="bg-primary text-primary-foreground p-2 rounded-lg">
          <GraduationCap size={24} />
        </div>
        <span className="font-bold text-xl tracking-tight text-foreground">EduPulse</span>
      </div>
      
      <nav className="flex-1 space-y-1">
        {filteredNav.map(item => {
          const isActive = location === item.href || location.startsWith(`${item.href}/`);
          return (
            <Link key={item.href} href={item.href}>
              <div
                onClick={() => setIsMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors cursor-pointer ${
                  isActive 
                    ? "bg-primary text-primary-foreground shadow-sm font-medium" 
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                }`}
              >
                <div className={isActive ? "text-primary-foreground" : "text-muted-foreground"}>{item.icon}</div>
                {item.label}
              </div>
            </Link>
          )
        })}
      </nav>

      <div className="mt-auto pt-4 border-t border-sidebar-border space-y-4">
        <div className="px-3 flex flex-col">
          <span className="font-medium text-sm text-foreground">{user.fullName}</span>
          <span className="text-xs text-muted-foreground capitalize">{user.role}</span>
        </div>
        <Button variant="outline" className="w-full justify-start text-muted-foreground hover:text-foreground" onClick={handleLogout}>
          <LogOut size={16} className="mr-2" />
          Logout
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <SidebarContent />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Mobile Header */}
        <div className="md:hidden flex items-center justify-between p-4 border-b bg-card">
          <div className="flex items-center gap-2">
            <GraduationCap size={20} className="text-primary" />
            <span className="font-bold">EduPulse</span>
          </div>
          <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-64">
              <SidebarContent />
            </SheetContent>
          </Sheet>
        </div>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}