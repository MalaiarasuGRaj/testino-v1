
export interface Student {
    registerNumber: string;
    studentName: string;
    marks: { [subject: string]: number | null };
}
