import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Shield, Bell, Settings, LogOut } from "lucide-react";
import { useOptimizedAdminNotifications } from "@/hooks/useOptimizedAdminNotifications";

interface AdminData {
  email: string;
  name: string;
  role: string;
  avatar_url?: string;
}

interface AdminWelcomeProps {
  admin: AdminData;
  onLogout: () => void;
  isLoggingOut: boolean;
  onSettingsClick: () => void;
}

export const AdminWelcome = ({ admin, onLogout, isLoggingOut, onSettingsClick }: AdminWelcomeProps) => {
  const { counts } = useOptimizedAdminNotifications();
  
  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  return (
    <div className="mb-6 sm:mb-8">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center space-x-2 sm:space-x-4 min-w-0">
          <Avatar className="h-12 w-12 sm:h-16 sm:w-16 bg-primary flex-shrink-0">
            {admin.avatar_url && (
              <AvatarImage 
                src={admin.avatar_url} 
                alt={admin.name}
                className="object-cover"
              />
            )}
            <AvatarFallback className="text-white text-sm sm:text-lg font-semibold">
              {getInitials(admin.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-primary flex items-center space-x-1 sm:space-x-2">
              <Shield className="h-6 w-6 sm:h-8 sm:w-8 flex-shrink-0" />
              <span className="truncate">Admin Console</span>
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground truncate">{admin.email}</p>
            <Badge variant="secondary" className="mt-1">
              <Shield className="w-3 h-3 mr-1" />
              {admin.role}
            </Badge>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-2 flex-shrink-0">
          <Button variant="outline" size="sm" className="flex-1 sm:flex-none relative">
            <Bell className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Alerts</span>
            {counts.total > 0 && (
              <Badge 
                variant="destructive" 
                className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
              >
                {counts.total > 99 ? '99+' : counts.total}
              </Badge>
            )}
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            className="flex-1 sm:flex-none"
            onClick={onSettingsClick}
          >
            <Settings className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Settings</span>
          </Button>
          <Button 
            variant="destructive" 
            size="sm" 
            onClick={onLogout}
            disabled={isLoggingOut}
            className="hover-lift flex-1 sm:flex-none"
          >
            {isLoggingOut ? (
              <div className="flex items-center space-x-1 sm:space-x-2">
                <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span className="hidden sm:inline">Logging out...</span>
              </div>
            ) : (
              <>
                <LogOut className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Logout</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};