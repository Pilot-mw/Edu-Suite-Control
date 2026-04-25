import { useGetCurrentUser } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function SettingsPage() {
  const { data: user } = useGetCurrentUser();

  if (!user) return null;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your account preferences</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-1">
            <span className="text-sm font-medium text-muted-foreground">Full Name</span>
            <p className="text-lg">{user.fullName}</p>
          </div>
          <div className="space-y-1">
            <span className="text-sm font-medium text-muted-foreground">Username</span>
            <p className="text-lg">{user.username}</p>
          </div>
          <div className="space-y-1">
            <span className="text-sm font-medium text-muted-foreground">Email Address</span>
            <p className="text-lg">{user.email || "Not provided"}</p>
          </div>
          <div className="space-y-1 pt-2">
            <span className="text-sm font-medium text-muted-foreground block mb-2">Role</span>
            <Badge className="capitalize text-sm px-3 py-1" variant="default">{user.role}</Badge>
          </div>
        </CardContent>
      </Card>
      
      <p className="text-sm text-muted-foreground">
        Note: Profile modifications are currently disabled. Please contact an administrator to update your information.
      </p>
    </div>
  );
}
