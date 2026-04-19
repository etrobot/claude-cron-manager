import { useState, createContext, useContext, useMemo } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useJobs, useJobOccurrences } from '@/api';
import { JobList } from '@/components/jobs/JobList';
import { JobFormDialog } from '@/components/jobs/JobFormDialog';
import { AppLayout } from '@/components/layout/AppLayout';
import { SkillsPage } from '@/pages/SkillsPage';
import { McpPage } from '@/pages/McpPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { GanttChart } from '@/components/jobs/GanttChart';
import { DaySelection, calculateDayRange } from '@/lib/date-utils';

interface ViewContextType {
  selection: DaySelection;
  setSelection: (selection: DaySelection) => void;
}

export const ViewContext = createContext<ViewContextType | undefined>(undefined);

export function useView() {
  const context = useContext(ViewContext);
  if (!context) throw new Error('useView must be used within ViewProvider');
  return context;
}

function Dashboard() {
  const { selection } = useView();
  const { start, end } = useMemo(() => calculateDayRange(selection), [selection]);
  const { occurrences, loading, refetch } = useJobOccurrences(start, end);
  const [showJobForm, setShowJobForm] = useState(false);
  const [initialCron, setInitialCron] = useState<string | undefined>(undefined);
  const [editingJobId, setEditingJobId] = useState<number | undefined>(undefined);

  const handleTimeClick = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    const minute = date.getMinutes();
    const hour = date.getHours();

    let cron = `${minute} ${hour} * * *`;
    if (selection.type === 'weekday') {
      cron = `${minute} ${hour} * * ${selection.value}`;
    } else {
      cron = `${minute} ${hour} ${selection.value > 0 ? selection.value : '*'} * *`;
    }

    setEditingJobId(undefined);
    setInitialCron(cron);
    setShowJobForm(true);
  };

  const handleJobClick = (jobId: number) => {
    setEditingJobId(jobId);
    setInitialCron(undefined);
    setShowJobForm(true);
  };

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <div className="flex-1 overflow-hidden">
        <GanttChart
          occurrences={occurrences}
          startTime={start}
          endTime={end}
          loading={loading}
          onTimeClick={handleTimeClick}
          onJobClick={handleJobClick}
        />
      </div>
      <JobFormDialog
        open={showJobForm}
        onOpenChange={setShowJobForm}
        onSuccess={refetch}
        initialCron={initialCron}
        jobId={editingJobId}
      />
    </div>
  );
}

function JobsPage() {
  const { jobs, loading, refetch } = useJobs();

  return (
    <>
      {loading ? (
        <div className="text-center text-muted-foreground">Loading...</div>
      ) : (
        <JobList jobs={jobs} onRefresh={refetch} />
      )}
    </>
  );
}

export default function App() {
  const [selection, setSelection] = useState<DaySelection>({ type: 'weekday', value: new Date().getDay() });

  return (
    <ViewContext.Provider value={{ selection, setSelection }}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AppLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="jobs" element={<JobsPage />} />
            <Route path="skills" element={<SkillsPage />} />
            <Route path="mcp" element={<McpPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" />
    </ViewContext.Provider>
  );
}
