import { useGetCurrentUser, useListClasses, useListAttendance, useMarkAttendance, useAttendanceSummary, getListAttendanceQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useListStudents } from "@workspace/api-client-react";
import { useState, useEffect } from "react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";
import { CalendarCheck } from "lucide-react";

function AdminTeacherAttendance() {
  const { data: classes } = useListClasses();
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [date, setDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
  
  const { data: students, isLoading: isLoadingStudents } = useListStudents(
    selectedClass ? { classId: parseInt(selectedClass) } : undefined,
    { query: { enabled: !!selectedClass } }
  );

  const { data: history, isLoading: isLoadingHistory } = useListAttendance(
    selectedClass ? { classId: parseInt(selectedClass), date } : undefined,
    { query: { enabled: !!selectedClass && !!date } }
  );

  const [marks, setMarks] = useState<Record<number, "present" | "absent" | "late" | "excused">>({});
  const markAttendance = useMarkAttendance();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (history && history.length > 0) {
      const initialMarks: Record<number, "present" | "absent" | "late" | "excused"> = {};
      history.forEach(record => {
        initialMarks[record.studentId] = record.status;
      });
      setMarks(initialMarks);
    } else if (students) {
      const initialMarks: Record<number, "present" | "absent" | "late" | "excused"> = {};
      students.forEach(student => {
        initialMarks[student.id] = "present";
      });
      setMarks(initialMarks);
    }
  }, [students, history]);

  const handleSave = () => {
    if (!selectedClass || !date) return;
    
    const attendanceMarks = Object.entries(marks).map(([studentId, status]) => ({
      studentId: parseInt(studentId),
      status
    }));

    markAttendance.mutate(
      { data: { classId: parseInt(selectedClass), date, marks: attendanceMarks } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAttendanceQueryKey() });
          alert("Attendance saved successfully!");
        }
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-4 mb-6">
        <div className="w-64">
          <Select value={selectedClass} onValueChange={setSelectedClass}>
            <SelectTrigger>
              <SelectValue placeholder="Select Class" />
            </SelectTrigger>
            <SelectContent>
              {classes?.map(cls => (
                <SelectItem key={cls.id} value={cls.id.toString()}>{cls.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="w-48">
          <input 
            type="date" 
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>

      <Tabs defaultValue="mark">
        <TabsList>
          <TabsTrigger value="mark">Mark Attendance</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>
        <TabsContent value="mark" className="space-y-4 pt-4">
          {!selectedClass ? (
            <div className="text-center py-12 text-muted-foreground bg-card border rounded-lg">
              Please select a class to mark attendance.
            </div>
          ) : isLoadingStudents ? (
            <div>Loading students...</div>
          ) : students?.length === 0 ? (
            <div>No students found in this class.</div>
          ) : (
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Roll No.</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students?.map(student => (
                      <TableRow key={student.id}>
                        <TableCell>{student.rollNumber}</TableCell>
                        <TableCell className="font-medium">{student.fullName}</TableCell>
                        <TableCell>
                          <ToggleGroup 
                            type="single" 
                            value={marks[student.id]} 
                            onValueChange={(val: any) => val && setMarks(prev => ({...prev, [student.id]: val}))}
                            className="justify-start"
                          >
                            <ToggleGroupItem value="present" aria-label="Present" className="data-[state=on]:bg-green-100 data-[state=on]:text-green-700 dark:data-[state=on]:bg-green-900/30 dark:data-[state=on]:text-green-400">P</ToggleGroupItem>
                            <ToggleGroupItem value="absent" aria-label="Absent" className="data-[state=on]:bg-red-100 data-[state=on]:text-red-700 dark:data-[state=on]:bg-red-900/30 dark:data-[state=on]:text-red-400">A</ToggleGroupItem>
                            <ToggleGroupItem value="late" aria-label="Late" className="data-[state=on]:bg-amber-100 data-[state=on]:text-amber-700 dark:data-[state=on]:bg-amber-900/30 dark:data-[state=on]:text-amber-400">L</ToggleGroupItem>
                            <ToggleGroupItem value="excused" aria-label="Excused" className="data-[state=on]:bg-blue-100 data-[state=on]:text-blue-700 dark:data-[state=on]:bg-blue-900/30 dark:data-[state=on]:text-blue-400">E</ToggleGroupItem>
                          </ToggleGroup>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
          {selectedClass && students && students.length > 0 && (
            <div className="flex justify-end">
              <Button onClick={handleSave} disabled={markAttendance.isPending}>
                {markAttendance.isPending ? "Saving..." : "Save Attendance"}
              </Button>
            </div>
          )}
        </TabsContent>
        <TabsContent value="history" className="pt-4">
          {!selectedClass ? (
             <div className="text-center py-12 text-muted-foreground bg-card border rounded-lg">
               Please select a class to view history.
             </div>
          ) : isLoadingHistory ? (
            <div>Loading history...</div>
          ) : history?.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground bg-card border rounded-lg">No attendance recorded for this date.</div>
          ) : (
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Roll No.</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history?.map(record => (
                      <TableRow key={record.id}>
                        <TableCell>{record.rollNumber}</TableCell>
                        <TableCell className="font-medium">{record.studentName}</TableCell>
                        <TableCell>
                           {record.status === 'present' && <Badge className="bg-green-100 text-green-700 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-400">Present</Badge>}
                           {record.status === 'absent' && <Badge className="bg-red-100 text-red-700 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400">Absent</Badge>}
                           {record.status === 'late' && <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400">Late</Badge>}
                           {record.status === 'excused' && <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400">Excused</Badge>}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function StudentAttendance({ studentId }: { studentId: number }) {
  const { data: summary, isLoading } = useAttendanceSummary({ studentId });
  const { data: recentRecords, isLoading: isLoadingRecords } = useListAttendance({ studentId });

  if (isLoading || isLoadingRecords) return <div>Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Overall Attendance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary?.percentage || 0}%</div>
            <p className="text-xs text-muted-foreground mt-1">Total {summary?.total || 0} days</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Present</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{summary?.present || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Absent</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{summary?.absent || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Late / Excused</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{summary?.late || 0} / {summary?.excused || 0}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Trend</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            {summary?.recentDays && summary.recentDays.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={summary.recentDays}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <RechartsTooltip />
                  <Line type="stepAfter" dataKey="present" name="Present" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground">No recent data</div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Recent Records</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentRecords?.slice(0, 10).map(record => (
                  <TableRow key={record.id}>
                    <TableCell>{format(new Date(record.date), 'MMM d, yyyy')}</TableCell>
                    <TableCell>
                      {record.status === 'present' && <Badge className="bg-green-100 text-green-700 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-400">Present</Badge>}
                      {record.status === 'absent' && <Badge className="bg-red-100 text-red-700 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400">Absent</Badge>}
                      {record.status === 'late' && <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400">Late</Badge>}
                      {record.status === 'excused' && <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400">Excused</Badge>}
                    </TableCell>
                  </TableRow>
                ))}
                {(!recentRecords || recentRecords.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={2} className="text-center py-8 text-muted-foreground">No records found</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export function AttendancePage() {
  const { data: user } = useGetCurrentUser();
  if (!user) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Attendance</h1>
        <p className="text-muted-foreground mt-1">
          {user.role === 'student' ? 'View your attendance records and summary.' : 'Manage student attendance records.'}
        </p>
      </div>

      {user.role === 'student' ? (
        <StudentAttendance studentId={user.studentId!} />
      ) : (
        <AdminTeacherAttendance />
      )}
    </div>
  );
}
