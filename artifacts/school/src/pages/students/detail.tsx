import { useGetStudent, useAttendanceSummary, useGetReportCard } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Button } from "@/components/ui/button";
import { Printer, GraduationCap, MapPin, Phone, Mail, User, Calendar } from "lucide-react";
import { Link } from "wouter";

export function StudentDetailPage({ params }: { params: { id: string } }) {
  const studentId = parseInt(params.id, 10);
  const { data: student, isLoading: isStudentLoading } = useGetStudent(studentId);
  const { data: attendance, isLoading: isAttendanceLoading } = useAttendanceSummary({ studentId });
  const { data: reportCard, isLoading: isReportCardLoading } = useGetReportCard(studentId);

  if (isStudentLoading) {
    return <div className="text-center py-12 text-muted-foreground">Loading student details...</div>;
  }

  if (!student) {
    return <div className="text-center py-12 text-muted-foreground">Student not found</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{student.fullName}</h1>
          <p className="text-muted-foreground flex items-center gap-2 mt-1">
            <Badge variant="outline">{student.rollNumber}</Badge>
            <span>Class {student.className}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href={`/report-card/${student.id}`}>
              <Printer className="w-4 h-4 mr-2" /> Print Report Card
            </Link>
          </Button>
        </div>
      </div>

      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="attendance">Attendance Summary</TabsTrigger>
          <TabsTrigger value="academic">Report Card</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-sm text-muted-foreground flex items-center gap-2"><User className="w-4 h-4"/> Gender</span>
                    <p className="font-medium capitalize">{student.gender}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-sm text-muted-foreground flex items-center gap-2"><Calendar className="w-4 h-4"/> Date of Birth</span>
                    <p className="font-medium">{student.dateOfBirth || "N/A"}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-sm text-muted-foreground flex items-center gap-2"><Phone className="w-4 h-4"/> Phone</span>
                    <p className="font-medium">{student.phone || "N/A"}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-sm text-muted-foreground flex items-center gap-2"><Mail className="w-4 h-4"/> Email</span>
                    <p className="font-medium">{student.email || "N/A"}</p>
                  </div>
                  <div className="col-span-2 space-y-1">
                    <span className="text-sm text-muted-foreground flex items-center gap-2"><MapPin className="w-4 h-4"/> Address</span>
                    <p className="font-medium">{student.address || "N/A"}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Guardian Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <span className="text-sm text-muted-foreground">Guardian Name</span>
                  <p className="font-medium">{student.guardianName || "N/A"}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-sm text-muted-foreground">Guardian Phone</span>
                  <p className="font-medium">{student.guardianPhone || "N/A"}</p>
                </div>
                <div className="space-y-1 pt-4">
                  <span className="text-sm text-muted-foreground">Status</span>
                  <div>
                    <Badge variant={student.status === 'active' ? 'default' : 'secondary'} className="mt-1">
                      {student.status}
                    </Badge>
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-sm text-muted-foreground">Admission Date</span>
                  <p className="font-medium">{student.admissionDate || "N/A"}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="attendance" className="space-y-4">
          {isAttendanceLoading ? (
            <div className="text-center py-8">Loading attendance...</div>
          ) : attendance ? (
            <div className="grid gap-4 md:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Overall Attendance</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{attendance.percentage}%</div>
                  <p className="text-xs text-muted-foreground mt-1">Total {attendance.total} days</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Present</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{attendance.present}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Absent</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">{attendance.absent}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Late / Excused</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-amber-600">{attendance.late} / {attendance.excused}</div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">No attendance data.</div>
          )}
        </TabsContent>

        <TabsContent value="academic" className="space-y-4">
          {isReportCardLoading ? (
            <div className="text-center py-8">Loading academic performance...</div>
          ) : reportCard ? (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Average Score</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{reportCard.average}%</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Total Marks</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{reportCard.totalObtained} / {reportCard.totalMarks}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Overall Grade</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{reportCard.overallGrade}</div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Subject Performance</CardTitle>
                </CardHeader>
                <CardContent className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reportCard.items}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="subjectName" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
                      <Tooltip cursor={{fill: 'hsl(var(--muted))'}} />
                      <Bar dataKey="marksObtained" name="Marks" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">No report card data available.</div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
