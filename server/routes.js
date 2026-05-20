import express from 'express';
import * as git from './git.js';

const router = express.Router();

router.get('/branches', async (req, res) => {
    try {
        res.json(await git.branches(req.app.locals.repoPath));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/files', (req, res) => {
    try {
        res.json(git.files(req.app.locals.repoPath));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/content', async (req, res) => {
    const { branch, file } = req.query;
    if (!branch || !file) return res.status(400).send('Missing branch or file');

    try {
        const content = await git.fileContent(
            req.app.locals.repoPath,
            branch,
            file
        );
        res.set('Content-Type', 'text/plain; charset=utf-8');
        res.send(content);
    } catch {
        // File doesn't exist on this branch — return empty content (valid for new/deleted files)
        res.set('Content-Type', 'text/plain; charset=utf-8');
        res.send('');
    }
});

router.get('/diffs', async (req, res) => {
    const { left, right } = req.query;
    if (!left || !right) return res.status(400).json({ error: 'Missing left or right' });

    try {
        const files = await git.changedFiles(
            req.app.locals.repoPath,
            left,
            right
        );
        res.json(files);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
