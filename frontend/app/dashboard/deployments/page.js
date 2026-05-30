'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { deployments as deployApi, projects as projApi } from '../../../lib/api';
import { CheckCircle, XCircle, Clock, RefreshCw, ArrowRight, GitCommit } from 'lucide-react';

const statusConfig = {
  success: { icon: CheckCircle, color: 'text-green-400', badge: 'badge-green' },
  failed: { icon: XCircle, color: 'text-red-400', badge: 'badge-red' },
  building: { icon: RefreshCw, color: 'text-yellow-400', badge: 'badge-yellow' },
  queued: { icon: Clock, color: 'text-blue-400', badge: 'badge-blue' },
  cancelled: { icon: XCircle, color: 'text-gray-500', badge: 'badge-gray' },
};

export default function DeploymentsPage() {
  const searchParams = useSearchParams();
  const [list, setList] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState(searchParams.get('projectId') || '');

  useEffect(() => {
    Promise.all([deployApi.list({ limit: 30 }), projApi.list()])
      .then(([d, p]) => { setList(d.deployments || []); setProjects(p.projects || []); })
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter ? list.filter(d => d.project?._id === filter) : list;

  const fmt = (d) => {
    const diff = Date.now() - new Date(d);
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return `${Math.floor(diff/60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff/3600000)}h ago`;
    return new Date(d).toLocaleDateString();
  };

  if (loading) return <div className="space-y-3">{[1,2,3,4].map(i => <div key={i} className="card h-16 animate-pulse bg-gray-800" />)}</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <select className="input w-auto text-sm" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">All projects</option>
          {projects.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
        </select>
        <span className="text-sm text-gray-500">{filtered.length} deployment{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {filtered.length === 0 ? (
        <div className="card text-center py-12 text-gray-600 text-sm">No deployments yet.</div>
      ) : (
        <div className="space-y-2">
          {filtered.map(d => {
            const cfg = statusConfig[d.status] || statusConfig.queued;
            const Icon = cfg.icon;
            return (
              <Link key={d._id} href={`/dashboard/deployments/${d._id}`}
                className="card flex items-center gap-3 hover:border-gray-700 transition-colors">
                <Icon size={18} className={`${cfg.color} flex-shrink-0 ${d.status === 'building' ? 'spin-slow' : ''}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="text-sm font-medium text-white">{d.projectName}</p>
                    <span className={`badge ${cfg.badge} capitalize`}>{d.status}</span>
                  </div>
                  <p className="text-xs text-gray-500 flex items-center gap-1.5">
                    <GitCommit size={10} /> {d.commit} · {d.commitMessage}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs text-gray-500">{fmt(d.createdAt)}</p>
                  {d.duration && <p className="text-xs text-gray-600">{d.duration}s</p>}
                </div>
                <ArrowRight size={14} className="text-gray-600 flex-shrink-0" />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
