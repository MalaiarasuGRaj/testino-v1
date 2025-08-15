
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
import { Textarea } from '@/components/ui/textarea';
import { useState } from 'react';
import { generateQuestionPaper, QuestionPaper, downloadQuestionPaperDocx } from '@/ai/flows/question-paper-generator-flow';
import { ArrowLeft, Download, Loader2 } from 'lucide-react';
import { QuestionPaperPreview } from '@/components/question-paper-preview';
import Link from 'next/link';

const formSchema = z.object({
  topics: z.string().min(1, { message: 'Please enter at least one topic.' }),
  description: z.string().min(50, {message: 'Description must be at least 50 words.'}).max(100, { message: 'Description must not exceed 100 words.' }),
  num2MarkQuestions: z.coerce.number().int().min(1, { message: 'Please enter a number greater than or equal to 1.' }),
  num5MarkQuestions: z.coerce.number().int().min(1, { message: 'Please enter a number greater than or equal to 1.' }),
  num12MarkQuestions: z.coerce.number().int().min(1, { message: 'Please enter a number greater than or equal to 1.' }),
});


export type QuestionPaperFormValues = z.infer<typeof formSchema>;

export default function QuestionPaperGeneratorPage() {
  const [questionPaper, setQuestionPaper] = useState<QuestionPaper | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<QuestionPaperFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      topics: '',
      description: '',
      num2MarkQuestions: 5,
      num5MarkQuestions: 5,
      num12MarkQuestions: 2,
    },
  });

  async function onSubmit(values: QuestionPaperFormValues) {
    setIsLoading(true);
    setQuestionPaper(null);
    try {
      const result = await generateQuestionPaper(values);
      setQuestionPaper(result);
    } catch (error) {
      console.error('Error generating question paper:', error);
      // You should show a toast notification here
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDownload() {
    if (!questionPaper) return;
    try {
        const docxBlob = await downloadQuestionPaperDocx(questionPaper, form.getValues().topics.split(',')[0]);
        const url = URL.createObjectURL(docxBlob);
        const a = document.createElement('a');
        a.href = url;
        const date = new Date().toISOString().split('T')[0];
        a.download = `QuestionPaper_${form.getValues().topics.split(',')[0].trim()}_${date}.docx`;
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
        <h1 className="text-xl font-semibold">Question Paper Generator</h1>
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
                      <Input placeholder="e.g., Artificial Intelligence, Machine Learning" {...field} />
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
                    <FormLabel>Paper Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Provide context for the AI (50-100 words)."
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-4 rounded-md border p-4">
                 <h3 className="text-lg font-medium">Number of Questions</h3>
                 <FormField
                    control={form.control}
                    name="num2MarkQuestions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>2-Mark Questions</FormLabel>
                        <FormControl>
                          <Input type="number" min="1" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="num5MarkQuestions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>5-Mark Questions</FormLabel>
                        <FormControl>
                          <Input type="number" min="1" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="num12MarkQuestions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>12-Mark Questions</FormLabel>
                        <FormControl>
                          <Input type="number" min="1" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
              </div>

              <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  'Generate Question Paper'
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
                        <p className="text-muted-foreground">Generating your question paper, please wait...</p>
                    </div>
                )}
                {!isLoading && !questionPaper && (
                    <div className="flex flex-col items-center justify-center h-full flex-grow">
                        <p className="text-muted-foreground">Your generated question paper will appear here.</p>
                    </div>
                )}
                {questionPaper && (
                  <div className="flex flex-col h-full">
                    <div className="flex justify-end mb-4">
                      <Button onClick={handleDownload}>
                        <Download className="mr-2 h-4 w-4" />
                        Download DOCX
                      </Button>
                    </div>
                    <div className="flex-grow overflow-y-auto">
                      <QuestionPaperPreview questionPaper={questionPaper} />
                    </div>
                  </div>
                )}
            </div>
        </div>
      </main>
    </div>
  );
}
