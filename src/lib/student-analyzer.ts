
import { Student } from './student-data';

interface SubjectMetric {
    subject: string;
    average: number;
    passCount: number;
    failCount: number;
    passPercentage: number;
    highest: number;
    lowest: number;
    studentRankings: { rank: number; studentName: string; marks: number }[];
}

interface ClassRanking {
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

interface AllMetrics {
    totalStudents: number;
    overallClassAverage: number;
    overallPassPercentage: number;
    bestPerformingSubject: { name: string; passPercentage: number };
    subjectMetrics: SubjectMetric[];
    classRanking: ClassRanking[];
    failureDistribution: { name: string, value: number }[];
}

// Helper to get marks safely (handles null)
const getMark = (mark: number | null | undefined): number => mark || 0;

// Calculate metrics for a single subject
function calculateSubjectMetrics(students: Student[], subject: string, passMark: number, maxMarks: number): SubjectMetric {
    const marks = students.map(s => getMark(s.marks[subject])).filter(m => m !== undefined);
    const validStudents = students.filter(s => s.marks[subject] !== undefined && s.marks[subject] !== null);

    const totalMarks = marks.reduce((sum, mark) => sum + mark, 0);
    const average = marks.length > 0 ? parseFloat((totalMarks / marks.length).toFixed(2)) : 0;
    
    const passCount = marks.filter(mark => mark >= passMark).length;
    const failCount = marks.length - passCount;
    const passPercentage = marks.length > 0 ? parseFloat(((passCount / marks.length) * 100).toFixed(2)) : 0;

    const highest = Math.max(...marks, 0);
    const lowest = Math.min(...marks, 0);

    const sortedStudents = [...validStudents]
        .sort((a, b) => getMark(b.marks[subject]) - getMark(a.marks[subject]));

    const studentRankings: { rank: number; studentName: string; marks: number }[] = [];
    sortedStudents.forEach((student, index) => {
        const mark = getMark(student.marks[subject]);
        let rank = index + 1;
        if (index > 0 && mark === getMark(sortedStudents[index - 1].marks[subject])) {
            rank = studentRankings[index - 1].rank;
        }
        studentRankings.push({ rank, studentName: student.studentName, marks: mark });
    });


    return { subject, average, passCount, failCount, passPercentage, highest, lowest, studentRankings };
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
    const overallClassAverage = subjectMetrics.length > 0 ? parseFloat((totalAverage / subjectMetrics.length).toFixed(2)) : 0;
    
    const totalPassPercentage = subjectMetrics.reduce((sum, metric) => sum + metric.passPercentage, 0);
    const overallPassPercentage = subjectMetrics.length > 0 ? parseFloat((totalPassPercentage / subjectMetrics.length).toFixed(2)) : 0;

    const bestPerformingSubject = [...subjectMetrics].sort((a, b) => b.passPercentage - a.passPercentage)[0] || { subject: 'N/A', passPercentage: 0 };

    const classRanking = calculateClassRanking(students, passMark, subjectNames);
    
    const failureDistributionRaw = calculateFailureDistribution(students, passMark, subjectNames);
    const failureDistribution = Object.entries(failureDistributionRaw).map(([name, value]) => ({ name, value }));

    return {
        totalStudents,
        overallClassAverage,
        overallPassPercentage,
        bestPerformingSubject: { name: bestPerformingSubject.subject, passPercentage: bestPerformingSubject.passPercentage },
        subjectMetrics,
        classRanking,
        failureDistribution,
    };
}
