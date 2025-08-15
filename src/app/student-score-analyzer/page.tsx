
'use client';

import { useState } from 'react';
import * as xlsx from 'xlsx';
import { Student } from '@/lib/student-data';
import { calculateAllMetrics } from '@/lib/student-analyzer';
import { SummaryCards } from '@/components/summary-cards';
import { SubjectAveragesChart, PassPercentageChart, FailureDistributionChart } from '@/components/student-score-analyzer-charts';
import { StudentRankTable } from '@/components/student-rank-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Download, Upload, Loader2, AlertTriangle, Check, ChevronsUpDown } from 'lucide-react';
import Link from 'next/link';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';


type Step = 'upload' | 'mapColumns' | 'report';

interface ColumnMapping {
    registerNumber: string;
    studentName: string;
    subjects: string[];
}

export default function StudentScoreAnalyzerPage() {
    const [step, setStep] = useState<Step>('upload');
    const [rawData, setRawData] = useState<any[]>([]);
    const [columns, setColumns] = useState<string[]>([]);
    const [columnMapping, setColumnMapping] = useState<ColumnMapping>({ registerNumber: '', studentName: '', subjects: [] });
    const [maxMarks, setMaxMarks] = useState<number>(100);
    const [passPercentage, setPassPercentage] = useState<number>(40);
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
        setFileName(file.name);

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target?.result as ArrayBuffer);
                const workbook = xlsx.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const jsonData = xlsx.utils.sheet_to_json(worksheet) as any[];

                if (jsonData.length === 0) {
                    setError("The uploaded file is empty or couldn't be read.");
                    setIsLoading(false);
                    return;
                }

                const fileColumns = Object.keys(jsonData[0] || {});
                setColumns(fileColumns);
                setRawData(jsonData);
                setStep('mapColumns');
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

    const handleMappingSubmit = () => {
        if (!columnMapping.registerNumber || !columnMapping.studentName || columnMapping.subjects.length === 0) {
            setError('Please map all required fields: Register Number, Student Name, and at least one Subject.');
            return;
        }
        if (passPercentage < 0 || passPercentage > 100) {
            setError('Pass Percentage must be between 0 and 100.');
            return;
        }
        if (maxMarks <= 0) {
            setError('Maximum Marks must be greater than 0.');
            return;
        }

        setError(null);
        setIsLoading(true);
        
        try {
            const parsedData: Student[] = rawData.map(row => {
                const marks: { [subject: string]: number | null } = {};
                columnMapping.subjects.forEach(subjectCol => {
                    marks[subjectCol] = row[subjectCol] ? Number(row[subjectCol]) : null;
                });
                return {
                    registerNumber: String(row[columnMapping.registerNumber]),
                    studentName: String(row[columnMapping.studentName]),
                    marks,
                };
            });

            setStudentData(parsedData);
            const calculatedMetrics = calculateAllMetrics(parsedData, passPercentage, maxMarks, columnMapping.subjects);
            setMetrics(calculatedMetrics);
            setStep('report');
        } catch (err) {
            console.error(err);
            setError('An error occurred while applying the column mapping. Please check your selections.');
        } finally {
            setIsLoading(false);
        }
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

    const resetState = () => {
        setStep('upload');
        setRawData([]);
        setColumns([]);
        setColumnMapping({ registerNumber: '', studentName: '', subjects: [] });
        setMaxMarks(100);
        setPassPercentage(40);
        setStudentData(null);
        setMetrics(null);
        setError(null);
        setFileName('');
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
                {step === 'report' && (
                    <div className="ml-auto flex items-center gap-4">
                        <Button onClick={handleDownloadPdf}>
                            <Download className="mr-2 h-4 w-4" />
                            Download Report (PDF)
                        </Button>
                         <Button onClick={resetState} variant="outline">
                            <Upload className="mr-2 h-4 w-4" />
                            Analyze Another File
                        </Button>
                    </div>
                )}
            </header>
            <main className="flex-1 p-4 md:p-6 lg:p-8">
                 <div className="mx-auto w-full max-w-7xl space-y-8">
                    {step === 'upload' && (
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
                                    <label htmlFor="file-upload" className="w-full">
                                        <Button asChild variant="outline" className="w-full justify-start text-muted-foreground">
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
                            </CardContent>
                        </Card>
                    )}

                    {step === 'mapColumns' && (
                        <Card className="max-w-3xl mx-auto">
                            <CardHeader>
                                <CardTitle>Configure Your Analysis</CardTitle>
                                <CardDescription>Map your data columns and set the analysis parameters.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label>Register Number Column</Label>
                                        <Select onValueChange={(value) => setColumnMapping(prev => ({ ...prev, registerNumber: value }))} value={columnMapping.registerNumber}>
                                            <SelectTrigger><SelectValue placeholder="Select a column..." /></SelectTrigger>
                                            <SelectContent>
                                                {columns.map(col => <SelectItem key={`reg-${col}`} value={col}>{col}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Student Name Column</Label>
                                        <Select onValueChange={(value) => setColumnMapping(prev => ({ ...prev, studentName: value }))} value={columnMapping.studentName}>
                                            <SelectTrigger><SelectValue placeholder="Select a column..." /></SelectTrigger>
                                            <SelectContent>
                                                {columns.map(col => <SelectItem key={`name-${col}`} value={col}>{col}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <Label>Subject Columns (Marks)</Label>
                                    <CardDescription>Select all columns that contain student marks for analysis.</CardDescription>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
                                        {columns
                                            .filter(c => c !== columnMapping.registerNumber && c !== columnMapping.studentName)
                                            .map(col => (
                                            <div key={`sub-${col}`} className="flex items-center space-x-2">
                                                <Checkbox
                                                    id={`sub-${col}`}
                                                    checked={columnMapping.subjects.includes(col)}
                                                    onCheckedChange={(checked) => {
                                                        setColumnMapping(prev => ({
                                                            ...prev,
                                                            subjects: checked
                                                                ? [...prev.subjects, col]
                                                                : prev.subjects.filter(s => s !== col)
                                                        }));
                                                    }}
                                                />
                                                <label htmlFor={`sub-${col}`} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                                    {col}
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                                      <div className="space-y-2">
                                        <Label htmlFor="max-marks">Maximum Marks</Label>
                                        <Input 
                                            id="max-marks" 
                                            type="number" 
                                            value={maxMarks} 
                                            onChange={(e) => setMaxMarks(Number(e.target.value))}
                                            placeholder="e.g., 100"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="pass-percentage">Pass Percentage (%)</Label>
                                        <Input 
                                            id="pass-percentage" 
                                            type="number" 
                                            value={passPercentage} 
                                            onChange={(e) => setPassPercentage(Number(e.target.value))}
                                            placeholder="e.g., 40"
                                        />
                                    </div>
                                </div>


                                {error && (
                                    <div className="flex items-center text-destructive">
                                        <AlertTriangle className="mr-2 h-4 w-4" />
                                        <p className="text-sm">{error}</p>
                                    </div>
                                )}
                                <Button onClick={handleMappingSubmit} disabled={isLoading} className="w-full">
                                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Generate Report'}
                                </Button>
                            </CardContent>
                        </Card>
                    )}

                    {step === 'report' && metrics && (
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
