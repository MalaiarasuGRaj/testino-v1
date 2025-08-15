
export interface Student {
    registerNumber: string;
    studentName: string;
    marks: { [subject: string]: number | null };
}

export const passMark = 40;
export const maxMarks = 100;

export const subjectNames = ["Physics", "Chemistry", "Biology", "History", "English"];

// Sample Data is no longer used by the page, but kept here for reference/testing.
export const studentData: Student[] = [
    { registerNumber: "S001", studentName: "Alice", marks: { Physics: 85, Chemistry: 92, Biology: 78, History: 88, English: 95 } },
    { registerNumber: "S002", studentName: "Bob", marks: { Physics: 35, Chemistry: 45, Biology: 60, History: 55, English: 65 } },
    { registerNumber: "S003", studentName: "Charlie", marks: { Physics: 95, Chemistry: 98, Biology: 92, History: 91, English: 99 } },
    { registerNumber: "S004", studentName: "David", marks: { Physics: 22, Chemistry: 30, Biology: 25, History: 40, English: 50 } },
    { registerNumber: "S005", studentName: "Eve", marks: { Physics: 75, Chemistry: 80, Biology: 85, History: 70, English: 82 } },
    { registerNumber: "S006", studentName: "Frank", marks: { Physics: 60, Chemistry: 65, Biology: 70, History: null, English: 75 } },
    { registerNumber: "S007", studentName: "Grace", marks: { Physics: 88, Chemistry: 85, Biology: 90, History: 92, English: 89 } },
    { registerNumber: "S008", studentName: "Heidi", marks: { Physics: 30, Chemistry: 25, Biology: 38, History: 33, English: 45 } },
    { registerNumber: "S009", studentName: "Ivan", marks: { Physics: 48, Chemistry: 52, Biology: 55, History: 60, English: 58 } },
    { registerNumber: "S010", studentName: "Judy", marks: { Physics: 92, Chemistry: 89, Biology: 94, History: 96, English: 91 } },
    { registerNumber: "S011", studentName: "Kevin", marks: { Physics: 38, Chemistry: 42, Biology: 29, History: 41, English: 35 } },
    { registerNumber: "S012", studentName: "Linda", marks: { Physics: 55, Chemistry: 58, Biology: 62, History: 65, English: 68 } },
];
