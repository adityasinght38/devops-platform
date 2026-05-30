const express = require('express');
const { Project, Deployment } = require('../models/index');
const { protect } = require('./auth');
const router = express.Router();
router.use(protect);

// Simulated build steps per framework
const BUILD_STEPS = {
  nextjs: [
    '📦 Installing dependencies...',
    '✅ node_modules installed (342 packages)',
    '🔍 Type checking with TypeScript...',
    '✅ No type errors found',
    '⚙️  Running next build...',
    '   Creating optimized production build...',
    '   Compiled successfully',
    '   Route (app)                              Size',
    '   ┌ ○ /                                  5.2 kB',
    '   ├ ○ /dashboard                         12.4 kB',
    '   └ ○ /api/health                         0 B',
    '✅ Build completed in 34.2s',
    '🚀 Deploying to production...',
    '✅ Deployment successful!',
  ],
  react: [
    '📦 Installing dependencies...',
    '✅ Packages installed (287 packages)',
    '⚙️  Running npm run build...',
    '   Creating optimized production build...',
    '   Compiled successfully.',
    '   File sizes after gzip:',
    '   48.12 kB  build/static/js/main.chunk.js',
    '   1.79 kB   build/static/js/runtime-main.js',
    '✅ Build completed in 18.6s',
    '🚀 Deploying static assets...',
    '✅ Deployment successful!',
  ],
  node: [
    '📦 Installing dependencies...',
    '✅ npm install completed',
    '🔍 Running tests...',
    '   PASS  src/routes/auth.test.js',
    '   PASS  src/services/api.test.js',
    '   Test Suites: 2 passed, 2 total',
    '⚙️  Building application...',
    '✅ Build completed',
    '🔄 Restarting PM2 process...',
    '✅ App started on port 5000',
    '✅ Deployment successful!',
  ],
  docker: [
    '🐳 Building Docker image...',
    '   Step 1/6 : FROM node:18-alpine',
    '   Step 2/6 : WORKDIR /app',
    '   Step 3/6 : COPY package*.json ./',
    '   Step 4/6 : RUN npm install --production',
    '   Step 5/6 : COPY . .',
    '   Step 6/6 : CMD ["node", "server.js"]',
    '✅ Image built: myapp:latest',
    '🚀 Running container...',
    '✅ Container started on port 3000',
    '✅ Health check passed',
    '✅ Deployment successful!',
  ],
  default: [
    '📦 Preparing deployment...',
    '⚙️  Running build command...',
    '✅ Build completed',
    '🚀 Deploying...',
    '✅ Deployment successful!',
  ],
};

async function simulateBuild(deployment, project, io) {
  const steps = BUILD_STEPS[project.framework] || BUILD_STEPS.default;
  const startTime = Date.now();

  const emit = (message, level = 'info') => {
    const logEntry = { timestamp: new Date(), message, level };
    io.to(`deploy_${deployment._id}`).emit('build_log', logEntry);
    return logEntry;
  };

  emit(`🔗 Connected to build server`);
  emit(`📁 Project: ${project.name}`);
  emit(`🌿 Branch: ${project.branch}`);
  emit(`⚙️  Framework: ${project.framework}`);
  emit(`---`);

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    // Variable delay to feel realistic
    const delay = step.startsWith('   ') ? 200 : 800 + Math.random() * 600;
    await new Promise(r => setTimeout(r, delay));

    const level = step.includes('❌') ? 'error' : step.includes('⚠️') ? 'warn' : 'info';
    const log = emit(step, level);

    // Save log to DB periodically
    if (i % 3 === 0) {
      await Deployment.findByIdAndUpdate(deployment._id, {
        $push: { logs: { $each: [] } },
      });
    }
  }

  const duration = Math.round((Date.now() - startTime) / 1000);
  return duration;
}

// POST /api/deployments/trigger — Trigger a new deployment
router.post('/trigger', async (req, res) => {
  try {
    const { projectId, commitMessage, branch } = req.body;
    if (!projectId) return res.status(400).json({ error: 'projectId is required.' });

    const project = await Project.findOne({ _id: projectId, owner: req.user._id });
    if (!project) return res.status(404).json({ error: 'Project not found.' });

    // Create deployment record
    const deployment = await Deployment.create({
      project: project._id,
      projectName: project.name,
      triggeredBy: req.user._id,
      branch: branch || project.branch,
      commitMessage: commitMessage || 'Manual deployment',
      commit: Math.random().toString(36).slice(2, 9),
      status: 'building',
      startedAt: new Date(),
    });

    // Update project status
    await Project.findByIdAndUpdate(project._id, { status: 'building' });

    // Respond immediately, then run build async
    res.status(201).json({ message: 'Deployment started!', deployment });

    // Run simulated build in background
    const io = req.app.get('io');
    simulateBuild(deployment, project, io)
      .then(async (duration) => {
        const deployUrl = `https://${project.name.toLowerCase().replace(/\s+/g, '-')}.deploy.app`;
        const finalLogs = BUILD_STEPS[project.framework] || BUILD_STEPS.default;

        await Deployment.findByIdAndUpdate(deployment._id, {
          status: 'success',
          completedAt: new Date(),
          duration,
          deployUrl,
          logs: finalLogs.map(msg => ({ timestamp: new Date(), message: msg, level: 'info' })),
        });

        await Project.findByIdAndUpdate(project._id, {
          status: 'deployed',
          deploymentCount: project.deploymentCount + 1,
          lastDeployedAt: new Date(),
          deployUrl,
        });

        io.to(`deploy_${deployment._id}`).emit('build_complete', {
          status: 'success', duration, deployUrl,
        });
      })
      .catch(async (err) => {
        await Deployment.findByIdAndUpdate(deployment._id, {
          status: 'failed', completedAt: new Date(), errorMessage: err.message,
        });
        await Project.findByIdAndUpdate(project._id, { status: 'failed' });
        io.to(`deploy_${deployment._id}`).emit('build_complete', { status: 'failed', error: err.message });
      });

  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/deployments — List all deployments for user
router.get('/', async (req, res) => {
  try {
    const { projectId, limit = 20, page = 1 } = req.query;
    const userProjects = await Project.find({ owner: req.user._id }).select('_id');
    const projectIds = userProjects.map(p => p._id);

    const query = { project: { $in: projectIds } };
    if (projectId) query.project = projectId;

    const [deployments, total] = await Promise.all([
      Deployment.find(query)
        .select('-logs')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit))
        .populate('project', 'name framework'),
      Deployment.countDocuments(query),
    ]);

    res.json({ deployments, pagination: { page: parseInt(page), total, pages: Math.ceil(total / limit) } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/deployments/:id — Get single deployment with logs
router.get('/:id', async (req, res) => {
  try {
    const deployment = await Deployment.findById(req.params.id).populate('project', 'name framework owner');
    if (!deployment) return res.status(404).json({ error: 'Deployment not found.' });
    if (deployment.project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied.' });
    }
    res.json({ deployment });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/deployments/:id/cancel
router.put('/:id/cancel', async (req, res) => {
  try {
    const deployment = await Deployment.findByIdAndUpdate(
      req.params.id,
      { status: 'cancelled', completedAt: new Date() },
      { new: true }
    );
    if (!deployment) return res.status(404).json({ error: 'Deployment not found.' });
    res.json({ message: 'Deployment cancelled.', deployment });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/deployments/stats/overview
router.get('/stats/overview', async (req, res) => {
  try {
    const userProjects = await Project.find({ owner: req.user._id }).select('_id');
    const projectIds = userProjects.map(p => p._id);

    const [total, success, failed, building] = await Promise.all([
      Deployment.countDocuments({ project: { $in: projectIds } }),
      Deployment.countDocuments({ project: { $in: projectIds }, status: 'success' }),
      Deployment.countDocuments({ project: { $in: projectIds }, status: 'failed' }),
      Deployment.countDocuments({ project: { $in: projectIds }, status: 'building' }),
    ]);

    const successRate = total > 0 ? Math.round((success / total) * 100) : 0;
    res.json({ total, success, failed, building, successRate });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
