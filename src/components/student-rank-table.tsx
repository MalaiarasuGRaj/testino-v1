
'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface RankData {
    rank: number;
    studentName: string;
    totalMarks: number;
    status: 'Pass' | 'Fail';
}

export function StudentRankTable({ data }: { data: RankData[] }) {
    return (
         <Card>
            <CardHeader>
                <CardTitle>Overall Class Ranking</CardTitle>
                <CardDescription>Students ranked by their total marks across all subjects.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="overflow-auto h-80">
                    <Table>
                        <TableHeader className="sticky top-0 bg-background">
                            <TableRow>
                                <TableHead className="w-[80px]">Rank</TableHead>
                                <TableHead>Student Name</TableHead>
                                <TableHead className="text-right">Total Marks</TableHead>
                                <TableHead className="text-right">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {data.map((student) => (
                                <TableRow key={student.studentName}>
                                    <TableCell className="font-medium">{student.rank}</TableCell>
                                    <TableCell>{student.studentName}</TableCell>
                                    <TableCell className="text-right">{student.totalMarks}</TableCell>
                                    <TableCell className="text-right">
                                        <Badge variant={student.status === 'Pass' ? 'default' : 'destructive'}>
                                            {student.status}
                                        </Badge>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
}
