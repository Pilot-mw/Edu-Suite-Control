import { useGetReportCard } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Printer, GraduationCap, ChevronLeft } from "lucide-react";
import { Link } from "wouter";

export function ReportCardPage({ params }: { params: { studentId: string } }) {
  const studentId = parseInt(params.studentId, 10);
  const { data: report, isLoading } = useGetReportCard(studentId);

  if (isLoading) return <div className="flex h-screen items-center justify-center">Loading report card...</div>;
  if (!report) return <div className="flex h-screen items-center justify-center">Report card not found</div>;

  return (
    <div className="min-h-screen bg-muted/20 py-8 px-4 sm:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Actions - hidden when printing */}
        <div className="flex justify-between items-center print:hidden">
          <Button variant="ghost" asChild>
            <Link href={`/students/${studentId}`}>
              <ChevronLeft className="w-4 h-4 mr-2" /> Back to Profile
            </Link>
          </Button>
          <Button onClick={() => window.print()}>
            <Printer className="w-4 h-4 mr-2" /> Print Document
          </Button>
        </div>

        {/* Report Card Document */}
        <div className="bg-white text-black p-8 sm:p-12 border shadow-sm mx-auto print:border-none print:shadow-none print:p-0">
          
          {/* Header */}
          <div className="flex flex-col items-center justify-center text-center space-y-2 border-b-2 border-black pb-8 mb-8">
            <div className="bg-black text-white p-3 rounded-full mb-2 print:border print:border-black print:text-black print:bg-white">
              <GraduationCap size={40} />
            </div>
            <h1 className="text-4xl font-serif font-bold uppercase tracking-wider">EduPulse Academy</h1>
            <p className="text-gray-600 uppercase tracking-widest text-sm">Official Academic Report</p>
          </div>

          {/* Student Info */}
          <div className="grid grid-cols-2 gap-4 mb-8 text-sm sm:text-base border p-4 bg-gray-50/50">
            <div><span className="font-semibold text-gray-500 w-24 inline-block">Student Name:</span> <span className="font-bold">{report.student.fullName}</span></div>
            <div><span className="font-semibold text-gray-500 w-24 inline-block">Roll No:</span> <span>{report.student.rollNumber}</span></div>
            <div><span className="font-semibold text-gray-500 w-24 inline-block">Class:</span> <span>{report.student.className}</span></div>
            <div><span className="font-semibold text-gray-500 w-24 inline-block">DOB:</span> <span>{report.student.dateOfBirth || 'N/A'}</span></div>
          </div>

          {/* Marks Table */}
          <div className="mb-12">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-black text-white print:bg-gray-200 print:text-black border border-black">
                  <th className="py-3 px-4 font-semibold uppercase text-sm tracking-wider">Subject</th>
                  <th className="py-3 px-4 font-semibold uppercase text-sm tracking-wider">Exam</th>
                  <th className="py-3 px-4 font-semibold uppercase text-sm tracking-wider text-right">Max Marks</th>
                  <th className="py-3 px-4 font-semibold uppercase text-sm tracking-wider text-right">Obtained</th>
                  <th className="py-3 px-4 font-semibold uppercase text-sm tracking-wider text-center">Grade</th>
                </tr>
              </thead>
              <tbody>
                {report.items.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-gray-500 border border-black">No subjects evaluated yet.</td></tr>
                ) : (
                  report.items.map((item, idx) => (
                    <tr key={idx} className="border border-black">
                      <td className="py-3 px-4 font-medium border-r border-black">{item.subjectName}</td>
                      <td className="py-3 px-4 text-gray-600 border-r border-black">{item.examName}</td>
                      <td className="py-3 px-4 text-right border-r border-black">{item.totalMarks}</td>
                      <td className="py-3 px-4 text-right font-medium border-r border-black">{item.marksObtained}</td>
                      <td className="py-3 px-4 text-center font-bold border-black">{item.grade}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Summary Footer */}
          <div className="flex justify-end mb-16">
            <div className="w-64 border-2 border-black">
              <div className="flex justify-between p-3 border-b border-black bg-gray-50">
                <span className="font-semibold">Total Score:</span>
                <span>{report.totalObtained} / {report.totalMarks}</span>
              </div>
              <div className="flex justify-between p-3 border-b border-black bg-gray-50">
                <span className="font-semibold">Percentage:</span>
                <span>{report.average}%</span>
              </div>
              <div className="flex justify-between p-3 bg-black text-white print:bg-gray-200 print:text-black">
                <span className="font-bold uppercase tracking-wider">Final Grade:</span>
                <span className="font-bold">{report.overallGrade}</span>
              </div>
            </div>
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-3 gap-8 mt-24 pt-8 text-center text-sm font-semibold uppercase tracking-wider text-gray-500">
            <div className="border-t border-gray-400 pt-4">Class Teacher</div>
            <div className="border-t border-gray-400 pt-4">Principal</div>
            <div className="border-t border-gray-400 pt-4">Guardian</div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
