const mongoose = require('mongoose');

const envVarSchema = new mongoose.Schema({ key: String, value: String, isSecret: { type: Boolean, default: false } }, { _id: false });

const projectSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  repoUrl: { type: String, default: '' },
  branch: { type: String, default: 'main' },
  framework: { type: String, enum: ['nextjs', 'react', 'node', 'python', 'docker', 'static', 'other'], default: 'other' },
  buildCommand: { type: String, default: 'npm run build' },
  outputDir: { type: String, default: 'dist' },
  envVars: [envVarSchema],
  status: { type: String, enum: ['idle', 'building', 'deployed', 'failed'], default: 'idle' },
  deploymentCount: { type: Number, default: 0 },
  lastDeployedAt: Date,
  deployUrl: String,
}, { timestamps: true });

const deploymentSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  projectName: String,
  triggeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  branch: { type: String, default: 'main' },
  commit: { type: String, default: 'HEAD' },
  commitMessage: { type: String, default: 'Manual deployment' },
  status: { type: String, enum: ['queued', 'building', 'success', 'failed', 'cancelled'], default: 'queued' },
  logs: [{ timestamp: Date, message: String, level: { type: String, default: 'info' } }],
  duration: Number,  // seconds
  deployUrl: String,
  errorMessage: String,
  startedAt: Date,
  completedAt: Date,
}, { timestamps: true });

deploymentSchema.index({ project: 1, createdAt: -1 });

const Project = mongoose.model('Project', projectSchema);
const Deployment = mongoose.model('Deployment', deploymentSchema);
module.exports = { Project, Deployment };
