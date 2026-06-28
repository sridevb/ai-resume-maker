import express from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const app = express();
const PORT = process.env.PORT || 8080;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize Gemini API
const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });

const DB_FILE = path.join(__dirname, 'database.json');
if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ resumes: [] }, null, 2));
}

// 1. Fetch Dynamic Courses Based on Degree Selection
app.post('/api/get-courses', async (req, res) => {
    const { degree } = req.body;
    const prompt = `Return a strict JSON array of 5 popular engineering or educational majors/courses suitable for a student completing a ${degree} degree. Return ONLY a valid JSON string array. Example output: ["Computer Science", "Information Technology"]`;
    try {
        const result = await model.generateContent(prompt);
        let text = result.response.text().trim();
        // Clean markdown backticks if returned
        text = text.replace(/```json|```/g, '');
        const courses = JSON.parse(text);
        res.json({ courses });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch courses', details: err.message });
    }
});

// 2. Fetch 10 Automated Target Industry Skills
app.post('/api/get-skills', async (req, res) => {
    const { degree, course } = req.body;
    const prompt = `Return a strict JSON array containing exactly 10 highly accurate core technical and soft skills required for someone holding a ${degree} in ${course}. Return ONLY a valid JSON array of strings.`;
    try {
        const result = await model.generateContent(prompt);
        let text = result.response.text().trim().replace(/```json|```/g, '');
        const skills = JSON.parse(text);
        res.json({ skills });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch target skills' });
    }
});

// 3. Generate Strategic Professional Summaries
app.post('/api/generate-summary', async (req, res) => {
    const { name, degree, course, institution, skills, certifications } = req.body;
    const prompt = `Act as an expert career coach. Write a stellar professional resume summary for ${name || 'a graduate'} who holds a ${degree} in ${course} from ${institution || 'their college'}. 
    Core Skills: ${skills ? skills.join(', ') : 'technical development'}. 
    Certifications: ${certifications || 'None'}.
    The summary MUST be exactly between 6 to 7 sentences/lines long. Make it highly professional and competitive.`;
    try {
        const result = await model.generateContent(prompt);
        res.json({ summary: result.response.text().trim() });
    } catch (err) {
        res.status(500).json({ error: 'Failed to build automated career profile summary' });
    }
});

// 4. Improve Uploaded Text Architecture
app.post('/api/improve-resume', async (req, res) => {
    const { rawText } = req.body;
    const prompt = `Analyze and optimize the following resume text data blocks. Correct all grammatical mistakes, smooth out clumsy structure points, and rewrite components with assertive professional action phrases. Return only the revised summary content.\n\nRaw text context:\n"${rawText}"`;
    try {
        const result = await model.generateContent(prompt);
        res.json({ improvedText: result.response.text().trim() });
    } catch (err) {
        res.status(500).json({ error: 'Error processing resume optimizations' });
    }
});

// 5. Commit Data Record Storage Sync
app.post('/api/resume/save', (req, res) => {
    try {
        const dbData = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
        const profileSnapshot = { id: Date.now(), ...req.body };
        dbData.resumes.push(profileSnapshot);
        fs.writeFileSync(DB_FILE, JSON.stringify(dbData, null, 2));
        res.json({ success: true, message: 'Profile state captured securely.' });
    } catch (err) {
        res.status(500).json({ error: 'Internal system write fault' });
    }
});

app.listen(PORT, () => console.log(`🚀 System Online at http://localhost:${PORT}`));