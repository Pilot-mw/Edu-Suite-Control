import { useListExams, useListGrades, useListStudents, useUpsertGrade, getListGradesQueryKey, useGetCurrentUser } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

function AdminTeacherGrades() {
  const { data: exams } = useListExams();
  const [selectedExamId, setSelectedExamId] = useState<string>("");
  
  const selectedExam = exams?.find(e => e.id.toString() === selectedExamId);
  
  const { data: students, isLoading: isLoadingStudents } = useListStudents(
    selectedExam ? { classId: selectedExam.classId } : undefined,
    { query: { enabled: !!selectedExam } }
  );

  const { data: grades, isLoading: isLoadingGrades } = useListGrades(
    selectedExamId ? { examId: parseInt(selectedExamId) } : undefined,
    { query: { enabled: !!selectedExamId } }
  );

  const [marks, setMarks] = useState<Record<number, string>>({});
  const upsertGrade = useUpsertGrade();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (grades) {
      const initialMarks: Record<number, string> = {};
      grades.forEach(grade => {
        initialMarks[grade.studentId] = grade.marksObtained.toString();
      });
      setMarks(initialMarks);
    } else {
      setMarks({});
    }
  }, [grades, selectedExamId]);

  const handleSave = (studentId: number) => {
    if (!selectedExamId) return;
    const markValue = parseFloat(marks[studentId]);
    if (isNaN(markValue)) return;

    upsertGrade.mutate(
      { data: { examId: parseInt(selectedExamId), studentId, marksObtained: markValue } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListGradesQueryKey() });
        }
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-4 max-w-md">
        <Select value={selectedExamId} onValueChange={setSelectedExamId}>
          <SelectTrigger>
            <SelectValue placeholder="Select Exam to grade" />
          </SelectTrigger>
          <SelectContent>
            {exams?.map(exam => (
              <SelectItem key={exam.id} value={exam.id.toString()}>
                {exam.name} - {exam.className} ({exam.subjectName})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!selectedExamId ? (
        <div className="text-center py-12 text-muted-foreground bg-card border rounded-lg">
          Please select an exam to enter grades.
        </div>
      ) : isLoadingStudents || isLoadingGrades ? (
        <div>Loading data...</div>
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 border-b">
            <div>
              <CardTitle className="text-lg">{selectedExam?.name}</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Class {selectedExam?.className} • {selectedExam?.subjectName} • Total Marks: {selectedExam?.totalMarks}
              </p>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Roll No.</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Marks Obtained</TableHead>
                  <TableHead>Current Grade</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students?.map(student => {
                  const existingGrade = grades?.find(g => g.studentId === student.id);
                  const inputValue = marks[student.id] ?? "";
                  const isDirty = inputValue !== (existingGrade?.marksObtained?.toString() ?? "");
                  
                  return (
                    <TableRow key={student.id}>
                      <TableCell>{student.rollNumber}</TableCell>
                      <TableCell className="font-medium">{student.fullName}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 max-w-[150px]">
                          <Input 
                            type="number" 
                            min="0"
                            max={selectedExam?.totalMarks}
                            value={inputValue}
                            onChange={(e) => setMarks(prev => ({...prev, [student.id]: e.target.value}))}
                            placeholder="Marks"
                          />
                          <span className="text-muted-foreground text-sm">/ {selectedExam?.totalMarks}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {existingGrade?.grade ? (
                          <Badge variant="outline" className="text-sm font-bold w-8 justify-center">
                            {existingGrade.grade}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          size="sm" 
                          variant={isDirty ? "default" : "secondary"}
                          disabled={!isDirty || !inputValue}
                          onClick={() => handleSave(student.id)}
                        >
                          Save
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StudentGrades({ studentId }: { studentId: number }) {
  const { data: grades, isLoading } = useListGrades({ studentId });

  if (isLoading) return <div>Loading...</div>;

  return (
    <Card>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Subject</TableHead>
              <TableHead>Exam</TableHead>
              <TableHead>Marks</TableHead>
              <TableHead>Grade</TableHead>
              <TableHead>Remarks</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {grades?.length === 0 ? (
               <TableRow>
                 <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No grades published yet.</TableCell>
               </TableRow>
            ) : (
              grades?.map(grade => (
                <TableRow key={grade.id}>
                  <TableCell className="font-medium text-primary">{grade.subjectName}</TableCell>
                  <TableCell>{grade.examName}</TableCell>
                  <TableCell>{grade.marksObtained} / {grade.totalMarks}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-sm font-bold w-8 justify-center">
                      {grade.grade}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{grade.remarks || "-"}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export function GradesPage() {
  const { data: user } = useGetCurrentUser();
  if (!user) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Grades</h1>
        <p className="text-muted-foreground mt-1">
          {user.role === 'student' ? 'View your academic performance.' : 'Manage and publish student grades.'}
        </p>
      </div>

      {user.role === 'student' ? (
        <StudentGrades studentId={user.studentId!} />
      ) : (
        <AdminTeacherGrades />
      )}
    </div>
  );
}
