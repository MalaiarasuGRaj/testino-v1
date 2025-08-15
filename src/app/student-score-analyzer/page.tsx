'use client';

import { useState } from 'react';
import * as xlsx from 'xlsx';
import { Student } from '@/lib/student-data';
import { AllMetrics, calculateAllMetrics } from '@/lib/student-analyzer';
import { sampleStudentData } from '@/lib/sample-data';
import { SummaryCards } from '@/components/summary-cards';
import { SubjectAveragesChart, PassPercentageChart, FailureDistributionChart } from '@/components/student-score-analyzer-charts';
import { StudentRankTable } from '@/components/student-rank-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Download, Upload, Loader2, AlertTriangle, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { generatePerformanceAnalysis, downloadPerformanceReportPdf } from '@/ai/flows/student-analyzer-flow';
import { Separator } from '@/components/ui/separator';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ThemeToggle } from '@/components/theme-toggle';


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
    const [metrics, setMetrics] = useState<AllMetrics | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isAiLoading, setIsAiLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [fileName, setFileName] = useState('');
    const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
    const [isAlertDialogOpen, setIsAlertDialogOpen] = useState(false);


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

    const handleUseSampleData = () => {
        setIsLoading(true);
        setError(null);
        setFileName('sample-student-data.xlsx');

        const sampleColumns = Object.keys(sampleStudentData[0] || {});
        setColumns(sampleColumns);
        setRawData(sampleStudentData);

        // Pre-fill column mapping for sample data
        setColumnMapping({
            registerNumber: 'Reg.No',
            studentName: 'Student Name',
            subjects: sampleColumns.filter(c => c !== 'Reg.No' && c !== 'Student Name'),
        });
        
        setStep('mapColumns');
        setIsLoading(false);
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

    const handleGenerateAnalysis = async () => {
        if (!metrics) return;
        setIsAiLoading(true);
        setAiAnalysis(null);
        try {
            const result = await generatePerformanceAnalysis(metrics);
            setAiAnalysis(result.analysisText);
            setIsAlertDialogOpen(true);
        } catch (error) {
            console.error('Error generating AI analysis:', error);
            setError("Failed to generate AI analysis. Please try again.");
        } finally {
            setIsAiLoading(false);
        }
    };


    const handleDownloadReport = async () => {
        if (!aiAnalysis) return;
        
        const pdfFileName = `Testino_Performance_Report.pdf`;
        try {
            const pdfBlob = await downloadPerformanceReportPdf(aiAnalysis, pdfFileName);
            const url = URL.createObjectURL(pdfBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = pdfFileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch(e) {
            console.error("failed to download pdf", e);
        }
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
        setAiAnalysis(null);
    };

    const renderMarkdown = (text: string) => {
        const parts = text.split(/(\*\*.*?\*\*)/g);
        return parts.map((part, i) => {
            if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={i}>{part.slice(2, -2)}</strong>;
            }
            return part;
        });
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
                <div className="ml-auto flex items-center gap-2">
                 <ThemeToggle />
                {step === 'report' && (
                    <div className="flex items-center gap-4">
                        {aiAnalysis ? (
                             <Button onClick={handleDownloadReport}>
                                <Download className="mr-2 h-4 w-4" />
                                Download Report
                            </Button>
                        ) : (
                            <Button onClick={handleGenerateAnalysis} disabled={isAiLoading}>
                                {isAiLoading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Analyzing...
                                    </>
                                ) : (
                                    <>
                                        <Sparkles className="mr-2 h-4 w-4" />
                                        Generate AI Analysis
                                    </>
                                )}
                            </Button>
                        )}
                         <Button onClick={resetState} variant="outline">
                            <Upload className="mr-2 h-4 w-4" />
                            Analyze Another File
                        </Button>
                    </div>
                )}
                </div>
            </header>
            <main className="flex-1 p-4 md:p-6 lg:p-8">
                 <div className="mx-auto w-full max-w-7xl space-y-8">
                    {step === 'upload' && (
                        <Card className="max-w-xl mx-auto">
                            <CardHeader>
                                <CardTitle>Upload Student Data</CardTitle>
                                <CardDescription>Select an Excel (.xlsx) file with student scores to begin.</CardDescription>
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
                                <div className="relative">
                                    <div className="absolute inset-0 flex items-center">
                                        <span className="w-full border-t" />
                                    </div>
                                    <div className="relative flex justify-center text-xs uppercase">
                                        <span className="bg-background px-2 text-muted-foreground">
                                        Or
                                        </span>
                                    </div>
                                </div>
                                <Button onClick={handleUseSampleData} variant="secondary" className="w-full">
                                    Proceed with Sample Data
                                </Button>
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
                                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pt-2">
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
                                                <label htmlFor={`sub-${col}`} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 truncate" title={col}>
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

                            <Separator />

                            <div className="space-y-4">
                                <div className="text-center">
                                    <h2 className="text-3xl font-bold tracking-tight">AI-Powered Analysis</h2>
                                     <p className="text-muted-foreground">A detailed analysis of student performance with actionable insights.</p>
                                </div>
                                { isAiLoading && (
                                     <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border p-8">
                                        <Loader2 className="h-16 w-16 animate-spin text-primary mb-4" />
                                        <p className="text-muted-foreground">The AI is analyzing the performance data...</p>
                                    </div>
                                )}
                                { aiAnalysis && (
                                     <Card>
                                        <CardContent className="p-6 prose prose-sm max-w-none dark:prose-invert">
                                            {aiAnalysis.split('\n').map((line, index) => {
                                                if (line.startsWith('## ')) {
                                                    return <h2 key={index} className="text-xl font-semibold mt-6 mb-2">{renderMarkdown(line.substring(3))}</h2>
                                                }
                                                if (line.startsWith('- ')) {
                                                    return <li key={index} className="ml-4 list-disc">{renderMarkdown(line.substring(2))}</li>
                                                }
                                                return <p key={index}>{renderMarkdown(line)}</p>
                                            })}
                                        </CardContent>
                                    </Card>
                                )}
                                { !aiAnalysis && !isAiLoading && <div className="text-center text-muted-foreground p-8">Click "Generate AI Analysis" to get a detailed report.</div>}
                            </div>
                        </div>
                    )}
                 </div>
            </main>
             <AlertDialog open={isAlertDialogOpen} onOpenChange={setIsAlertDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Report Ready</AlertDialogTitle>
                    <AlertDialogDescription>
                        Your AI-powered performance report has been successfully generated. You can now download it.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogAction onClick={() => setIsAlertDialogOpen(false)}>Close</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}