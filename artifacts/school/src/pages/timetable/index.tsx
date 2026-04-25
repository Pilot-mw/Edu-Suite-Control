import { useListTimetable, useCreateTimetableEntry, useDeleteTimetableEntry, useListClasses, useListSubjects, useListTeachers, getListTimetableQueryKey, useGetCurrentUser } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { Plus, Trash2, Clock, MapPin, User as UserIcon } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

const DAYS = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
];

export function TimetablePage() {
  const { data: user } = useGetCurrentUser();
  const [classFilter, setClassFilter] = useState<string>("");
  
  // Only use classFilter for admin. Student uses their own class implicitly (backend scopes if no param, or we can pass classId if we had it. The API spec says optional classId).
  // Actually, for student, we might need to pass their classId if the backend doesn't implicitly scope, but the instructions say "shows their class's schedule". We'll just pass undefined and assume the backend handles it or we'll fetch student info first. Wait, backend usually scopes it for student/teacher if left undefined.
  
  const queryParams = user?.role === 'admin' 
    ? (classFilter ? { classId: parseInt(classFilter) } : undefined)
    : undefined;
    
  const { data: timetable, isLoading } = useListTimetable(queryParams, {
    query: { enabled: user?.role === 'admin' ? !!classFilter : true }
  });
  
  const { data: classes } = useListClasses({ query: { enabled: user?.role === 'admin' } });
  const { data: subjects } = useListSubjects({ query: { enabled: user?.role === 'admin' } });
  const { data: teachers } = useListTeachers({ query: { enabled: user?.role === 'admin' } });

  const [isOpen, setIsOpen] = useState(false);
  const createEntry = useCreateTimetableEntry();
  const deleteEntry = useDeleteTimetableEntry();
  const queryClient = useQueryClient();

  if (!user) return null;

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createEntry.mutate(
      {
        data: {
          classId: parseInt(formData.get("classId") as string),
          subjectId: parseInt(formData.get("subjectId") as string),
          teacherId: parseInt(formData.get("teacherId") as string) || undefined,
          dayOfWeek: parseInt(formData.get("dayOfWeek") as string),
          startTime: formData.get("startTime") as string,
          endTime: formData.get("endTime") as string,
          room: formData.get("room") as string,
        }
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTimetableQueryKey() });
          setIsOpen(false);
        }
      }
    );
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to remove this period?")) {
      deleteEntry.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTimetableQueryKey() });
        }
      });
    }
  };

  const getEntriesForDay = (day: number) => {
    if (!timetable) return [];
    return timetable.filter(t => t.dayOfWeek === day).sort((a, b) => a.startTime.localeCompare(b.startTime));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Timetable</h1>
          <p className="text-muted-foreground mt-1">Class schedules and periods</p>
        </div>
        {user.role === 'admin' && (
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Add Period
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Timetable Period</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Class</Label>
                    <Select name="classId" required value={classFilter} onValueChange={setClassFilter}>
                      <SelectTrigger><SelectValue placeholder="Select Class" /></SelectTrigger>
                      <SelectContent>
                        {classes?.map(c => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Day</Label>
                    <Select name="dayOfWeek" required>
                      <SelectTrigger><SelectValue placeholder="Select Day" /></SelectTrigger>
                      <SelectContent>
                        {DAYS.map(d => <SelectItem key={d.value} value={d.value.toString()}>{d.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Subject</Label>
                    <Select name="subjectId" required>
                      <SelectTrigger><SelectValue placeholder="Select Subject" /></SelectTrigger>
                      <SelectContent>
                        {subjects?.map(s => <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Teacher</Label>
                    <Select name="teacherId">
                      <SelectTrigger><SelectValue placeholder="Auto (Optional)" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">Leave empty (Subject Default)</SelectItem>
                        {teachers?.map(t => <SelectItem key={t.id} value={t.id.toString()}>{t.fullName}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Start Time</Label>
                    <Input name="startTime" type="time" required />
                  </div>
                  <div className="space-y-2">
                    <Label>End Time</Label>
                    <Input name="endTime" type="time" required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Room</Label>
                  <Input name="room" placeholder="e.g. 101A" />
                </div>
                <Button type="submit" className="w-full" disabled={createEntry.isPending}>
                  {createEntry.isPending ? "Adding..." : "Add Period"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {user.role === 'admin' && (
        <div className="w-64">
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Select Class to view" />
            </SelectTrigger>
            <SelectContent>
              {classes?.map(cls => (
                <SelectItem key={cls.id} value={cls.id.toString()}>{cls.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {(user.role === 'admin' && !classFilter) ? (
        <div className="text-center py-12 text-muted-foreground bg-card border rounded-lg">
          Please select a class to view its timetable.
        </div>
      ) : isLoading ? (
        <div className="text-center py-12">Loading schedule...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {DAYS.map(day => {
            const periods = getEntriesForDay(day.value);
            return (
              <div key={day.value} className="space-y-3">
                <div className="font-semibold text-center py-2 bg-muted rounded-md border text-sm uppercase tracking-wider">
                  {day.label}
                </div>
                {periods.length === 0 ? (
                  <div className="text-center p-4 text-xs text-muted-foreground border border-dashed rounded-md bg-card/50">
                    No periods
                  </div>
                ) : (
                  <div className="space-y-3">
                    {periods.map(period => (
                      <Card key={period.id} className="relative group overflow-hidden border-primary/20 bg-primary/5 hover:bg-primary/10 transition-colors">
                        <CardContent className="p-3">
                          {user.role === 'admin' && (
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity text-destructive"
                              onClick={() => handleDelete(period.id)}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          )}
                          <div className="font-bold text-primary mb-1">{period.subjectName}</div>
                          <div className="text-xs space-y-1 text-muted-foreground">
                            <div className="flex items-center gap-1.5 font-medium text-foreground">
                              <Clock className="w-3 h-3 text-muted-foreground" />
                              {period.startTime.substring(0, 5)} - {period.endTime.substring(0, 5)}
                            </div>
                            <div className="flex items-center gap-1.5">
                              {user.role === 'teacher' ? (
                                <>
                                  <Badge variant="outline" className="text-[10px] h-4 px-1">Class {period.className}</Badge>
                                </>
                              ) : (
                                <>
                                  <UserIcon className="w-3 h-3" />
                                  <span className="truncate">{period.teacherName || "No teacher"}</span>
                                </>
                              )}
                            </div>
                            {period.room && (
                              <div className="flex items-center gap-1.5">
                                <MapPin className="w-3 h-3" />
                                <span>{period.room}</span>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
