
'use client';

import { useState } from 'react';
import * as xlsx from 'xlsx';
import { Student, subjectNames, passMark, maxMarks } from '@/lib/student-data';
import { calculateAllMetrics } from '@/lib/student-analyzer';
import { SummaryCards } from '@/components/summary-cards';
import { SubjectAveragesChart, PassPercentageChart, FailureDistributionChart } from '@/components/student-score-analyzer-charts';
import { StudentRankTable } from '@/components/student-rank-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Download, Upload, Loader2, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

export default function StudentScoreAnalyzerPage() {
    const [studentData, setStudentData] = useState<Student[] | null>(null);
    const [metrics, setMetrics] = useState<ReturnType<typeof calculateAllMetrics> | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [fileName, setFileName] = useState('');

    const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setIsLoading(true);
        setError(null);
        setStudentData(null);
        setMetrics(null);
        setFileName(file.name);

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target?.result as ArrayBuffer);
                const workbook = xlsx.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const jsonData = xlsx.utils.sheet_to_json(worksheet) as any[];

                const requiredColumns = ['registerNumber', 'studentName', ...subjectNames];
                const fileColumns = Object.keys(jsonData[0] || {});
                const missingColumns = requiredColumns.filter(col => !fileColumns.includes(col));

                if (missingColumns.length > 0) {
                    setError(`The uploaded file is missing required columns: ${missingColumns.join(', ')}`);
                    setIsLoading(false);
                    return;
                }
                
                const parsedData: Student[] = jsonData.map(row => {
                    const marks: { [subject: string]: number | null } = {};
                    subjectNames.forEach(subject => {
                        marks[subject] = row[subject] ? Number(row[subject]) : null;
                    });
                    return {
                        registerNumber: String(row.registerNumber),
                        studentName: String(row.studentName),
                        marks,
                    };
                });
                
                setStudentData(parsedData);
                const calculatedMetrics = calculateAllMetrics(parsedData, passMark, maxMarks);
                setMetrics(calculatedMetrics);
            } catch (err) {
                console.error(err);
                setError('An error occurred while processing the file. Please ensure it is a valid Excel file.');
            } finally {
                setIsLoading(false);
            }
        };
        reader.onerror = () => {
            setError('Failed to read the file.');
            setIsLoading(false);
        };
        reader.readAsArrayBuffer(file);
    };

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
                 {metrics && <div className="ml-auto">
                    <Button onClick={handleDownloadPdf}>
                        <Download className="mr-2 h-4 w-4" />
                        Download Report (PDF)
                    </Button>
                </div>}
            </header>
            <main className="flex-1 p-4 md:p-6 lg:p-8">
                 <div className="mx-auto w-full max-w-7xl space-y-8">
                    {!metrics && (
                        <Card className="max-w-xl mx-auto">
                            <CardHeader>
                                <CardTitle>Upload Student Data</CardTitle>
                                <CardDescription>Select an Excel (.xlsx) file with student scores to begin the analysis.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                 <div className="flex items-center space-x-2">
                                    <Input
                                        id="file-upload"
                                        type="file"
                                        accept=".xlsx"
                                        onChange={handleFileUpload}
                                        className="hidden"
                                    />
                                    <label htmlFor="file-upload" className="flex-1">
                                        <Button asChild variant="outline">
                                            <span>
                                                <Upload className="mr-2 h-4 w-4"/>
                                                {fileName || 'Choose a file...'}
                                            </span>
                                        </Button>
                                    </label>
                                </div>
                                {isLoading && (
                                    <div className="flex items-center text-muted-foreground">
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Processing your file, please wait...
                                    </div>
                                )}
                                {error && (
                                    <div className="flex items-center text-destructive">
                                        <AlertTriangle className="mr-2 h-4 w-4" />
                                        <p className="text-sm">{error}</p>
                                    </div>
                                )}
                                <div className="text-xs text-muted-foreground pt-4">
                                    <p className="font-bold">Required columns in Excel:</p>
                                    <p>registerNumber, studentName, {subjectNames.join(', ')}</p>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {metrics && (
                        <div id="performance-report" className="space-y-8">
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
                    )}
                 </div>
            </main>
        </div>
    );
}
