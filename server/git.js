import simpleGit from 'simple-git';
import fs from 'fs';
import path from 'path';

export function git(repo) {
    return simpleGit(repo);
}

export async function branches(repo) {
    const g = git(repo);
    const result = await g.branch(['-a']);
    // Return local branches first, then remote tracking branches (deduplicated)
    const local = result.branches
        ? Object.keys(result.branches).filter(b => !b.startsWith('remotes/'))
        : [];
    const remote = result.branches
        ? Object.keys(result.branches)
            .filter(b => b.startsWith('remotes/') && !b.includes('HEAD'))
            .map(b => b.replace(/^remotes\/[^/]+\//, ''))
        : [];
    const all = [...new Set([...local, ...remote])];
    return all.length > 0 ? all : result.all;
}

export async function fileContent(repo, branch, file) {
    const g = git(repo);
    // Normalise to forward slashes for git (git always uses '/')
    const normalised = file.replace(/\\/g, '/');
    return g.show([`${branch}:${normalised}`]);
}

export function files(repo) {
    const out = [];

    function walk(dir, base = '') {
        let entries;
        try {
            entries = fs.readdirSync(dir);
        } catch {
            return;
        }
        for (const f of entries) {
            if (f === '.git' || f === 'node_modules') continue;

            const full = path.join(dir, f);
            // Always use forward slashes in the returned paths
            const rel = base ? `${base}/${f}` : f;

            let stat;
            try {
                stat = fs.statSync(full);
            } catch {
                continue;
            }

            if (stat.isDirectory()) {
                walk(full, rel);
            } else {
                out.push(rel);
            }
        }
    }

    walk(repo);
    return out.sort();
}

export async function changedFiles(repo, left, right) {
    const g = git(repo);
    try {
        const out = await g.diff(['--name-only', `${left}...${right}`]);
        return out
            .split('\n')
            .map(f => f.replace(/\\/g, '/'))
            .filter(Boolean);
    } catch {
        // Fall back to two-dot diff if three-dot fails (e.g., no common ancestor)
        const out = await g.diff(['--name-only', `${left}..${right}`]);
        return out
            .split('\n')
            .map(f => f.replace(/\\/g, '/'))
            .filter(Boolean);
    }
}
