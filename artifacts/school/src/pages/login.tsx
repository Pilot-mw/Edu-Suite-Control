import { useLogin } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GraduationCap } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export function LoginPage() {
  const [, setLocation] = useLocation();
  const login = useLogin();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleDemoLogin = (username: string, role: string) => {
    setIsLoading(true);
    login.mutate(
      { data: { username, password: `${username}123` } },
      {
        onSuccess: () => {
          setLocation("/dashboard");
        },
        onError: (err) => {
          toast({
            title: "Login Failed",
            description: "Invalid credentials or server error.",
            variant: "destructive",
          });
          setIsLoading(false);
        },
      }
    );
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="flex flex-col items-center justify-center text-center space-y-2">
          <div className="bg-primary text-primary-foreground p-3 rounded-xl mb-4">
            <GraduationCap size={40} />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Welcome to EduPulse</h1>
          <p className="text-muted-foreground">The modern school management platform</p>
        </div>

        <Card className="border-border shadow-lg">
          <CardHeader>
            <CardTitle>Demo Access</CardTitle>
            <CardDescription>Select a role to continue to the dashboard.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              className="w-full h-12 text-base justify-start px-6" 
              variant="outline"
              disabled={isLoading}
              onClick={() => handleDemoLogin("admin", "Admin")}
            >
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-chart-1" />
                Login as Administrator
              </div>
            </Button>
            
            <Button 
              className="w-full h-12 text-base justify-start px-6" 
              variant="outline"
              disabled={isLoading}
              onClick={() => handleDemoLogin("teacher1", "Teacher")}
            >
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-chart-2" />
                Login as Teacher
              </div>
            </Button>

            <Button 
              className="w-full h-12 text-base justify-start px-6" 
              variant="outline"
              disabled={isLoading}
              onClick={() => handleDemoLogin("student1", "Student")}
            >
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-chart-3" />
                Login as Student
              </div>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}