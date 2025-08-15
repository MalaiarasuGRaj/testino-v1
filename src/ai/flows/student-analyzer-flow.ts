
'use server';
/**
 * @fileOverview An AI agent for analyzing student performance and generating insights.
 * 
 * - generatePerformanceAnalysis - A function that uses an LLM to generate a textual analysis of student metrics.
 * - downloadPerformanceReportPdf - A function that converts the AI-generated analysis into a PDF file.
 * - AllMetrics - The input type for the generatePerformanceAnalysis function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { AllMetrics } from '@/lib/student-analyzer';
import { jsPDF } from 'jspdf';


const PerformanceAnalysisInputSchema = z.any();
const PerformanceAnalysisOutputSchema = z.object({
    analysisText: z.string().describe("A concise, one-page textual analysis of the student performance data, formatted in markdown with headings for 'Overall Performance Summary', 'Subject Highlights', 'Failure Analysis and Observations', and 'Recommendations'.")
});
export type PerformanceAnalysis = z.infer<typeof PerformanceAnalysisOutputSchema>;

const generateAnalysisPrompt = ai.definePrompt({
    name: 'generateStudentPerformanceAnalysisPrompt',
    input: { schema: PerformanceAnalysisInputSchema },
    output: { schema: PerformanceAnalysisOutputSchema },
    prompt: `
        You are an expert academic analyst. Based on the following student performance metrics, generate a concise, formal, one-page report.
        The report should be structured with the following markdown headings:
        - ## Overall Performance Summary
        - ## Subject Highlights
        - ## Failure Analysis and Observations
        - ## Recommendations

        Metrics Data:
        \`\`\`json
        {{{json anaylsisInput}}}
        \`\`\`

        Instructions:
        1.  **Overall Performance Summary**: Start with a summary of the class's overall average, pass percentage, and the total number of students.
        2.  **Subject Highlights**: Identify the best and worst-performing subjects based on pass percentage and average scores. Mention them by name.
        3.  **Failure Analysis and Observations**: Analyze the failure distribution. Comment on how many students failed in 1, 2, or 3+ subjects. Note any subjects where failures are particularly high.
        4.  **Recommendations**: Provide actionable, data-driven suggestions for improvement. Recommendations could be for students, teachers, or the institution.
        5.  The tone must be formal, academic, and data-driven. Keep the entire analysis crisp and under one page.
    `,
});

const performanceAnalysisFlow = ai.defineFlow(
    {
        name: 'performanceAnalysisFlow',
        inputSchema: PerformanceAnalysisInputSchema,
        outputSchema: PerformanceAnalysisOutputSchema,
    },
    async (anaylsisInput) => {
        const { output } = await generateAnalysisPrompt({ anaylsisInput });
        if (!output) {
            throw new Error("Failed to generate performance analysis, output is null.");
        }
        return output;
    }
);

export async function generatePerformanceAnalysis(input: AllMetrics): Promise<PerformanceAnalysis> {
    return await performanceAnalysisFlow(input);
}


export async function downloadPerformanceReportPdf(analysisText: string, fileName: string): Promise<Blob> {
    const doc = new jsPDF();
    const reportTitle = "Student Performance Analysis Report";
    const date = new Date().toLocaleDateString('en-CA');

    doc.setFontSize(18);
    doc.text(reportTitle, 105, 20, { align: 'center' });
    doc.setFontSize(11);
    doc.text(`Date: ${date}`, 105, 28, { align: 'center' });

    let yPos = 40;
    const margin = 15;
    const maxWidth = doc.internal.pageSize.getWidth() - margin * 2;

    const lines = analysisText.split('\n');

    const processLine = (line: string, startX: number, y: number) => {
        const parts = line.split(/(\*\*.*?\*\*)/g).filter(p => p);
        let currentX = startX;

        for (const part of parts) {
            if (part.startsWith('**') && part.endsWith('**')) {
                doc.setFont('helvetica', 'bold');
                const text = part.slice(2, -2);
                doc.text(text, currentX, y);
                currentX += doc.getStringUnitWidth(text) * doc.getFontSize() / doc.internal.scaleFactor;
            } else {
                doc.setFont('helvetica', 'normal');
                doc.text(part, currentX, y);
                currentX += doc.getStringUnitWidth(part) * doc.getFontSize() / doc.internal.scaleFactor;
            }
        }
    };


    for (const line of lines) {
        if (yPos > 280) { // Add new page if content overflows
            doc.addPage();
            yPos = 20;
        }

        if (line.startsWith('## ')) {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(14);
            const text = line.substring(3);
            const splitText = doc.splitTextToSize(text, maxWidth);
            doc.text(splitText, margin, yPos);
            yPos += (splitText.length * 7) + 4; // Add extra space after heading
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(11);
        } else if (line.startsWith('- ')) {
            const text = line.substring(2);
            const splitText = doc.splitTextToSize(text, maxWidth - 5);
             if (splitText.length > 0) {
                processLine(`• ${splitText[0]}`, margin, yPos);
                if (splitText.length > 1) {
                    doc.text(splitText.slice(1), margin + 5, yPos + 5);
                    yPos += (splitText.length * 5);
                }
            }
            yPos += 5;
        } else if (line.trim() !== '') {
            const splitText = doc.splitTextToSize(line, maxWidth);
             splitText.forEach((l: string, i: number) => {
                 processLine(l, margin, yPos + (i * 5));
             });
            yPos += (splitText.length * 5) + 2;
        }
    }

    return doc.output('blob');
}
