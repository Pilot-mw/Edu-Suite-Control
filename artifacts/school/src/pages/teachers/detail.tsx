import { useGetTeacher } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Phone, Mail, User, Briefcase, GraduationCap, Calendar } from "lucide-react";

export function TeacherDetailPage({ params }: { params: { id: string } }) {
  const teacherId = parseInt(params.id, 10);
  const { data: teacher, isLoading } = useGetTeacher(teacherId);

  if (isLoading) {
    return <div className="text-center py-12 text-muted-foreground">Loading teacher details...</div>;
  }

  if (!teacher) {
    return <div className="text-center py-12 text-muted-foreground">Teacher not found</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{teacher.fullName}</h1>
        <p className="text-muted-foreground flex items-center gap-2 mt-1">
          <Badge variant="outline">{teacher.employeeId}</Badge>
          <Badge variant={teacher.status === 'active' ? 'default' : 'secondary'}>{teacher.status}</Badge>
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Professional Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <span className="text-sm text-muted-foreground flex items-center gap-2"><Briefcase className="w-4 h-4"/> Specialization</span>
              <p className="font-medium">{teacher.specialization || "N/A"}</p>
            </div>
            <div className="space-y-1">
              <span className="text-sm text-muted-foreground flex items-center gap-2"><GraduationCap className="w-4 h-4"/> Qualification</span>
              <p className="font-medium">{teacher.qualification || "N/A"}</p>
            </div>
            <div className="space-y-1">
              <span className="text-sm text-muted-foreground flex items-center gap-2"><Calendar className="w-4 h-4"/> Hire Date</span>
              <p className="font-medium">{teacher.hireDate || "N/A"}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Contact Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <span className="text-sm text-muted-foreground flex items-center gap-2"><Phone className="w-4 h-4"/> Phone</span>
              <p className="font-medium">{teacher.phone || "N/A"}</p>
            </div>
            <div className="space-y-1">
              <span className="text-sm text-muted-foreground flex items-center gap-2"><Mail className="w-4 h-4"/> Email</span>
              <p className="font-medium">{teacher.email || "N/A"}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Assigned Subjects</CardTitle>
          </CardHeader>
          <CardContent>
            {teacher.subjects && teacher.subjects.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {teacher.subjects.map(subject => (
                  <Badge key={subject.id} variant="secondary" className="text-sm py-1 px-3">
                    {subject.name} ({subject.code}) - {subject.className || "All Classes"}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">No subjects currently assigned.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
