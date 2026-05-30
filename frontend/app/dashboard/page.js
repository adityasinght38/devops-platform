'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { projects as projApi, deployments as deployApi } from '../../lib/api';
import { Rocket, CheckCircle, XCircle, Clock, FolderGit2, ArrowRight, RefreshCw, Globe } from 'lucide-react';

const statusConfig = {
  success: { label: 'Success', icon: CheckCircle, color: 'text-green-400', badge: 'badge-green' },
  failed: { label: 'Failed', icon: XCircle, color: 'text-red-400', badge: 'badge-red' },
  building: { label: 'Building', icon: RefreshCw, color: 'text-yellow-400', badge: 'badge-yellow' },
  queued: { label: 'Queued', icon: Clock, color: 'text-blue-400', badge: 'badge-blue' },
  cancelled: { label: 'Cancelled', icon: XCircle, color: 'text-gray-500', badge: 'badge-gray' },
};

const frameworkEmoji = { nextjs: '▲', react: '⚛️', node: '🟢', docker: '🐳', python: '🐍', static: '🌐', other: '📦' };

function StatCard({ label, value, icon: Icon, color = 'text-primary-500' }) {
  return (
    <div className="card flex items-center gap-3">
      <Icon size={20} className={color} />
      <div><p className="text-xs text-gray-500">{label}</p><p className="text-2xl font-bold text-white">{value}</p></div>
    </div>
  );
}

export default function DashboardPage() {
  const [projList, setProjList] = useState([]);
  const [deployList, setDeployList] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([projApi.list(), deployApi.list({ limit: 6 }), deployApi.stats()])
      .then(([p, d, s]) => { setProjList(p.projects || []); setDeployList(d.deployments || []); setStats(s); })
      .finally(() => setLoading(false));
  }, []);

  const projectStatus = { deployed: 'badge-green', building: 'badge-yellow', failed: 'badge-red', idle: 'badge-gray' };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Projects" value={loading ? '...' : projList.length} icon={FolderGit2} />
        <StatCard label="Total Deploys" value={loading ? '...' : (stats?.total || 0)} icon={Rocket} />
        <StatCard label="Success Rate" value={loading ? '...' : `${stats?.successRate || 0}%`} icon={CheckCircle} color="text-green-400" />
        <StatCard label="Failed" value={loading ? '...' : (stats?.failed || 0)} icon={XCircle} color="text-red-400" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Projects */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-gray-300">Projects</h3>
            <Link href="/dashboard/projects" className="text-xs text-primary-400 hover:underline flex items-center gap-1">View all <ArrowRight size={11} /></Link>
          </div>
          {loading ? <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-14 bg-gray-800 rounded-lg animate-pulse" />)}</div> :
            projList.length === 0 ? (
              <div className="text-center py-8">
                <FolderGit2 size={28} className="mx-auto text-gray-700 mb-2" />
                <p className="text-xs text-gray-600">No projects yet</p>
                <Link href="/dashboard/projects/new" className="btn btn-primary mt-3 text-xs py-1.5">+ Create Project</Link>
              </div>
            ) : (
              <div className="space-y-2">
                {projList.slice(0, 4).map(p => (
                  <div key={p._id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-800 transition-colors">
                    <span className="text-lg">{frameworkEmoji[p.framework] || '📦'}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{p.name}</p>
                      <p className="text-xs text-gray-500">{p.deploymentCount} deployments</p>
                    </div>
                    <span className={`badge ${projectStatus[p.status]} capitalize`}>{p.status}</span>
                  </div>
                ))}
              </div>
            )
          }
        </div>

        {/* Recent deployments */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-gray-300">Recent Deployments</h3>
            <Link href="/dashboard/deployments" className="text-xs text-primary-400 hover:underline flex items-center gap-1">View all <ArrowRight size={11} /></Link>
          </div>
          {loading ? <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-14 bg-gray-800 rounded-lg animate-pulse" />)}</div> :
            deployList.length === 0 ? (
              <div className="text-center py-8 text-gray-600 text-xs">No deployments yet</div>
            ) : (
              <div className="space-y-2">
                {deployList.map(d => {
                  const cfg = statusConfig[d.status] || statusConfig.queued;
                  const Icon = cfg.icon;
                  return (
                    <Link key={d._id} href={`/dashboard/deployments/${d._id}`}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-800 transition-colors">
                      <Icon size={15} className={`${cfg.color} flex-shrink-0 ${d.status === 'building' ? 'spin-slow' : ''}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{d.projectName}</p>
                        <p className="text-xs text-gray-500 truncate">{d.commitMessage}</p>
                      </div>
                      <span className={`badge ${cfg.badge} capitalize flex-shrink-0`}>{d.status}</span>
                    </Link>
                  );
                })}
              </div>
            )
          }
        </div>
      </div>
    </div>
  );
}
