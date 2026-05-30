'use client';
import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { io } from 'socket.io-client';
import { deployments as deployApi } from '../../../../lib/api';
import { ArrowLeft, CheckCircle, XCircle, Clock, RefreshCw, ExternalLink, GitCommit, GitBranch } from 'lucide-react';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

const logColor = {
  info: 'text-gray-300',
  warn: 'text-yellow-400',
  error: 'text-red-400',
  success: 'text-green-400',
};

const statusConfig = {
  success: { icon: CheckCircle, color: 'text-green-400', label: 'Success' },
  failed: { icon: XCircle, color: 'text-red-400', label: 'Failed' },
  building: { icon: RefreshCw, color: 'text-yellow-400', label: 'Building' },
  queued: { icon: Clock, color: 'text-blue-400', label: 'Queued' },
  cancelled: { icon: XCircle, color: 'text-gray-500', label: 'Cancelled' },
};

export default function DeploymentDetailPage() {
  const { id } = useParams();
  const [deployment, setDeployment] = useState(null);
  const [liveLogs, setLiveLogs] = useState([]);
  const [buildDone, setBuildDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const logsEndRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    deployApi.get(id)
      .then(d => {
        setDeployment(d.deployment);
        if (d.deployment.status === 'building' || d.deployment.status === 'queued') {
          // Connect socket for live logs
          const socket = io(SOCKET_URL);
          socketRef.current = socket;
          socket.emit('subscribe_deploy', id);

          socket.on('build_log', (log) => {
            setLiveLogs(prev => [...prev, log]);
          });

          socket.on('build_complete', (result) => {
            setBuildDone(true);
            setDeployment(prev => ({
              ...prev,
              status: result.status,
              deployUrl: result.deployUrl,
              errorMessage: result.error,
            }));
            socket.disconnect();
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    return () => socketRef.current?.disconnect();
  }, [id]);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [liveLogs]);

  if (loading) return <div className="text-gray-500 text-sm">Loading deployment...</div>;
  if (!deployment) return <div className="text-red-400 text-sm">Deployment not found.</div>;

  const isLive = deployment.status === 'building' || deployment.status === 'queued';
  const displayLogs = isLive ? liveLogs : (deployment.logs || []);
  const cfg = statusConfig[deployment.status] || statusConfig.queued;
  const Icon = cfg.icon;

  return (
    <div className="max-w-3xl space-y-5">
      <Link href="/dashboard/deployments" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-300">
        <ArrowLeft size={15} /> Back to deployments
      </Link>

      {/* Header */}
      <div className="card">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Icon size={20} className={`${cfg.color} ${isLive ? 'spin-slow' : ''}`} />
              <h2 className="font-semibold text-white text-lg">{deployment.projectName}</h2>
              <span className={`text-sm font-medium ${cfg.color}`}>{cfg.label}</span>
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-gray-500">
              <span className="flex items-center gap-1"><GitCommit size={10} /> {deployment.commit}</span>
              <span className="flex items-center gap-1"><GitBranch size={10} /> {deployment.branch}</span>
              {deployment.duration && <span>⏱ {deployment.duration}s</span>}
              <span>{new Date(deployment.createdAt).toLocaleString()}</span>
            </div>
            {deployment.commitMessage && (
              <p className="text-sm text-gray-400 mt-2 italic">"{deployment.commitMessage}"</p>
            )}
          </div>
          {deployment.deployUrl && deployment.status === 'success' && (
            <a href={deployment.deployUrl} target="_blank" rel="noreferrer"
              className="btn btn-primary text-xs py-1.5 flex-shrink-0">
              <ExternalLink size={12} /> Visit Site
            </a>
          )}
        </div>

        {deployment.errorMessage && (
          <div className="mt-4 p-3 bg-red-900/30 border border-red-800 rounded-lg">
            <p className="text-red-400 text-xs">❌ {deployment.errorMessage}</p>
          </div>
        )}

        {deployment.status === 'success' && (
          <div className="mt-4 p-3 bg-green-900/20 border border-green-800 rounded-lg">
            <p className="text-green-400 text-xs">✅ Deployed to: <a href={deployment.deployUrl} className="underline" target="_blank" rel="noreferrer">{deployment.deployUrl}</a></p>
          </div>
        )}
      </div>

      {/* Build logs */}
      <div className="card p-0 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-800 bg-gray-950">
          <div className="flex gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-500" />
            <span className="w-3 h-3 rounded-full bg-yellow-500" />
            <span className="w-3 h-3 rounded-full bg-green-500" />
          </div>
          <span className="text-xs text-gray-500 font-mono ml-2">Build Logs</span>
          {isLive && <span className="ml-auto text-xs text-yellow-400 flex items-center gap-1"><span className="w-1.5 h-1.5 bg-yellow-400 rounded-full animate-pulse" />Live</span>}
        </div>
        <div className="bg-gray-950 font-mono text-xs p-4 min-h-[300px] max-h-[500px] overflow-y-auto space-y-0.5">
          {displayLogs.length === 0 && isLive && (
            <p className="text-gray-600 animate-pulse">Waiting for build to start...</p>
          )}
          {displayLogs.map((log, i) => {
            const msg = log.message || log;
            const lvl = log.level || 'info';
            const isError = msg.includes('❌') || lvl === 'error';
            const isSuccess = msg.includes('✅') || msg.includes('successful');
            const color = isError ? 'text-red-400' : isSuccess ? 'text-green-400' : msg.startsWith('   ') ? 'text-gray-500' : 'text-gray-300';
            return (
              <div key={i} className="flex gap-3">
                <span className="text-gray-700 flex-shrink-0 w-16">
                  {new Date(log.timestamp || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
                <span className={color}>{msg}</span>
              </div>
            );
          })}
          {buildDone && deployment.status === 'success' && (
            <div className="pt-2 text-green-400">✅ Build pipeline completed successfully.</div>
          )}
          <div ref={logsEndRef} />
        </div>
      </div>
    </div>
  );
}
