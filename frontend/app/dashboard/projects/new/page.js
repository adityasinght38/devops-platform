'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { projects as projApi } from '../../../../lib/api';
import { ArrowLeft, Rocket } from 'lucide-react';

const FRAMEWORKS = [
  { id: 'nextjs', label: 'Next.js', emoji: '▲' },
  { id: 'react', label: 'React', emoji: '⚛️' },
  { id: 'node', label: 'Node.js', emoji: '🟢' },
  { id: 'docker', label: 'Docker', emoji: '🐳' },
  { id: 'python', label: 'Python', emoji: '🐍' },
  { id: 'static', label: 'Static', emoji: '🌐' },
];

const DEFAULTS = {
  nextjs: { buildCommand: 'npm run build', outputDir: '.next' },
  react: { buildCommand: 'npm run build', outputDir: 'build' },
  node: { buildCommand: 'npm install', outputDir: '.' },
  docker: { buildCommand: 'docker build -t app .', outputDir: '.' },
  python: { buildCommand: 'pip install -r requirements.txt', outputDir: '.' },
  static: { buildCommand: 'echo Static site', outputDir: '.' },
};

export default function NewProjectPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '', description: '', repoUrl: '', branch: 'main',
    framework: 'nextjs', buildCommand: 'npm run build', outputDir: '.next',
  });

  const selectFramework = (id) => {
    const d = DEFAULTS[id] || {};
    setForm(f => ({ ...f, framework: id, ...d }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setSaving(true); setError('');
    try {
      const data = await projApi.create(form);
      router.push(`/dashboard/projects`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <Link href="/dashboard/projects" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-300">
        <ArrowLeft size={15} /> Back to projects
      </Link>
      <h2 className="text-lg font-semibold text-white">Create New Project</h2>
      {error && <div className="bg-red-900/40 border border-red-700 text-red-400 text-sm rounded-lg px-4 py-3">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="card space-y-4">
          <h3 className="text-sm font-medium text-gray-300">Project Details</h3>
          <div><label className="label">Project name *</label><input className="input" placeholder="my-awesome-app" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></div>
          <div><label className="label">Description</label><input className="input" placeholder="What does this project do?" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
          <div><label className="label">GitHub repo URL</label><input className="input" placeholder="https://github.com/username/repo" value={form.repoUrl} onChange={e => setForm({ ...form, repoUrl: e.target.value })} /></div>
          <div><label className="label">Branch</label><input className="input" placeholder="main" value={form.branch} onChange={e => setForm({ ...form, branch: e.target.value })} /></div>
        </div>

        <div className="card space-y-4">
          <h3 className="text-sm font-medium text-gray-300">Framework</h3>
          <div className="grid grid-cols-3 gap-2">
            {FRAMEWORKS.map(f => (
              <button key={f.id} type="button" onClick={() => selectFramework(f.id)}
                className={`p-3 rounded-lg border text-center transition-all ${
                  form.framework === f.id
                    ? 'border-primary-500 bg-primary-500/10 text-primary-400'
                    : 'border-gray-700 bg-gray-800 text-gray-400 hover:border-gray-600'
                }`}>
                <span className="text-2xl block mb-1">{f.emoji}</span>
                <span className="text-xs font-medium">{f.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="card space-y-4">
          <h3 className="text-sm font-medium text-gray-300">Build Settings</h3>
          <div><label className="label">Build command</label><input className="input font-mono text-xs" value={form.buildCommand} onChange={e => setForm({ ...form, buildCommand: e.target.value })} /></div>
          <div><label className="label">Output directory</label><input className="input font-mono text-xs" value={form.outputDir} onChange={e => setForm({ ...form, outputDir: e.target.value })} /></div>
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={saving} className="btn btn-primary px-6">
            <Rocket size={15} /> {saving ? 'Creating...' : 'Create Project'}
          </button>
          <Link href="/dashboard/projects" className="btn">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
