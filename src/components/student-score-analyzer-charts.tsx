
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Bar, BarChart, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';

const CHART_COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff8042', '#0088FE'];

const tooltipStyle = {
    backgroundColor: 'hsl(var(--card))',
    border: '1px solid hsl(var(--border))',
    borderRadius: 'var(--radius)',
};



export function SubjectAveragesChart({ data }: { data: any[] }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Subject Performance</CardTitle>
                <CardDescription>Average, highest, and lowest marks scored in each subject.</CardDescription>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="subject" />
                        <YAxis />
                        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'hsl(var(--muted))' }} />
                        <Legend />
                        <Bar dataKey="highest" fill="hsl(var(--chart-2))" name="Highest Mark" />
                        <Bar dataKey="average" fill="hsl(var(--primary))" name="Average Mark" />
                        <Bar dataKey="lowest" fill="hsl(var(--chart-5))" name="Lowest Mark" />
                    </BarChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}

export function PassPercentageChart({ data }: { data: any[] }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Pass Rate Comparison</CardTitle>
                 <CardDescription>Percentage of students who passed each subject.</CardDescription>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="subject" />
                        <YAxis />
                        <Tooltip contentStyle={tooltipStyle} cursor={{ stroke: 'hsl(var(--muted))' }} />
                        <Legend />
                        <Line type="monotone" dataKey="passPercentage" stroke="hsl(var(--primary))" name="Pass %" />
                    </LineChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}

export function FailureDistributionChart({ data }: { data: any[] }) {
    const filteredData = data.filter(entry => entry.value > 0);
    return (
        <Card>
            <CardHeader>
                <CardTitle>Failure Distribution</CardTitle>
                <CardDescription>How many students failed in 1, 2, or 3+ subjects.</CardDescription>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                        <Pie
                            data={filteredData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            outerRadius={80}
                            fill="hsl(var(--primary))"
                            dataKey="value"
                            nameKey="name"
                            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        >
                            {filteredData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                            ))}
                        </Pie>
                         <Tooltip contentStyle={tooltipStyle} />
                        <Legend />
                    </PieChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}
