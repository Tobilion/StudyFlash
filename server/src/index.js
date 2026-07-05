import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import hierarchyRoutes from './routes/hierarchy.js';
import flashcardRoutes from './routes/flashcards.js';
import reviewRoutes from './routes/review.js';
import dashboardRoutes from './routes/dashboard.js';
import exportRoutes from './routes/export.js';
import sessionsRoutes from './routes/sessions.js';
import statsRoutes from './routes/stats.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.use('/api', hierarchyRoutes);
app.use('/api', flashcardRoutes);
app.use('/api', reviewRoutes);
app.use('/api', dashboardRoutes);
app.use('/api', exportRoutes);
app.use('/api', sessionsRoutes);
app.use('/api', statsRoutes);

app.get('/api/health', (req, res) => res.json({ ok: true }));

// Serve built frontend if present (production mode)
const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

app.listen(PORT, () => console.log(`StudyFlash API listening on http://localhost:${PORT}`));
