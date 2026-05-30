require('dotenv').config();
const mongoose = require('mongoose');

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/devops-platform');
  console.log('✅ MongoDB connected');

  const cols = mongoose.connection.collections;
  for (const k in cols) await cols[k].deleteMany({});
  console.log('🗑️  Cleared');

  const { User } = require('./routes/auth');
  const { Project, Deployment } = require('./models/index');

  const user = await User.create({ name: 'Dev User', email: 'dev@platform.io', password: 'dev123' });

  const projects = await Project.insertMany([
    {
      owner: user._id, name: 'portfolio-site', description: 'Personal portfolio built with Next.js',
      repoUrl: 'https://github.com/user/portfolio-site', branch: 'main', framework: 'nextjs',
      buildCommand: 'npm run build', status: 'deployed',
      deployUrl: 'https://portfolio-site.deploy.app', deploymentCount: 5, lastDeployedAt: new Date(),
    },
    {
      owner: user._id, name: 'api-backend', description: 'Node.js REST API for mobile app',
      repoUrl: 'https://github.com/user/api-backend', branch: 'main', framework: 'node',
      buildCommand: 'npm start', status: 'deployed',
      deployUrl: 'https://api-backend.deploy.app', deploymentCount: 12, lastDeployedAt: new Date(Date.now() - 3600000),
    },
    {
      owner: user._id, name: 'react-dashboard', description: 'Admin dashboard built with React',
      repoUrl: 'https://github.com/user/react-dashboard', branch: 'develop', framework: 'react',
      buildCommand: 'npm run build', status: 'failed', deploymentCount: 3,
    },
  ]);

  const deployLogs = (framework) => {
    const steps = {
      nextjs: ['📦 Installing dependencies...', '✅ Installed', '⚙️  Running next build...', '✅ Build completed in 34s', '🚀 Deploying...', '✅ Deployment successful!'],
      node: ['📦 Installing dependencies...', '✅ Installed', '🔄 Restarting PM2...', '✅ Deployment successful!'],
      react: ['📦 Installing dependencies...', '✅ Installed', '⚙️  Running build...', '✅ Build completed in 18s', '✅ Deployment successful!'],
    };
    return (steps[framework] || steps.node).map(msg => ({ timestamp: new Date(), message: msg, level: 'info' }));
  };

  await Deployment.insertMany([
    {
      project: projects[0]._id, projectName: 'portfolio-site', triggeredBy: user._id,
      branch: 'main', commit: 'a3f8c12', commitMessage: 'feat: add dark mode toggle',
      status: 'success', duration: 34, deployUrl: 'https://portfolio-site.deploy.app',
      startedAt: new Date(Date.now() - 7200000), completedAt: new Date(Date.now() - 7166000),
      logs: deployLogs('nextjs'),
    },
    {
      project: projects[1]._id, projectName: 'api-backend', triggeredBy: user._id,
      branch: 'main', commit: 'b9d4e21', commitMessage: 'fix: resolve auth middleware bug',
      status: 'success', duration: 12, deployUrl: 'https://api-backend.deploy.app',
      startedAt: new Date(Date.now() - 3700000), completedAt: new Date(Date.now() - 3688000),
      logs: deployLogs('node'),
    },
    {
      project: projects[2]._id, projectName: 'react-dashboard', triggeredBy: user._id,
      branch: 'develop', commit: 'c1e7f33', commitMessage: 'chore: upgrade dependencies',
      status: 'failed', errorMessage: 'Build failed: Cannot find module react-router-dom',
      startedAt: new Date(Date.now() - 1800000), completedAt: new Date(Date.now() - 1780000),
      logs: [
        { timestamp: new Date(), message: '📦 Installing dependencies...', level: 'info' },
        { timestamp: new Date(), message: '❌ Error: Cannot find module react-router-dom', level: 'error' },
        { timestamp: new Date(), message: '❌ Build failed. Exit code: 1', level: 'error' },
      ],
    },
  ]);

  console.log('✅ Seed complete! Login: dev@platform.io / dev123');
  process.exit(0);
};

seed().catch(err => { console.error(err); process.exit(1); });
