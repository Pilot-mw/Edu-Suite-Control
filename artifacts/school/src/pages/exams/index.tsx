import { useListExams, useCreateExam, useListClasses, useListSubjects, getListExamsQueryKey, useGetCurrentUser } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { format } from "date-fns";
import { Plus, FileText } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export function ExamsPage() {
  const { data: user } = useGetCurrentUser();
  const [classFilter, setClassFilter] = useState<string>("all");
  const { data: exams, isLoading } = useListExams(classFilter !== "all" ? { classId: parseInt(classFilter) } : undefined);
  const { data: classes } = useListClasses();
  const { data: subjects } = useListSubjects();
  const [isOpen, setIsOpen] = useState(false);
  const createExam = useCreateExam();
  const queryClient = useQueryClient();

  if (user?.role === 'student') return <div>Unauthorized</div>;

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createExam.mutate(
      {
        data: {
          name: formData.get("name") as string,
          classId: parseInt(formData.get("classId") as string),
          subjectId: parseInt(formData.get("subjectId") as string),
          date: formData.get("date") as string,
          totalMarks: parseInt(formData.get("totalMarks") as string),
          passingMarks: parseInt(formData.get("passingMarks") as string) || undefined,
          examType: formData.get("examType") as string,
        }
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListExamsQueryKey() });
          setIsOpen(false);
        }
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Exams</h1>
          <p className="text-muted-foreground mt-1">Manage examinations and assignments</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Schedule Exam
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Schedule New Exam</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label>Exam Name</Label>
                <Input name="name" required placeholder="e.g. Mid Term Mathematics" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Class</Label>
                  <Select name="classId" required>
                    <SelectTrigger><SelectValue placeholder="Select Class" /></SelectTrigger>
                    <SelectContent>
                      {classes?.map(c => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Subject</Label>
                  <Select name="subjectId" required>
                    <SelectTrigger><SelectValue placeholder="Select Subject" /></SelectTrigger>
                    <SelectContent>
                      {subjects?.map(s => <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Date</Label>
                <Input name="date" type="date" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Total Marks</Label>
                  <Input name="totalMarks" type="number" required min="1" defaultValue="100" />
                </div>
                <div className="space-y-2">
                  <Label>Passing Marks</Label>
                  <Input name="passingMarks" type="number" min="0" defaultValue="40" />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Exam Type</Label>
                <Select name="examType" defaultValue="written">
                  <SelectTrigger><SelectValue placeholder="Type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="written">Written</SelectItem>
                    <SelectItem value="practical">Practical</SelectItem>
                    <SelectItem value="oral">Oral / Viva</SelectItem>
                    <SelectItem value="assignment">Assignment</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full" disabled={createExam.isPending}>
                {createExam.isPending ? "Scheduling..." : "Schedule Exam"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-4 max-w-sm">
        <Select value={classFilter} onValueChange={setClassFilter}>
          <SelectTrigger>
            <SelectValue placeholder="Filter by Class (All)" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Classes</SelectItem>
            {classes?.map(cls => (
              <SelectItem key={cls.id} value={cls.id.toString()}>{cls.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Exam Name</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Total Marks</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</TableCell>
                </TableRow>
              ) : exams?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                    <div className="flex flex-col items-center justify-center">
                      <FileText className="h-8 w-8 mb-2 opacity-20" />
                      <p>No exams found.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                exams?.map((exam) => (
                  <TableRow key={exam.id} className="hover:bg-muted/50 transition-colors">
                    <TableCell className="font-medium">{format(new Date(exam.date), 'MMM d, yyyy')}</TableCell>
                    <TableCell className="font-medium text-primary">{exam.name}</TableCell>
                    <TableCell>{exam.className}</TableCell>
                    <TableCell>{exam.subjectName}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">{exam.examType || "Standard"}</Badge>
                    </TableCell>
                    <TableCell>{exam.totalMarks}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
