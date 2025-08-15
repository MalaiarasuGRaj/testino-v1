
'use server';
/**
 * @fileOverview A question bank generation AI agent.
 *
 * - generateQuestionBank - A function that handles the question bank generation process.
 * - downloadQuestionBankDocx - A function that converts question bank data to a DOCX file.
 * - QuestionBankFormValues - The input type for the generateQuestionBank function.
 * - QuestionBank - The return type for the generateQuestionBank function.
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
const QuestionBankFormValuesSchema = z.object({
  topics: z.string().min(1, { message: 'Please enter at least one topic.' }),
  description: z.string().max(100, { message: 'Description must not exceed 100 words.' }).optional(),
  num2MarkQuestions: z.coerce.number().int().min(1, { message: 'Must be at least 1.' }),
  num5MarkQuestions: z.coerce.number().int().min(1, { message: 'Must be at least 1.' }),
  num12MarkQuestions: z.coerce.number().int().min(1, { message: 'Must be at least 1.' }),
});
export type QuestionBankFormValues = z.infer<typeof QuestionBankFormValuesSchema>;

const QuestionSchema = z.object({
    question: z.string().describe("The question text, including the K-level tag (e.g., '[K2]')."),
    taxonomyLevel: z.enum(['K2', 'K3', 'K4']).describe("The question's K-level based on Bloom's Taxonomy (K2: Understand, K3: Apply, K4: Analyze)."),
});

// Zod schema for the structured question bank output
const QuestionBankOutputSchema = z.object({
  title: z.string().describe('A relevant title for the question bank.'),
  sectionA: z.array(QuestionSchema).describe('An array of 2-mark questions.'),
  sectionB: z.array(QuestionSchema).describe('An array of 5-mark questions.'),
  sectionC: z.array(QuestionSchema).describe('An array of 12-mark questions.'),
});
export type QuestionBank = z.infer<typeof QuestionBankOutputSchema>;

const generateQuestionBankPrompt = ai.definePrompt({
  name: 'generateQuestionBankPrompt',
  input: { schema: QuestionBankFormValuesSchema },
  output: { schema: QuestionBankOutputSchema },
  prompt: `
    You are an expert in creating academic materials based on Bloom's Taxonomy. Generate a question bank based on the following specifications.

    Topics: {{{topics}}}
    {{#if description}}
    Description: {{{description}}}
    {{/if}}
    Number of 2-Mark Questions: {{{num2MarkQuestions}}}
    Number of 5-Mark Questions: {{{num5MarkQuestions}}}
    Number of 12-Mark Questions: {{{num12MarkQuestions}}}

    Instructions:
    1. Generate a mix of theoretical and problem-solving questions. For subjects like math or physics, include numerical problems. For others, focus on theory.
    2. Use formal, academic, exam-style phrasing (e.g., "Explain...", "Analyze...", "Calculate...", "Apply the concept of...").
    3. For each section, generate a mix of questions across these Bloom's Taxonomy K-levels: 'K2' (Understand), 'K3' (Apply), and 'K4' (Analyze).
    4. Ensure questions are unique, topic-relevant, and non-repetitive.
    5. 12-mark questions can have a multi-part structure, but do not include internal choices.
    6. The output must be a valid JSON object matching the defined schema.
    7. Generate exactly the specified number of questions for each section.
    8. Include the taxonomy level tag '[K2]', '[K3]', or '[K4]' directly in the 'question' string field of the JSON output.
    9. Do NOT generate an answer key.
    `,
});

const questionBankGeneratorFlow = ai.defineFlow(
  {
    name: 'questionBankGeneratorFlow',
    inputSchema: QuestionBankFormValuesSchema,
    outputSchema: QuestionBankOutputSchema,
  },
  async (input) => {
    const { output } = await generateQuestionBankPrompt(input);
    if (!output) {
      throw new Error("Failed to generate question bank, output is null.");
    }
    return output;
  }
);

export async function generateQuestionBank(input: QuestionBankFormValues): Promise<QuestionBank> {
  return await questionBankGeneratorFlow(input);
}

export async function downloadQuestionBankDocx(qb: QuestionBank, topic: string): Promise<Blob> {
    const doc = new Document({
        sections: [{
            children: [
                new Paragraph({
                    text: qb.title,
                    heading: HeadingLevel.TITLE,
                    alignment: AlignmentType.CENTER,
                }),
                new Paragraph({
                    text: "Section A – 2-Mark Questions",
                    heading: HeadingLevel.HEADING_1,
                }),
                ...qb.sectionA.map((q, index) => new Paragraph({
                    text: `${index + 1}. ${q.question}`,
                    style: 'ListParagraph',
                })),
                new Paragraph({
                    text: "Section B – 5-Mark Questions",
                    heading: HeadingLevel.HEADING_1,
                }),
                ...qb.sectionB.map((q, index) => new Paragraph({
                    text: `${index + 1}. ${q.question}`,
                     style: 'ListParagraph',
                })),
                new Paragraph({
                    text: "Section C – 12-Mark Questions",
                    heading: HeadingLevel.HEADING_1,
                }),
                ...qb.sectionC.map((q, index) => new Paragraph({
                    text: `${index + 1}. ${q.question}`,
                     style: 'ListParagraph',
                })),
            ],
        }],
    });

    const blob = await Packer.toBlob(doc);
    return blob;
}
