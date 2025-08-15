
export interface Student {
    registerNumber: string;
    studentName: string;
    marks: { [subject: string]: number | null };
}

export const passMark = 40;
export const maxMarks = 100;
