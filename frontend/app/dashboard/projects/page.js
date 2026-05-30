'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { projects as projApi, deployments as deployApi } from '../../../lib/api';
import { Plus, Trash2, Rocket, ExternalLink, FolderGit2, GitBranch, RefreshCw } from 'lucide-react';

const frameworkEmoji = { nextjs: '▲', react: '⚛️', node: '🟢', docker: '🐳', python: '🐍', static: '🌐', other: '📦' };
const statusBadge = { deployed: 'badge-green', building: 'badge-yellow', failed: 'badge-red', idle: 'badge-gray' };

export default function ProjectsPage() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deploying, setDeploying] = useState(null);

  useEffect(() => {
    projApi.list().then(d => setList(d.projects || [])).finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id) => {
    if (!confirm('Delete this project and all its deployments?')) return;
    await projApi.delete(id);
    setList(prev => prev.filter(p => p._id !== id));
  };

  const handleDeploy = async (projectId) => {
    setDeploying(projectId);
    try {
      const data = await deployApi.trigger(projectId, { commitMessage: 'Manual deploy from dashboard' });
      setList(prev => prev.map(p => p._id === projectId ? { ...p, status: 'building' } : p));
      window.location.href = `/dashboard/deployments/${data.deployment._id}`;
    } catch (err) {
      alert(err.message);
    } finally {
      setDeploying(null);
    }
  };

  if (loading) return <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="card h-24 animate-pulse bg-gray-800" />)}</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{list.length} project{list.length !== 1 ? 's' : ''}</p>
        <Link href="/dashboard/projects/new" className="btn btn-primary"><Plus size={15} /> New Project</Link>
      </div>

      {list.length === 0 ? (
        <div className="card text-center py-16">
          <FolderGit2 size={40} className="mx-auto text-gray-700 mb-3" />
          <p className="font-medium text-gray-400 mb-1">No projects yet</p>
          <p className="text-xs text-gray-600 mb-5">Connect a repo and deploy in seconds</p>
          <Link href="/dashboard/projects/new" className="btn btn-primary inline-flex"><Plus size={15} /> Create Project</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {list.map(p => (
            <div key={p._id} className="card flex items-center gap-4">
              <div className="w-11 h-11 bg-gray-800 rounded-xl flex items-center justify-center text-2xl flex-shrink-0">
                {frameworkEmoji[p.framework] || '📦'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <p className="font-medium text-white">{p.name}</p>
                  <span className={`badge ${statusBadge[p.status]} capitalize`}>{p.status}</span>
                </div>
                <p className="text-xs text-gray-500 truncate mb-1">{p.description || 'No description'}</p>
                <div className="flex items-center gap-3 text-xs text-gray-600">
                  {p.repoUrl && <span className="flex items-center gap-1"><GitBranch size={10} /> {p.branch}</span>}
                  <span>{p.deploymentCount} deploys</span>
                  {p.lastDeployedAt && <span>Last: {new Date(p.lastDeployedAt).toLocaleDateString()}</span>}
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                {p.deployUrl && (
                  <a href={p.deployUrl} target="_blank" rel="noreferrer" className="btn text-xs py-1.5 px-2.5 text-primary-400">
                    <ExternalLink size={12} />
                  </a>
                )}
                <Link href={`/dashboard/deployments?projectId=${p._id}`} className="btn text-xs py-1.5 px-3">
                  History
                </Link>
                <button onClick={() => handleDeploy(p._id)} disabled={deploying === p._id || p.status === 'building'}
                  className="btn btn-primary text-xs py-1.5 px-3 disabled:opacity-50">
                  {deploying === p._id || p.status === 'building'
                    ? <><RefreshCw size={12} className="spin-slow" /> Building...</>
                    : <><Rocket size={12} /> Deploy</>
                  }
                </button>
                <button onClick={() => handleDelete(p._id)} className="btn text-xs py-1.5 px-2.5 text-red-400 hover:bg-red-900/30">
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
