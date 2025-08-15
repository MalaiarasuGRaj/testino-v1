
import { Student } from './student-data';

export interface SubjectMetric {
    subject: string;
    average: number;
    passCount: number;
    failCount: number;
    passPercentage: number;
    highest: number;
    lowest: number;
}

export interface ClassRanking {
    rank: number;
    studentName: string;
    totalMarks: number;
    status: 'Pass' | 'Fail';
}

interface FailureDistribution {
    'Failed in 1 Subject': number;
    'Failed in 2 Subjects': number;
    'Failed in 3+ Subjects': number;
}

export interface AllMetrics {
    totalStudents: number;
    overallClassAverage: number;
    overallPassPercentage: number;
    bestPerformingSubject: { name: string; passPercentage: number };
    worstPerformingSubject: { name: string; passPercentage: number };
    subjectMetrics: SubjectMetric[];
    classRanking: ClassRanking[];
    failureDistribution: { name: string, value: number }[];
}

// Helper to get marks safely (handles null)
const getMark = (mark: number | null | undefined): number => mark || 0;

// Calculate metrics for a single subject
function calculateSubjectMetrics(students: Student[], subject: string, passMark: number, maxMarks: number): SubjectMetric {
    const validMarks = students.map(s => s.marks[subject]).filter(m => m !== null && m !== undefined) as number[];

    if (validMarks.length === 0) {
        return { subject, average: 0, passCount: 0, failCount: 0, passPercentage: 0, highest: 0, lowest: 0 };
    }
    
    const totalMarks = validMarks.reduce((sum, mark) => sum + mark, 0);
    const average = parseFloat((totalMarks / validMarks.length).toFixed(2));
    
    const passCount = validMarks.filter(mark => mark >= passMark).length;
    const failCount = validMarks.length - passCount;
    const passPercentage = parseFloat(((passCount / validMarks.length) * 100).toFixed(2));

    const highest = Math.max(...validMarks);
    const lowest = Math.min(...validMarks);

    return { subject, average, passCount, failCount, passPercentage, highest, lowest };
}

// Calculate overall class ranking
function calculateClassRanking(students: Student[], passMark: number, subjectNames: string[]): ClassRanking[] {
    const studentTotals = students.map(student => {
        const totalMarks = subjectNames.reduce((sum, subject) => sum + getMark(student.marks[subject]), 0);
        const subjectsFailed = subjectNames.filter(subject => getMark(student.marks[subject]) < passMark).length;
        const status = subjectsFailed === 0 ? 'Pass' : 'Fail';
        return { studentName: student.studentName, totalMarks, status };
    });

    const sortedStudents = [...studentTotals].sort((a, b) => b.totalMarks - a.totalMarks);

    const classRanking: ClassRanking[] = [];
    sortedStudents.forEach((student, index) => {
        let rank = index + 1;
        if (index > 0 && student.totalMarks === sortedStudents[index - 1].totalMarks) {
            rank = classRanking[index - 1].rank;
        }
        classRanking.push({ ...student, rank });
    });

    return classRanking;
}

// Calculate failure distribution
function calculateFailureDistribution(students: Student[], passMark: number, subjectNames: string[]): FailureDistribution {
    const distribution: FailureDistribution = {
        'Failed in 1 Subject': 0,
        'Failed in 2 Subjects': 0,
        'Failed in 3+ Subjects': 0,
    };

    students.forEach(student => {
        const failedSubjectsCount = subjectNames.filter(subject => getMark(student.marks[subject]) < passMark).length;
        if (failedSubjectsCount === 1) {
            distribution['Failed in 1 Subject']++;
        } else if (failedSubjectsCount === 2) {
            distribution['Failed in 2 Subjects']++;
        } else if (failedSubjectsCount >= 3) {
            distribution['Failed in 3+ Subjects']++;
        }
    });

    return distribution;
}


// Main function to calculate all metrics
export function calculateAllMetrics(students: Student[], passPercentage: number, maxMarks: number, subjectNames: string[]): AllMetrics {
    const totalStudents = students.length;
    const passMark = (maxMarks * passPercentage) / 100;

    const subjectMetrics = subjectNames.map(subject => 
        calculateSubjectMetrics(students, subject, passMark, maxMarks)
    );

    const totalAverage = subjectMetrics.reduce((sum, metric) => sum + metric.average, 0);
    const overallClassAverage = subjectMetrics.length > 0 ? parseFloat((totalAverage / subjectMetrics.length / maxMarks * 100).toFixed(2)) : 0;
    
    const totalPassCount = subjectMetrics.reduce((sum, metric) => sum + metric.passCount, 0);
    const totalStudentsWithMarks = subjectMetrics.reduce((sum, metric) => sum + (metric.passCount + metric.failCount), 0)
    const overallPassPercentage = totalStudentsWithMarks > 0 ? parseFloat(((totalPassCount / totalStudentsWithMarks) * 100).toFixed(2)) : 0;


    const sortedByPerformance = [...subjectMetrics].sort((a, b) => b.passPercentage - a.passPercentage);
    const bestPerformingSubject = sortedByPerformance[0] || { subject: 'N/A', passPercentage: 0 };
    const worstPerformingSubject = sortedByPerformance[sortedByPerformance.length - 1] || { subject: 'N/A', passPercentage: 0 };


    const classRanking = calculateClassRanking(students, passMark, subjectNames);
    
    const failureDistributionRaw = calculateFailureDistribution(students, passMark, subjectNames);
    const failureDistribution = Object.entries(failureDistributionRaw).map(([name, value]) => ({ name, value }));

    return {
        totalStudents,
        overallClassAverage,
        overallPassPercentage,
        bestPerformingSubject: { name: bestPerformingSubject.subject, passPercentage: bestPerformingSubject.passPercentage },
        worstPerformingSubject: { name: worstPerformingSubject.subject, passPercentage: worstPerformingSubject.passPercentage },
        subjectMetrics,
        classRanking,
        failureDistribution,
    };
}
