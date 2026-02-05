"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

type PushupEntry = {
  id: string;
  date: string;
  count: number;
  note: string;
  createdAt: string;
};

type TrackerSettings = {
  dailyGoal: number;
};

const STORAGE_KEY = "pushup-tracker:entries";
const SETTINGS_KEY = "pushup-tracker:settings";

const formatDate = (value: Date) => value.toLocaleDateString("en-CA");
const getToday = () => formatDate(new Date());
const toMidnight = (value: string) => new Date(`${value}T00:00:00`);
const formatNumber = (value: number) =>
  new Intl.NumberFormat("en-US").format(value);

const createId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

export default function Home() {
  const [entries, setEntries] = useState<PushupEntry[]>([]);
  const [date, setDate] = useState(() => getToday());
  const [count, setCount] = useState("");
  const [note, setNote] = useState("");
  const [dailyGoal, setDailyGoal] = useState(50);
  const [error, setError] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as PushupEntry[];
        setEntries(parsed);
      } catch {
        setEntries([]);
      }
    }

    const savedSettings = localStorage.getItem(SETTINGS_KEY);
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings) as TrackerSettings;
        if (Number.isFinite(parsed.dailyGoal)) {
          setDailyGoal(Math.max(0, parsed.dailyGoal));
        }
      } catch {
        setDailyGoal(50);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }, [entries]);

  useEffect(() => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ dailyGoal: Math.max(0, dailyGoal) })
    );
  }, [dailyGoal]);

  const stats = useMemo(() => {
    const today = getToday();
    const todayTotal = entries
      .filter((entry) => entry.date === today)
      .reduce((sum, entry) => sum + entry.count, 0);
    const overallTotal = entries.reduce((sum, entry) => sum + entry.count, 0);

    const todayMidnight = toMidnight(today).getTime();
    const last7DaysTotal = entries.reduce((sum, entry) => {
      const entryMidnight = toMidnight(entry.date).getTime();
      const daysDiff = Math.floor(
        (todayMidnight - entryMidnight) / 86_400_000
      );
      if (daysDiff >= 0 && daysDiff <= 6) {
        return sum + entry.count;
      }
      return sum;
    }, 0);

    const totalsByDay = new Map<string, number>();
    entries.forEach((entry) => {
      totalsByDay.set(entry.date, (totalsByDay.get(entry.date) ?? 0) + entry.count);
    });

    const bestDay = Array.from(totalsByDay.entries()).sort((a, b) => b[1] - a[1])[0];

    const activeDays = totalsByDay.size;
    const uniqueDates = new Set(totalsByDay.keys());
    let streak = 0;
    let cursor = toMidnight(today);
    while (uniqueDates.has(formatDate(cursor))) {
      streak += 1;
      cursor = new Date(cursor.getTime() - 86_400_000);
    }

    return {
      today,
      todayTotal,
      overallTotal,
      last7DaysTotal,
      bestDay,
      activeDays,
      streak,
    };
  }, [entries]);

  const sortedEntries = useMemo(() => {
    return [...entries].sort((a, b) => {
      const dateCompare = b.date.localeCompare(a.date);
      if (dateCompare !== 0) return dateCompare;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [entries]);

  const goalProgress =
    dailyGoal > 0 ? Math.min(100, Math.round((stats.todayTotal / dailyGoal) * 100)) : 0;

  const handleAdd = () => {
    if (!date) {
      setError("Pick a date for this set.");
      return;
    }
    const parsed = Number(count);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError("Enter a positive number of pushups.");
      return;
    }

    const entry: PushupEntry = {
      id: createId(),
      date,
      count: Math.floor(parsed),
      note: note.trim(),
      createdAt: new Date().toISOString(),
    };

    setEntries((prev) => [entry, ...prev]);
    setCount("");
    setNote("");
    setError("");
  };

  const handleQuickAdd = (value: number) => {
    const entryDate = date || getToday();
    if (!date) {
      setDate(entryDate);
    }
    const entry: PushupEntry = {
      id: createId(),
      date: entryDate,
      count: value,
      note: "Quick add",
      createdAt: new Date().toISOString(),
    };

    setEntries((prev) => [entry, ...prev]);
    setError("");
  };

  const handleDelete = (id: string) => {
    setEntries((prev) => prev.filter((entry) => entry.id !== id));
  };

  const handleClear = () => {
    if (!entries.length) return;
    if (window.confirm("Clear all pushup entries? This cannot be undone.")) {
      setEntries([]);
    }
  };

  return (
    <div className="min-h-screen bg-muted/40">
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-10">
        <header className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">Pushup Tracker</Badge>
            <Badge variant="outline">{stats.activeDays} active days</Badge>
            <Badge variant="outline">{stats.streak} day streak</Badge>
          </div>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Log every set and build momentum.
            </h1>
            <p className="mt-2 max-w-2xl text-base text-muted-foreground">
              Track daily pushups, spot trends, and celebrate progress. All data stays in
              your browser.
            </p>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <Card>
            <CardHeader>
              <CardTitle>Log a set</CardTitle>
              <CardDescription>Capture each set to keep totals accurate.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="count">Pushups</Label>
                  <Input
                    id="count"
                    inputMode="numeric"
                    placeholder="e.g. 25"
                    value={count}
                    onChange={(event) => setCount(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="goal">Daily goal</Label>
                  <Input
                    id="goal"
                    inputMode="numeric"
                    value={dailyGoal}
                    onChange={(event) =>
                      setDailyGoal(Math.max(0, Number(event.target.value) || 0))
                    }
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="note">Notes</Label>
                <Textarea
                  id="note"
                  placeholder="Optional: how did it feel?"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              </div>
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
              <div className="flex flex-wrap gap-3">
                <Button onClick={handleAdd}>Add set</Button>
                <Button variant="outline" onClick={() => handleQuickAdd(10)}>
                  Quick +10
                </Button>
                <Button variant="outline" onClick={() => handleQuickAdd(20)}>
                  Quick +20
                </Button>
                <Button variant="ghost" onClick={handleClear}>
                  Clear all
                </Button>
              </div>
              <Separator />
              <div className="flex flex-col gap-3">
                <p className="text-sm font-medium text-foreground">Today&apos;s progress</p>
                <div className="flex flex-wrap items-center gap-3">
                  <Badge variant="secondary">
                    {formatNumber(stats.todayTotal)} reps logged today
                  </Badge>
                  <Badge variant={goalProgress >= 100 ? "default" : "outline"}>
                    {goalProgress}% of goal
                  </Badge>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${goalProgress}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Summary</CardTitle>
              <CardDescription>Highlights across your tracking history.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="rounded-lg border bg-background p-4">
                <p className="text-sm text-muted-foreground">Total pushups</p>
                <p className="mt-2 text-2xl font-semibold text-foreground">
                  {formatNumber(stats.overallTotal)}
                </p>
              </div>
              <div className="rounded-lg border bg-background p-4">
                <p className="text-sm text-muted-foreground">Last 7 days</p>
                <p className="mt-2 text-2xl font-semibold text-foreground">
                  {formatNumber(stats.last7DaysTotal)}
                </p>
              </div>
              <div className="rounded-lg border bg-background p-4">
                <p className="text-sm text-muted-foreground">Best day</p>
                <p className="mt-2 text-2xl font-semibold text-foreground">
                  {stats.bestDay
                    ? `${stats.bestDay[0]} · ${formatNumber(stats.bestDay[1])}`
                    : "No data yet"}
                </p>
              </div>
              <div className="rounded-lg border bg-background p-4">
                <p className="text-sm text-muted-foreground">Active days</p>
                <p className="mt-2 text-2xl font-semibold text-foreground">
                  {stats.activeDays}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>History</CardTitle>
              <CardDescription>Most recent sets first.</CardDescription>
            </div>
            <Badge variant="outline">{sortedEntries.length} entries</Badge>
          </CardHeader>
          <CardContent>
            {sortedEntries.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                Start logging your pushups to see your history here.
              </div>
            ) : (
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Reps</TableHead>
                      <TableHead>Notes</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedEntries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="font-medium">{entry.date}</TableCell>
                        <TableCell>{entry.count}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {entry.note || "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(entry.id)}
                          >
                            Remove
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
