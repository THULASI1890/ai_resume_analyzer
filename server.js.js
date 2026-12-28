import express from 'express';
import cors from 'cors';
import multer from 'multer';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import mammoth from 'mammoth';
import dotenv from 'dotenv';

dotenv.config();
const app = express();
const port = process.env.PORT || 3000;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.static('public'));

const stopWords = new Set('the and for with that this from your have will are our you job role work team years using about into their they them is a an to of in on as or be by at'.split(' '));
function terms(text) { return [...new Set((text.toLowerCase().match(/[a-z][a-z+#.-]{3,}/g) || []).filter(w => !stopWords.has(w)))]; }
function analyze(resumeText, jobText) {
  const resume = resumeText.toLowerCase();
  const jobTerms = terms(jobText);
  const matched = jobTerms.filter(t => resume.includes(t));
  const missing = jobTerms.filter(t => !resume.includes(t));
  const keywordMatch = jobTerms.length ? Math.round(matched.length / jobTerms.length * 100) : 0;
  const bullets = (resumeText.match(/(^|\n)\s*[-•*]/g) || []).length;
  const numbers = (resumeText.match(/\b\d+(?:%|\+|k|m)?\b/gi) || []).length;
  const atsReadability = Math.min(98, 68 + Math.min(25, bullets * 3));
  const achievementStrength = Math.min(98, 55 + Math.min(35, numbers * 5));
  const contentClarity = Math.min(98, 65 + (resumeText.length > 500 ? 15 : 5) + (resumeText.includes('experience') ? 8 : 0));
  const score = Math.round(keywordMatch * .4 + atsReadability * .25 + achievementStrength * .2 + contentClarity * .15);
  return { score, keywordMatch, atsReadability, achievementStrength, contentClarity, matched: matched.slice(0, 30), missing: missing.slice(0, 30), recommendations: [numbers < 3 ? 'Add measurable results to at least 2–3 experience bullets.' : 'Keep using measurable outcomes in your strongest bullets.', keywordMatch < 70 ? 'Add relevant keywords from the job description where they truthfully match your experience.' : 'Your keyword alignment is strong; tailor the summary for this specific role.', bullets < 3 ? 'Use concise bullet points for each achievement.' : 'Your bullet structure is easy to scan.'] };
}
async function extractFileText(file) {
  if (!file) return '';
  const ext = file.originalname.toLowerCase().split('.').pop();
  if (ext === 'pdf') return (await pdfParse(file.buffer)).text;
  if (ext === 'docx') return (await mammoth.extractRawText({ buffer: file.buffer })).value;
  return file.buffer.toString('utf8');
}
app.get('/api/health', (_, res) => res.json({ ok: true, service: 'resume-analyzer-api' }));
app.post('/api/analyze', upload.single('resume'), async (req, res) => {
  try {
    const uploadedText = await extractFileText(req.file);
    const resumeText = `${req.body.resumeText || ''}\n${uploadedText}`.trim();
    const jobText = (req.body.jobText || '').trim();
    if (!resumeText || !jobText) return res.status(400).json({ error: 'Resume content and a job description are required.' });
    res.json({ analysis: analyze(resumeText, jobText), meta: { fileName: req.file?.originalname || null, analyzedAt: new Date().toISOString() } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not analyze the resume. Check the file type and try again.' });
  }
});
app.listen(port, () => console.log(`Resume Analyzer API running at http://localhost:${port}`));