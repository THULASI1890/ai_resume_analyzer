# Resume Analyzer — Full-Stack Version

This package adds a Node.js/Express backend to the ResumeAI frontend.

## Features

- `POST /api/analyze` accepts resume text or PDF/DOCX/TXT uploads.
- Extracts text from PDF and DOCX files.
- Calculates keyword match, ATS readability, content clarity, achievement strength, and an overall score.
- Returns missing keywords and actionable recommendations.
- CORS enabled for frontend development.

## Run locally

```bash
cd resume-analyzer-fullstack
npm install
npm start
```

The API runs at `http://localhost:3000`.

## API request

Use `multipart/form-data`:

- `resume`: optional PDF, DOCX, or TXT file
- `resumeText`: optional pasted resume content
- `jobText`: target job description

Example:

```bash
curl -X POST http://localhost:3000/api/analyze \
  -F "resume=@./resume.pdf" \
  -F "jobText=We are looking for a product manager with analytics and communication skills."
```

## Production notes

This starter backend uses deterministic analysis so it runs without an AI API key. To add LLM-based feedback, replace the `analyze()` function with a provider call and keep the same response shape. Add authentication, a database, rate limiting, virus scanning, and encrypted storage before handling real user resumes in production.