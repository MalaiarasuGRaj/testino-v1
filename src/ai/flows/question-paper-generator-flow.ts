
'use server';
/**
 * @fileOverview A question paper generation AI agent.
 *
 * - generateQuestionPaper - A function that handles the question paper generation process.
 * - downloadQuestionPaperDocx - A function that converts question paper data to a DOCX file.
 * - QuestionPaperFormValues - The input type for the generateQuestionPaper function.
 * - QuestionPaper - The return type for the generateQuestionPaper function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
} from 'docx';

// Zod schema for the form input
const QuestionPaperFormValuesSchema = z.object({
  topics: z.string().min(1, { message: 'Please enter at least one topic.' }),
  description: z.string().max(100, { message: 'Description must not exceed 100 words.' }).optional(),
  num2MarkQuestions: z.coerce.number().int().min(1, { message: 'Must be at least 1.' }),
  num5MarkQuestions: z.coerce.number().int().min(1, { message: 'Must be at least 1.' }),
  num12MarkQuestions: z.coerce.number().int().min(1, { message: 'Must be at least 1.' }),
});
export type QuestionPaperFormValues = z.infer<typeof QuestionPaperFormValuesSchema>;

const TwelveMarkQuestionPartSchema = z.object({
    partA: z.string().describe("The text for Part A of the question (8 marks), including the K-level tag (e.g., '[K2]')."),
    partB: z.string().describe("The text for Part B of the question (4 marks), including the K-level tag (e.g., '[K3]')."),
});

const TwelveMarkQuestionSchema = z.object({
    question: TwelveMarkQuestionPartSchema,
    choice: TwelveMarkQuestionPartSchema,
});

// Zod schema for the structured question paper output
const QuestionPaperOutputSchema = z.object({
  title: z.string().describe('A relevant title for the question paper.'),
  totalMarks: z.number().describe('The total marks for the paper.'),
  sectionA: z.array(z.string()).describe("An array of 2-mark questions, each including a K-level tag (e.g., '[K2]')."),
  sectionB: z.array(z.string()).describe("An array of 5-mark questions, each including a K-level tag (e.g., '[K3]')."),
  sectionC: z.array(TwelveMarkQuestionSchema).describe('An array of 12-mark questions with internal choices.'),
});
export type QuestionPaper = z.infer<typeof QuestionPaperOutputSchema>;

const generateQuestionPaperPrompt = ai.definePrompt({
  name: 'generateQuestionPaperPrompt',
  input: { schema: QuestionPaperFormValuesSchema },
  output: { schema: QuestionPaperOutputSchema },
  prompt: `
    You are an expert in creating formal academic exam papers based on Bloom's Taxonomy. Generate a question paper based on the following specifications.

    Topics: {{{topics}}}
    {{#if description}}
    Paper Description: {{{description}}}
    {{/if}}
    Number of 2-Mark Questions: {{{num2MarkQuestions}}}
    Number of 5-Mark Questions: {{{num5MarkQuestions}}}
    Number of 12-Mark Questions: {{{num12MarkQuestions}}}

    Instructions:
    1.  The title of the paper should be "Question Paper".
    2.  Calculate the total marks: ({{{num2MarkQuestions}}} * 2) + ({{{num5MarkQuestions}}} * 5) + ({{{num12MarkQuestions}}} * 12).
    3.  Generate a mix of theoretical and problem-solving questions. For subjects like math or physics, include numerical problems. For others, focus on theory.
    4.  Use formal, academic, exam-style phrasing (e.g., "Explain...", "Analyze...", "Compare and contrast...", "Calculate...").
    5.  For each section, generate a mix of questions across these Bloom's Taxonomy K-levels: 'K2' (Understand), 'K3' (Apply), and 'K4' (Analyze).
    6.  Ensure questions are unique, topic-relevant, and non-repetitive.
    7.  For each 12-mark question, you must provide an internal choice. Each choice (the main question and the alternative) must be split into two parts: Part A (8 marks) and Part B (4 marks).
    8.  The output must be a valid JSON object matching the defined schema.
    9.  Generate exactly the specified number of questions for each section.
    10. Include the taxonomy level tag '[K2]', '[K3]', or '[K4]' directly in the question string of the JSON output for all question parts.
    11. Do NOT generate an answer key.
    `,
});

const questionPaperGeneratorFlow = ai.defineFlow(
  {
    name: 'questionPaperGeneratorFlow',
    inputSchema: QuestionPaperFormValuesSchema,
    outputSchema: QuestionPaperOutputSchema,
  },
  async (input) => {
    const { output } = await generateQuestionPaperPrompt(input);
    if (!output) {
      throw new Error("Failed to generate question paper, output is null.");
    }
    return output;
  }
);

export async function generateQuestionPaper(input: QuestionPaperFormValues): Promise<QuestionPaper> {
  return await questionPaperGeneratorFlow(input);
}

export async function downloadQuestionPaperDocx(qp: QuestionPaper, topic: string): Promise<Blob> {
    const doc = new Document({
        sections: [{
            children: [
                new Paragraph({
                    text: qp.title,
                    heading: HeadingLevel.TITLE,
                    alignment: AlignmentType.CENTER,
                }),
                new Paragraph({
                    text: `Subject: ${topic}`,
                    heading: HeadingLevel.HEADING_2,
                    alignment: AlignmentType.CENTER,
                }),
                new Paragraph({
                    text: `Total Marks: ${qp.totalMarks}`,
                    heading: HeadingLevel.HEADING_2,
                    alignment: AlignmentType.CENTER,
                }),
                new Paragraph({
                    text: "Instructions: Answer all questions. Use neat and legible handwriting.",
                    style: 'Normal',
                    alignment: AlignmentType.LEFT,
                    spacing: { after: 200 },
                }),
                new Paragraph({
                    text: "Section A – 2-Mark Questions",
                    heading: HeadingLevel.HEADING_1,
                }),
                ...qp.sectionA.map((q, index) => new Paragraph({
                    text: `${index + 1}. ${q}`,
                    style: 'ListParagraph',
                })),
                new Paragraph({
                    text: "Section B – 5-Mark Questions",
                    heading: HeadingLevel.HEADING_1,
                }),
                ...qp.sectionB.map((q, index) => new Paragraph({
                    text: `${index + 1}. ${q}`,
                     style: 'ListParagraph',
                })),
                new Paragraph({
                    text: "Section C – 12-Mark Questions",
                    heading: HeadingLevel.HEADING_1,
                }),
                ...qp.sectionC.flatMap((q, index) => [
                    new Paragraph({
                        children: [
                            new TextRun({ text: `${index + 1}. `, bold: true }),
                        ],
                    }),
                    new Paragraph({ text: `   a) ${q.question.partA} (8 marks)` }),
                    new Paragraph({ text: `   b) ${q.question.partB} (4 marks)` }),
                    new Paragraph({
                        text: "OR",
                        alignment: AlignmentType.CENTER,
                        spacing: { before: 100, after: 100 },
                    }),
                    new Paragraph({ text: `   a) ${q.choice.partA} (8 marks)` }),
                    new Paragraph({ text: `   b) ${q.choice.partB} (4 marks)`, spacing: { after: 200 } }),
                ]),
            ],
        }],
    });

    const blob = await Packer.toBlob(doc);
    return blob;
}
