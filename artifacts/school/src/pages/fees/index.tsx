import { useListFees, useCreateFee, useMarkFeePaid, useFeeSummary, getListFeesQueryKey, getFeeSummaryQueryKey, useGetCurrentUser, useListStudents } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { format } from "date-fns";
import { CheckCircle2, Wallet, Plus, AlertCircle, Clock } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend } from "recharts";

function FeeStatusBadge({ status }: { status: string }) {
  if (status === 'paid') return <Badge className="bg-green-100 text-green-700 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-400 border-green-200">Paid</Badge>;
  if (status === 'overdue') return <Badge className="bg-red-100 text-red-700 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400 border-red-200">Overdue</Badge>;
  return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200">Pending</Badge>;
}

function AdminFees() {
  const { data: summary, isLoading: isLoadingSummary } = useFeeSummary();
  const { data: fees, isLoading: isLoadingFees } = useListFees();
  const { data: students } = useListStudents();
  
  const [isOpen, setIsOpen] = useState(false);
  const createFee = useCreateFee();
  const markPaid = useMarkFeePaid();
  const queryClient = useQueryClient();

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createFee.mutate(
      {
        data: {
          studentId: parseInt(formData.get("studentId") as string),
          title: formData.get("title") as string,
          amount: parseFloat(formData.get("amount") as string),
          dueDate: formData.get("dueDate") as string,
          notes: formData.get("notes") as string,
        }
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListFeesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getFeeSummaryQueryKey() });
          setIsOpen(false);
        }
      }
    );
  };

  const handleMarkPaid = (id: number) => {
    markPaid.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListFeesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getFeeSummaryQueryKey() });
      }
    });
  };

  return (
    <Tabs defaultValue="summary" className="space-y-6">
      <div className="flex justify-between items-center">
        <TabsList>
          <TabsTrigger value="summary">Summary</TabsTrigger>
          <TabsTrigger value="all">All Fees</TabsTrigger>
        </TabsList>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Create Fee Invoice
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Fee Invoice</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label>Student</Label>
                <Select name="studentId" required>
                  <SelectTrigger><SelectValue placeholder="Select Student" /></SelectTrigger>
                  <SelectContent>
                    {students?.map(s => <SelectItem key={s.id} value={s.id.toString()}>{s.fullName} ({s.rollNumber})</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Fee Title</Label>
                <Input name="title" required placeholder="e.g. Fall Semester Tuition" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Amount ($)</Label>
                  <Input name="amount" type="number" step="0.01" min="0" required />
                </div>
                <div className="space-y-2">
                  <Label>Due Date</Label>
                  <Input name="dueDate" type="date" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Notes (Optional)</Label>
                <Input name="notes" placeholder="Any additional information" />
              </div>
              <Button type="submit" className="w-full" disabled={createFee.isPending}>
                {createFee.isPending ? "Creating..." : "Create Invoice"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <TabsContent value="summary" className="space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Collected</CardTitle>
              <Wallet className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${summary?.totalCollected.toLocaleString()}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
              <Clock className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${summary?.totalPending.toLocaleString()}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Overdue Amount</CardTitle>
              <AlertCircle className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">${summary?.totalOverdue.toLocaleString()}</div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Monthly Collection vs Pending</CardTitle>
          </CardHeader>
          <CardContent className="h-[350px]">
            {summary?.monthly && summary.monthly.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.monthly}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val}`} />
                  <RechartsTooltip cursor={{fill: 'hsl(var(--muted))'}} formatter={(val) => `$${val}`} />
                  <Legend />
                  <Bar dataKey="collected" name="Collected" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="pending" name="Pending" fill="hsl(var(--chart-4))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground">No data available</div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="all">
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingFees ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
                ) : fees?.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No fee invoices found.</TableCell></TableRow>
                ) : (
                  fees?.map(fee => (
                    <TableRow key={fee.id}>
                      <TableCell className="font-medium">{fee.title}</TableCell>
                      <TableCell>{fee.studentName}</TableCell>
                      <TableCell className="font-bold">${fee.amount}</TableCell>
                      <TableCell>{format(new Date(fee.dueDate), 'MMM d, yyyy')}</TableCell>
                      <TableCell><FeeStatusBadge status={fee.status} /></TableCell>
                      <TableCell className="text-right">
                        {fee.status !== 'paid' && (
                          <Button size="sm" variant="outline" onClick={() => handleMarkPaid(fee.id)} disabled={markPaid.isPending}>
                            <CheckCircle2 className="w-4 h-4 mr-2 text-green-600" /> Mark Paid
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  )
}

function StudentFees({ studentId }: { studentId: number }) {
  const { data: fees, isLoading } = useListFees({ studentId });
  
  if (isLoading) return <div>Loading...</div>;

  const pendingTotal = fees?.filter(f => f.status !== 'paid').reduce((acc, curr) => acc + curr.amount, 0) || 0;

  return (
    <div className="space-y-6">
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="p-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground mb-1">Total Outstanding Balance</p>
            <div className="text-4xl font-bold text-primary">${pendingTotal.toLocaleString()}</div>
          </div>
          <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center">
            <Wallet className="h-8 w-8 text-primary" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Fee Invoices</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Payment Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fees?.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No invoices found.</TableCell></TableRow>
              ) : (
                fees?.map(fee => (
                  <TableRow key={fee.id}>
                    <TableCell className="font-medium">{fee.title}</TableCell>
                    <TableCell>{format(new Date(fee.dueDate), 'MMM d, yyyy')}</TableCell>
                    <TableCell className="font-bold">${fee.amount}</TableCell>
                    <TableCell><FeeStatusBadge status={fee.status} /></TableCell>
                    <TableCell className="text-muted-foreground">
                      {fee.paidAt ? format(new Date(fee.paidAt), 'MMM d, yyyy') : '-'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

export function FeesPage() {
  const { data: user } = useGetCurrentUser();
  if (!user) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Fees & Payments</h1>
        <p className="text-muted-foreground mt-1">
          {user.role === 'admin' ? 'Manage financial records and fee collection.' : 'View your fee invoices and payment history.'}
        </p>
      </div>

      {user.role === 'admin' ? (
        <AdminFees />
      ) : (
        <StudentFees studentId={user.studentId!} />
      )}
    </div>
  );
}
