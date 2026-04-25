import { useState } from "react";
import {
  useBulkImportStudents,
  useListClasses,
  getListStudentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Upload, Download, AlertCircle, CheckCircle2 } from "lucide-react";

const TEMPLATE_HEADER =
  "fullName,rollNumber,classId,gender,email,phone,guardianName,guardianPhone,address,dateOfBirth";
const TEMPLATE_EXAMPLE =
  "Jane Doe,R-1001,1,female,jane@example.com,555-0100,John Doe,555-0101,123 Main St,2010-04-15";

type ParsedRow = {
  fullName: string;
  rollNumber: string;
  classId: number;
  gender: "male" | "female" | "other";
  email?: string | null;
  phone?: string | null;
  guardianName?: string | null;
  guardianPhone?: string | null;
  address?: string | null;
  dateOfBirth?: string | null;
};

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else {
      if (ch === ",") {
        out.push(cur);
        cur = "";
      } else if (ch === '"') {
        inQuotes = true;
      } else {
        cur += ch;
      }
    }
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

function parseCsv(csv: string): {
  rows: ParsedRow[];
  parseErrors: Array<{ row: number; message: string }>;
} {
  const lines = csv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return { rows: [], parseErrors: [] };

  const header = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (key: string) => header.indexOf(key.toLowerCase());

  const required = ["fullname", "rollnumber", "classid", "gender"];
  const missing = required.filter((k) => idx(k) === -1);
  if (missing.length > 0) {
    return {
      rows: [],
      parseErrors: [
        { row: 1, message: `Missing required column(s): ${missing.join(", ")}` },
      ],
    };
  }

  const rows: ParsedRow[] = [];
  const parseErrors: Array<{ row: number; message: string }> = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const get = (k: string) => {
      const c = cols[idx(k)];
      return c === undefined ? "" : c;
    };
    const classIdRaw = get("classid");
    const classId = Number(classIdRaw);
    const gender = get("gender").toLowerCase();
    if (!Number.isFinite(classId)) {
      parseErrors.push({
        row: i + 1,
        message: `classId "${classIdRaw}" is not a number`,
      });
      continue;
    }
    if (!["male", "female", "other"].includes(gender)) {
      parseErrors.push({
        row: i + 1,
        message: `gender "${gender}" must be male, female, or other`,
      });
      continue;
    }
    rows.push({
      fullName: get("fullname"),
      rollNumber: get("rollnumber"),
      classId,
      gender: gender as "male" | "female" | "other",
      email: get("email") || null,
      phone: get("phone") || null,
      guardianName: get("guardianname") || null,
      guardianPhone: get("guardianphone") || null,
      address: get("address") || null,
      dateOfBirth: get("dateofbirth") || null,
    });
  }

  return { rows, parseErrors };
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BulkImportStudentsDialog({ open, onOpenChange }: Props) {
  const [csvText, setCsvText] = useState("");
  const [result, setResult] = useState<{
    imported: number;
    failed: number;
    errors: Array<{ row: number; message: string }>;
  } | null>(null);
  const { data: classes } = useListClasses();
  const bulkImport = useBulkImportStudents();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleFile = async (file: File) => {
    const text = await file.text();
    setCsvText(text);
    setResult(null);
  };

  const handleImport = async () => {
    if (!csvText.trim()) {
      toast({
        title: "No data",
        description: "Paste CSV content or upload a file first.",
        variant: "destructive",
      });
      return;
    }
    const { rows, parseErrors } = parseCsv(csvText);
    if (parseErrors.length > 0 && rows.length === 0) {
      setResult({ imported: 0, failed: parseErrors.length, errors: parseErrors });
      return;
    }

    try {
      const res = await bulkImport.mutateAsync({ data: { rows } });
      const combinedErrors = [...parseErrors, ...res.errors];
      setResult({
        imported: res.imported,
        failed: res.failed + parseErrors.length,
        errors: combinedErrors,
      });
      if (res.imported > 0) {
        queryClient.invalidateQueries({ queryKey: getListStudentsQueryKey() });
        toast({
          title: "Import complete",
          description: `${res.imported} student(s) imported successfully.`,
        });
      }
    } catch (err) {
      toast({
        title: "Import failed",
        description: err instanceof Error ? err.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleDownloadTemplate = () => {
    const csv = `${TEMPLATE_HEADER}\n${TEMPLATE_EXAMPLE}\n`;
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "students-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClose = (next: boolean) => {
    if (!next) {
      setCsvText("");
      setResult(null);
    }
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Bulk Import Students</DialogTitle>
          <DialogDescription>
            Upload or paste a CSV file to import multiple students at once.
            Required columns: fullName, rollNumber, classId, gender.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-md border bg-muted/30 p-3 text-sm space-y-2">
            <div className="font-medium">Available class IDs</div>
            <div className="flex flex-wrap gap-2">
              {classes?.map((c) => (
                <span
                  key={c.id}
                  className="inline-flex items-center gap-1 rounded bg-background px-2 py-1 text-xs"
                >
                  <span className="font-mono font-semibold">{c.id}</span>
                  <span className="text-muted-foreground">{c.name}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <label className="cursor-pointer">
                <Upload className="w-4 h-4 mr-2" />
                Upload CSV
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                    e.target.value = "";
                  }}
                />
              </label>
            </Button>
            <Button variant="outline" size="sm" onClick={handleDownloadTemplate}>
              <Download className="w-4 h-4 mr-2" />
              Download template
            </Button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="csv-text">CSV content</Label>
            <Textarea
              id="csv-text"
              value={csvText}
              onChange={(e) => {
                setCsvText(e.target.value);
                setResult(null);
              }}
              placeholder={`${TEMPLATE_HEADER}\n${TEMPLATE_EXAMPLE}`}
              className="font-mono text-xs min-h-[180px]"
            />
          </div>

          {result && (
            <div className="space-y-2 rounded-md border p-3">
              <div className="flex items-center gap-4 text-sm">
                <span className="inline-flex items-center gap-1 text-green-700">
                  <CheckCircle2 className="w-4 h-4" />
                  {result.imported} imported
                </span>
                {result.failed > 0 && (
                  <span className="inline-flex items-center gap-1 text-destructive">
                    <AlertCircle className="w-4 h-4" />
                    {result.failed} failed
                  </span>
                )}
              </div>
              {result.errors.length > 0 && (
                <div className="max-h-40 overflow-y-auto text-xs space-y-1">
                  {result.errors.map((e, i) => (
                    <div
                      key={i}
                      className="flex gap-2 rounded bg-destructive/10 px-2 py-1"
                    >
                      <span className="font-mono font-semibold">Row {e.row}:</span>
                      <span>{e.message}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleClose(false)}>
            Close
          </Button>
          <Button onClick={handleImport} disabled={bulkImport.isPending}>
            {bulkImport.isPending ? "Importing..." : "Import"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
