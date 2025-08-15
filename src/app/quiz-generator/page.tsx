
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { useState } from 'react';
import { generateQuiz, Quiz, downloadDocx } from '@/ai/flows/quiz-generator-flow';
import { ArrowLeft, Download, Loader2 } from 'lucide-react';
import { QuizPreview } from '@/components/quiz-preview';
import Link from 'next/link';

const questionTypes = [
  { id: 'mcq', label: 'MCQ' },
  { id: 'true-false', label: 'True/False' },
  { id: 'fill-in-the-blanks', label: 'Fill in the Blanks' },
  { id: 'short-answer', label: 'Short Answer' },
] as const;

const formSchema = z.object({
  topics: z.string().min(1, { message: 'Please enter at least one topic.' }),
  description: z
    .string()
    .max(500, { message: 'Description must be at most 500 characters.' })
    .optional(),
  questionTypes: z.array(z.string()).refine((value) => value.some((item) => item), {
    message: 'You have to select at least one question type.',
  }),
  difficulty: z.enum(['Easy', 'Medium', 'Hard', 'Mixed']),
  numQuestions: z.coerce.number().int().min(10).max(100),
});

export type QuizFormValues = z.infer<typeof formSchema>;

export default function QuizGeneratorPage() {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<QuizFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      topics: '',
      description: '',
      questionTypes: [],
      difficulty: 'Medium',
      numQuestions: 10,
    },
  });

  async function onSubmit(values: QuizFormValues) {
    setIsLoading(true);
    setQuiz(null);
    try {
      const result = await generateQuiz(values);
      setQuiz(result);
    } catch (error) {
      console.error('Error generating quiz:', error);
      // You should show a toast notification here
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDownload() {
    if (!quiz) return;
    try {
        const docxBlob = await downloadDocx(quiz, form.getValues().topics.split(',')[0]);
        const url = URL.createObjectURL(docxBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `testino_${form.getValues().topics.split(',')[0].trim()}_${new Date().toISOString().split('T')[0]}.docx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } catch(e) {
        console.error("failed to download docx", e);
    }
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b bg-background px-4 md:px-6">
        <Link href="/" passHref>
          <Button variant="outline" size="icon" className="h-8 w-8">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back</span>
          </Button>
        </Link>
        <h1 className="text-xl font-semibold">Quiz Generator</h1>
      </header>
      <main className="flex-1 p-4 md:p-6 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="topics"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Topics</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Photosynthesis, Cellular Respiration" {...field} />
                    </FormControl>
                    <FormDescription>
                      Comma-separated list of topics.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quiz Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Provide context for the AI to generate relevant questions (max 500 characters)."
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                     <FormDescription>
                      A short description to give the AI context.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="questionTypes"
                render={() => (
                  <FormItem>
                    <div className="mb-4">
                      <FormLabel className="text-base">Question Types</FormLabel>
                      <FormDescription>
                        Select the types of questions to include.
                      </FormDescription>
                    </div>
                    {questionTypes.map((item) => (
                      <FormField
                        key={item.id}
                        control={form.control}
                        name="questionTypes"
                        render={({ field }) => {
                          return (
                            <FormItem
                              key={item.id}
                              className="flex flex-row items-start space-x-3 space-y-0"
                            >
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(item.id)}
                                  onCheckedChange={(checked) => {
                                    return checked
                                      ? field.onChange([...(field.value || []), item.id])
                                      : field.onChange(
                                          field.value?.filter(
                                            (value) => value !== item.id
                                          )
                                        )
                                  }}
                                />
                              </FormControl>
                              <FormLabel className="font-normal">
                                {item.label}
                              </FormLabel>
                            </FormItem>
                          )
                        }}
                      />
                    ))}
                    <FormMessage />
                  </FormItem>
                )}
              />


              <FormField
                control={form.control}
                name="difficulty"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Difficulty Level</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a difficulty" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Easy">Easy</SelectItem>
                        <SelectItem value="Medium">Medium</SelectItem>
                        <SelectItem value="Hard">Hard</SelectItem>
                        <SelectItem value="Mixed">Mixed</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="numQuestions"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Number of Questions</FormLabel>
                    <FormControl>
                      <Input type="number" min="10" max="100" {...field} />
                    </FormControl>
                     <FormDescription>
                      Enter a number between 10 and 100.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  'Generate Quiz'
                )}
              </Button>
            </form>
          </Form>
        </div>
        <div className="lg:col-span-2">
            <div className="h-full rounded-lg border border-dashed border-border p-4 flex flex-col">
                 {isLoading && (
                    <div className="flex flex-col items-center justify-center h-full flex-grow">
                        <Loader2 className="h-16 w-16 animate-spin text-primary mb-4" />
                        <p className="text-muted-foreground">Generating your quiz, please wait...</p>
                    </div>
                )}
                {!isLoading && !quiz && (
                    <div className="flex flex-col items-center justify-center h-full flex-grow">
                        <p className="text-muted-foreground">Your generated quiz will appear here.</p>
                    </div>
                )}
                {quiz && (
                  <div className="flex flex-col h-full">
                    <div className="flex justify-end mb-4">
                      <Button onClick={handleDownload}>
                        <Download className="mr-2 h-4 w-4" />
                        Download DOCX
                      </Button>
                    </div>
                    <div className="flex-grow overflow-y-auto">
                      <QuizPreview quiz={quiz} />
                    </div>
                  </div>
                )}
            </div>
        </div>
      </main>
    </div>
  );
}
