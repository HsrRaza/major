'use client';

import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Cpu,
  ShieldCheck,
  RotateCcw,
  CheckCircle2,
  RefreshCw,
  Save,
  Info,
} from 'lucide-react';
import { useRepoStore } from '@/stores/repoStore';
import { Button } from '@/components/ui/Button';
import { checkBackendHealth, HealthResponse } from '@/lib/api';
import { PageHeader, SectionCard } from '@/components/ui/Primitives';

export default function SettingsPage() {
  const { scoringWeights, setScoringWeights, resetDefaultWeights } = useRepoStore();
  const [weights, setWeights] = useState(scoringWeights);
  const [backendHealth, setBackendHealth] = useState<HealthResponse | null>(null);
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    checkHealth();
  }, []);

  const checkHealth = async () => {
    setIsCheckingHealth(true);
    try {
      const data = await checkBackendHealth();
      setBackendHealth(data);
    } catch {
      setBackendHealth(null);
    } finally {
      setIsCheckingHealth(false);
    }
  };

  const handleSaveWeights = (e: React.FormEvent) => {
    e.preventDefault();
    setScoringWeights(weights);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleReset = () => {
    resetDefaultWeights();
    setWeights({
      critical: 15,
      high: 7,
      medium: 3,
      low: 1,
      circularDep: 8,
    });
  };

  const weightFields: Array<{
    key: keyof typeof weights;
    label: string;
    description: string;
    max: number;
  }> = [
    { key: 'critical', label: 'Critical Issue Penalty', description: 'Points deducted per critical vulnerability or blocker', max: 30 },
    { key: 'high', label: 'High Severity Penalty', description: 'Points deducted per high-severity complexity or performance issue', max: 20 },
    { key: 'medium', label: 'Medium Severity Penalty', description: 'Points deducted per moderate code smell', max: 15 },
    { key: 'low', label: 'Low Severity Penalty', description: 'Points deducted per minor style or maintainability note', max: 10 },
    { key: 'circularDep', label: 'Circular Dependency Penalty', description: 'Points deducted per detected module import cycle', max: 25 },
  ];

  return (
    <div className="max-w-4xl space-y-6 animate-fadeIn">
      <PageHeader
        title="Settings"
        description="Configure static analysis scoring weights, engine diagnostics, and workspace preferences."
      />

      {/* Scoring Weights */}
      <SectionCard
        title={
          <span className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#4F46E5]" />
            <span>Scoring Weights & Analysis Preferences</span>
          </span>
        }
        subtitle="Adjust how severely different static findings impact the 0–100 Code Health Score"
      >
        <form onSubmit={handleSaveWeights} className="space-y-5">
          <div className="space-y-4">
            {weightFields.map((field) => (
              <div
                key={field.key}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]"
              >
                <div className="space-y-0.5">
                  <label className="text-[13px] font-semibold text-[#0F172A] block">
                    {field.label}
                  </label>
                  <p className="text-xs text-[#475569]">{field.description}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <input
                    type="range"
                    min={0}
                    max={field.max}
                    value={weights[field.key]}
                    onChange={(e) =>
                      setWeights({ ...weights, [field.key]: Number(e.target.value) })
                    }
                    className="w-28 accent-[#4F46E5] cursor-pointer"
                  />
                  <span className="w-10 text-center py-1 rounded-md bg-white border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] tabular-nums">
                    {weights[field.key]}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0]">
            <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </Button>

            <div className="flex items-center gap-3">
              {saveSuccess && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16A34A]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Weights saved & re-scored</span>
                </span>
              )}
              <Button type="submit" variant="primary" size="sm">
                <Save className="w-3.5 h-3.5" />
                <span>Save & Recalculate</span>
              </Button>
            </div>
          </div>
        </form>
      </SectionCard>

      {/* Engine & LLM Status */}
      <SectionCard
        title={
          <span className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[#4F46E5]" />
            <span>AI & Runtime Diagnostics</span>
          </span>
        }
        subtitle="Live health status of the Groq LLM inference engine and Node VM runtime"
        action={
          <Button variant="secondary" size="xs" onClick={checkHealth} isLoading={isCheckingHealth}>
            <RefreshCw className={`w-3.5 h-3.5 ${isCheckingHealth ? 'animate-spin' : ''}`} />
            <span>Check Status</span>
          </Button>
        }
      >
        {backendHealth ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between">
              <span className="text-[#475569]">Service Status</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#16A34A]">
                <ShieldCheck className="w-4 h-4" />
                <span>{backendHealth.status}</span>
              </span>
            </div>
            <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between">
              <span className="text-[#475569]">LLM Model</span>
              <span className="font-mono font-semibold text-[#0F172A]">
                {backendHealth.model}
              </span>
            </div>
            <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between">
              <span className="text-[#475569]">Node Runtime</span>
              <span className="font-mono font-semibold text-[#0F172A]">
                {backendHealth.nodeVersion}
              </span>
            </div>
            <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between">
              <span className="text-[#475569]">Platform</span>
              <span className="font-medium text-[#0F172A] truncate max-w-[180px]">
                {backendHealth.platform}
              </span>
            </div>
          </div>
        ) : (
          <p className="text-[13px] text-[#475569]">
            Checking backend health or running in offline client mode.
          </p>
        )}
      </SectionCard>

      {/* About PatchPilot */}
      <SectionCard
        title={
          <span className="flex items-center gap-2">
            <Info className="w-4 h-4 text-[#4F46E5]" />
            <span>About PatchPilot</span>
          </span>
        }
      >
        <div className="text-[13px] text-[#475569] space-y-1.5">
          <p>
            <strong className="text-[#0F172A]">PatchPilot</strong> — AI Code Intelligence, AST Static Analysis, Architecture Visualization, and Automated Refactoring Platform.
          </p>
          <p className="text-xs text-[#94A3B8]">
            Light Mode SaaS Edition • Next.js App Router + @babel/parser + React Flow + Monaco DiffEditor + Node VM Test Runner.
          </p>
        </div>
      </SectionCard>
    </div>
  );
}
