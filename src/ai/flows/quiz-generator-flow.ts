
'use server';
/**
 * @fileOverview A quiz generation AI agent.
 *
 * - generateQuiz - A function that handles the quiz generation process.
 * - downloadDocx - A function that converts quiz data to a DOCX file.
 * - QuizFormValues - The input type for the generateQuiz function.
 * - Quiz - The return type for the generateQuiz function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Numbering,
  Indent,
} from 'docx';

// Zod schema for the form input
const QuizFormValuesSchema = z.object({
  topics: z.string().min(1),
  description: z.string().max(500).optional(),
  questionTypes: z.array(z.string()).min(1),
  difficulty: z.enum(['Easy', 'Medium', 'Hard', 'Mixed']),
  numQuestions: z.number().int().min(10).max(100),
});
export type QuizFormValues = z.infer<typeof QuizFormValuesSchema>;

// Zod schema for the structured quiz output
const QuizOutputSchema = z.object({
  title: z.string().describe('A creative and relevant title for the quiz.'),
  questions: z
    .array(
      z.object({
        question: z.string().describe('The question text.'),
        type: z
          .string()
          .describe('The type of question (e.g., MCQ, True/False).'),
        options: z
          .array(z.string())
          .optional()
          .describe('A list of 4 options for MCQ questions.'),
      })
    )
    .describe('An array of quiz questions.'),
  answerKey: z
    .array(
      z.object({
        questionNumber: z.number().describe('The number of the question.'),
        answer: z
          .string()
          .describe(
            'The correct answer. For MCQ, this should be the letter and text (e.g., A. Paris).'
          ),
      })
    )
    .describe('An array of answers corresponding to the questions.'),
});
export type Quiz = z.infer<typeof QuizOutputSchema>;


const generateQuizPrompt = ai.definePrompt({
  name: 'generateQuizPrompt',
  input: { schema: QuizFormValuesSchema },
  output: { schema: QuizOutputSchema },
  prompt: `
    You are an expert in creating educational materials. Generate a quiz based on the following specifications:

    Topics: {{{topics}}}
    {{#if description}}
    Description: {{{description}}}
    {{/if}}
    Question Types: {{{questionTypes}}}
    Difficulty: {{{difficulty}}}
    Number of Questions: {{{numQuestions}}}

    Instructions:
    1.  Create a quiz with exactly {{{numQuestions}}} questions.
    2.  Distribute the questions evenly among the selected types: {{{questionTypes}}}.
    3.  The difficulty of the questions should be '{{{difficulty}}}'.
    4.  All questions must be original and contextually relevant to the provided topics and description.
    5.  For MCQ questions, provide exactly 4 options labeled A, B, C, D.
    6.  The output must be a valid JSON object matching the defined schema.
    7.  Group all questions together in the 'questions' array.
    8.  Provide a separate 'answerKey' array with the correct answers. For MCQs, specify the correct option letter and text.
    `,
});

const quizGeneratorFlow = ai.defineFlow(
  {
    name: 'quizGeneratorFlow',
    inputSchema: QuizFormValuesSchema,
    outputSchema: QuizOutputSchema,
  },
  async (input) => {
    const { output } = await generateQuizPrompt(input);
    if (!output) {
        throw new Error("Failed to generate quiz, output is null.");
    }
    return output;
  }
);


export async function generateQuiz(input: QuizFormValues): Promise<Quiz> {
  return await quizGeneratorFlow(input);
}


export async function downloadDocx(quiz: Quiz, topic: string): Promise<Blob> {
    const doc = new Document({
        numbering: {
            config: [
                {
                    reference: "question-numbering",
                    levels: [
                        {
                            level: 0,
                            format: "decimal",
                            text: "%1.",
                            start: 1,
                            style: {
                                paragraph: {
                                    indent: { left: 720, hanging: 360 },
                                },
                            },
                        },
                         {
                            level: 1,
                            format: "lowerLetter",
                            text: "%2)",
                            style: {
                                paragraph: {
                                    indent: { left: 1440, hanging: 360 },
                                },
                            },
                        },
                    ],
                },
            ],
        },
        sections: [{
            children: [
                new Paragraph({
                    text: quiz.title,
                    heading: HeadingLevel.TITLE,
                    alignment: 'center',
                }),
                new Paragraph({
                    text: "Questions",
                    heading: HeadingLevel.HEADING_1,
                }),
                ...quiz.questions.flatMap((q, index) => {
                    const questionPara = new Paragraph({
                        text: q.question,
                        numbering: {
                            reference: "question-numbering",
                            level: 0,
                        },
                         style: 'ListParagraph',
                    });
                    if (q.options) {
                        const optionParas = q.options.map(opt => new Paragraph({
                            text: opt,
                            numbering: {
                                reference: "question-numbering",
                                level: 1,
                            },
                             style: 'ListParagraph',
                        }));
                        return [questionPara, ...optionParas];
                    }
                    return [questionPara];
                }),
                new Paragraph({
                    text: "Answer Key",
                    heading: HeadingLevel.HEADING_1,
                    pageBreakBefore: true,
                }),
                 ...quiz.answerKey.map((ans) => new Paragraph({
                     text: `${ans.questionNumber}. ${ans.answer}`,
                     style: 'ListParagraph'
                 })),
            ],
        }],
    });

    const blob = await Packer.toBlob(doc);
    return blob;
}
