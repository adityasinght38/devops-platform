const express = require('express');
const { Project, Deployment } = require('../models/index');
const { protect } = require('./auth');
const router = express.Router();
router.use(protect);

// GET /api/projects
router.get('/', async (req, res) => {
  try {
    const projects = await Project.find({ owner: req.user._id }).sort({ createdAt: -1 });
    res.json({ projects });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/projects
router.post('/', async (req, res) => {
  try {
    const { name, description, repoUrl, branch, framework, buildCommand, outputDir } = req.body;
    if (!name) return res.status(400).json({ error: 'Project name is required.' });
    const project = await Project.create({
      owner: req.user._id, name, description, repoUrl,
      branch: branch || 'main', framework: framework || 'other',
      buildCommand: buildCommand || 'npm run build',
      outputDir: outputDir || 'dist',
    });
    res.status(201).json({ message: 'Project created!', project });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/projects/:id
router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, owner: req.user._id });
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    res.json({ project });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/projects/:id
router.put('/:id', async (req, res) => {
  try {
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    res.json({ message: 'Project updated.', project });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/projects/:id
router.delete('/:id', async (req, res) => {
  try {
    const project = await Project.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    await Deployment.deleteMany({ project: req.params.id });
    res.json({ message: 'Project deleted.' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/projects/:id/env — List env vars (mask secrets)
router.get('/:id/env', async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, owner: req.user._id });
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    const envVars = project.envVars.map(e => ({
      key: e.key,
      value: e.isSecret ? '••••••••' : e.value,
      isSecret: e.isSecret,
    }));
    res.json({ envVars });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/projects/:id/env — Set env vars
router.put('/:id/env', async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, owner: req.user._id });
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    project.envVars = req.body.envVars || [];
    await project.save();
    res.json({ message: 'Environment variables saved.' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
