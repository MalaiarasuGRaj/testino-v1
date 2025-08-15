
import { ToolCard } from '@/components/tool-card';
import { ClipboardEdit, Library, Newspaper, BarChart3 } from 'lucide-react';
import Link from 'next/link';

export default function Home() {
  const tools = [
    {
      title: 'Quiz Generator',
      description: 'Quickly create quizzes from your topics and descriptions. Supports MCQ, True/False, fill-in-the-blanks, and short answer questions with customizable difficulty.',
      icon: <ClipboardEdit className="h-10 w-10 text-primary" />,
      buttonLabel: 'Launch Now',
      href: '/quiz-generator',
    },
    {
      title: 'Question Bank Generator',
      description: 'Build a large repository of theory-based questions in 2, 5, and 12-mark formats. Perfect for long-term academic use.',
      icon: <Library className="h-10 w-10 text-primary" />,
      buttonLabel: 'Launch Now',
      href: '/question-bank-generator',
    },
    {
      title: 'Question Paper Generator',
      description: 'Generate fully formatted exam papers with sections for 2-mark, 5-mark, and 12-mark questions, including sub-parts and internal choices.',
      icon: <Newspaper className="h-10 w-10 text-primary" />,
      buttonLabel: 'Launch Now',
      href: '/question-paper-generator',
    },
    {
      title: 'Student Score Analyzer',
      description: 'Analyze student performance with visual reports, identify weak areas, and improve learning outcomes.',
      icon: <BarChart3 className="h-10 w-10 text-primary" />,
      buttonLabel: 'Analyze Now',
      href: '/student-score-analyzer',
    },
  ];

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 py-12 sm:p-8 md:p-12">
      <div className="w-full max-w-6xl">
        <header className="mb-12 text-center">
          <h1 className="font-headline text-4xl font-extrabold tracking-tight text-foreground lg:text-5xl">
            Testino: Intelligent Exam Management
          </h1>
          <p className="mt-4 max-w-3xl mx-auto text-lg text-muted-foreground">
            Your complete suite for quiz creation, question banking, paper generation, and student score analysis.
          </p>
        </header>
        <main>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {tools.map((tool) => (
              <Link href={tool.href} key={tool.title} className="no-underline">
                <ToolCard
                  title={tool.title}
                  description={tool.description}
                  icon={tool.icon}
                  buttonLabel={tool.buttonLabel}
                />
              </Link>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
