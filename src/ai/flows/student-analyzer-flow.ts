
'use server';
/**
 * @fileOverview An AI agent for analyzing student performance and generating insights.
 * 
 * - generatePerformanceAnalysis - A function that uses an LLM to generate a textual analysis of student metrics.
 * - downloadPerformanceReportDocx - A function that converts the AI-generated analysis into a DOCX file.
 * - AllMetrics - The input type for the generatePerformanceAnalysis function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { AllMetrics } from '@/lib/student-analyzer';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
} from 'docx';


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


export async function downloadPerformanceReportDocx(analysisText: string, fileName: string): Promise<Blob> {
    const reportTitle = "Student Performance Analysis Report";
    const date = new Date().toLocaleDateString('en-CA');

    // Simple markdown to docx conversion
    const paragraphs: Paragraph[] = [];
    const lines = analysisText.split('\n');

    for(const line of lines) {
        if (line.startsWith('## ')) {
            paragraphs.push(new Paragraph({
                text: line.substring(3),
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 200, after: 100 },
            }));
        } else if (line.startsWith('- ')) {
             paragraphs.push(new Paragraph({
                text: line.substring(2),
                bullet: {
                    level: 0,
                },
                 style: 'ListParagraph'
            }));
        } else if (line.trim() !== '') {
            paragraphs.push(new Paragraph({ text: line }));
        }
    }


    const doc = new Document({
        sections: [{
            children: [
                new Paragraph({
                    text: reportTitle,
                    heading: HeadingLevel.TITLE,
                    alignment: AlignmentType.CENTER,
                }),
                 new Paragraph({
                    text: `Date: ${date}`,
                    alignment: AlignmentType.CENTER,
                    spacing: { after: 400 },
                }),
                ...paragraphs,
            ],
        }],
    });

    const blob = await Packer.toBlob(doc);
    return blob;
}
