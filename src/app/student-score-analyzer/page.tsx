
'use client';

import { studentData, subjectNames, passMark, maxMarks } from '@/lib/student-data';
import { calculateAllMetrics } from '@/lib/student-analyzer';
import { SummaryCards } from '@/components/summary-cards';
import { SubjectAveragesChart, PassPercentageChart, FailureDistributionChart } from '@/components/student-score-analyzer-charts';
import { StudentRankTable } from '@/components/student-rank-table';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download } from 'lucide-react';
import Link from 'next/link';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

export default function StudentScoreAnalyzerPage() {
    const metrics = calculateAllMetrics(studentData, passMark, maxMarks);

    const handleDownloadPdf = async () => {
        const reportElement = document.getElementById('performance-report');
        if (!reportElement) return;

        const canvas = await html2canvas(reportElement, { scale: 2 });
        const imgData = canvas.toDataURL('image/png');

        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);

        const date = new Date().toLocaleDateString('en-CA');
        pdf.save(`Class_Performance_Report_${date}.pdf`);
    };


    return (
        <div className="flex min-h-screen w-full flex-col bg-background">
            <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b bg-background px-4 md:px-6">
                <Link href="/" passHref>
                    <Button variant="outline" size="icon" className="h-8 w-8">
                        <ArrowLeft className="h-4 w-4" />
                        <span className="sr-only">Back</span>
                    </Button>
                </Link>
                <h1 className="text-xl font-semibold">Student Score Analyzer</h1>
                 <div className="ml-auto">
                    <Button onClick={handleDownloadPdf}>
                        <Download className="mr-2 h-4 w-4" />
                        Download Report (PDF)
                    </Button>
                </div>
            </header>
            <main id="performance-report" className="flex-1 p-4 md:p-6 lg:p-8 bg-muted/40">
                <div className="mx-auto w-full max-w-7xl space-y-8">
                     <div className="text-center">
                        <h2 className="text-3xl font-bold tracking-tight">Performance Overview</h2>
                        <p className="text-muted-foreground">Class-level and Subject-level Performance Metrics</p>
                    </div>

                    <SummaryCards metrics={metrics} />

                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 xl:grid-cols-3">
                        <div className="xl:col-span-2">
                             <SubjectAveragesChart data={metrics.subjectMetrics} />
                        </div>
                       <PassPercentageChart data={metrics.subjectMetrics} />
                    </div>
                     <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 xl:grid-cols-3">
                       <div className="xl:col-span-1">
                            <FailureDistributionChart data={metrics.failureDistribution} />
                        </div>
                        <div className="xl:col-span-2">
                            <StudentRankTable data={metrics.classRanking} />
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
