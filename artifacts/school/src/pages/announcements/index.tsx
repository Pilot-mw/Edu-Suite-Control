import { useListAnnouncements, useCreateAnnouncement, getListAnnouncementsQueryKey, useGetCurrentUser } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus, Megaphone, Trash2 } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

export function AnnouncementsPage() {
  const { data: announcements, isLoading } = useListAnnouncements();
  const { data: user } = useGetCurrentUser();
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  const createAnnouncement = useCreateAnnouncement();

  const canCreate = user?.role === 'admin' || user?.role === 'teacher';

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createAnnouncement.mutate(
      {
        data: {
          title: formData.get("title") as string,
          body: formData.get("body") as string,
          audience: formData.get("audience") as any,
        }
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAnnouncementsQueryKey() });
          setIsOpen(false);
        }
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Announcements</h1>
        {canCreate && (
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                New Announcement
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Announcement</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input name="title" required placeholder="Announcement title" />
                </div>
                <div className="space-y-2">
                  <Label>Audience</Label>
                  <Select name="audience" defaultValue="all" required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select audience" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="teachers">Teachers Only</SelectItem>
                      <SelectItem value="students">Students Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Message</Label>
                  <Textarea name="body" required placeholder="Announcement content..." className="min-h-[100px]" />
                </div>
                <Button type="submit" className="w-full" disabled={createAnnouncement.isPending}>
                  {createAnnouncement.isPending ? "Publishing..." : "Publish"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid gap-4">
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading announcements...</div>
        ) : announcements?.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground bg-card rounded-lg border border-dashed border-border">
            <Megaphone className="w-12 h-12 mx-auto mb-4 text-muted" />
            <p>No announcements right now.</p>
          </div>
        ) : (
          announcements?.map((announcement) => (
            <Card key={announcement.id}>
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <CardTitle>{announcement.title}</CardTitle>
                    <CardDescription className="flex items-center gap-2">
                      <span className="font-medium text-foreground">{announcement.authorName}</span>
                      <span>•</span>
                      <span>{format(new Date(announcement.createdAt), 'MMM d, yyyy')}</span>
                      <span>•</span>
                      <Badge variant="outline" className="capitalize">
                        {announcement.audience}
                      </Badge>
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap">{announcement.body}</p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}