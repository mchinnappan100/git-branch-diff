import express from 'express';
import routes from './routes.js';
import {openResource} from 'open-resource';

export function startServer(repoPath, port) {
    const app = express();

    app.use(express.static('public'));
    app.use(express.json());

    app.locals.repoPath = repoPath;

    app.use('/api', routes);

    app.listen(port, () => {
        console.log(`Running: http://localhost:${port}`);
        openResource(`http://localhost:${port}`);
    });
}