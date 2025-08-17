import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';    
import { GoogleGenAI}  from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const ai = new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY});
const GEMIN_MODEL = "gemini-2.5-flash";
const upload = multer({ dest: 'uploads/'});
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname,'public')));

const PORT =process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server ready on http://localhost:${PORT}`));

function extraText(resp) {
    try {
        const text =
        resp?.response?.candidates?.[0]?.content?.parts?.[0]?.text ?? 
        resp?.candidates?.[0]?.content?.parts?.[0]?.text ??
        resp?.response?.candidates?.[0]?.content?.text;

        return text ?? JSON.stringify(resp, null, 2);
    } catch (err) {
        console.log("Error extracting text:", err);
        return JSON.stringfy(resp, null, 2);
    }
}
const imageToGenerativePart = (filePath) => ({
  inlineData: {
    data: fs.readFileSync(filePath).toString('base64'),
    mimeType: 'image/png',
  },
});

// app.get('/', async (req, res) => {
//     res.json({
//         message : 'Api chatbot gemnini ai'
//     })
// })
//API CHAT
app.post('/api/chat', async (req, res) => {
    try {
        const {message} = req.body;
        if(!Array.isArray(message)) throw new Error("message must be an array");
        const contents = message.map(msg => ({
            role: msg.role,
            parts:[{text: msg.content}]
        }));
        const resp = await ai.models.generateContent({
            model: GEMIN_MODEL,
            contents
        });
        res.json({result: extraText(resp)});        
    } catch (err) {
        res.status(500).json({error: err.message});
    }
});

app.post('/api/chatplusimg', upload.single('image'), async (req, res) => {
    
    // console.log(req.body);
    try {
        const message = req.body.message || 'Describe the image';
        const image = imageToGenerativePart(req.file.path);
        // const {message} = req.body;
        if(!Array.isArray(message)) throw new Error("message must be an array");
        const contents = message.map(msg => ({
            role: msg.role,
            parts:[{text: msg.content}]
        }));
        const resp = await ai.models.generateContent({
            model: GEMIN_MODEL,
            contents,
            image
        });
        console.log(message);
        res.json({result: extraText(resp)});        
    } catch (err) {
        res.status(500).json({error: err.message});
    }
});

// app.post('/generate-from-image', upload.single('image'), async(req, res) => {
//     const prompt = req.body.prompt || 'Describe the image';
//     const image = imageToGenerativePart(req.file.path);
//     try{
//         const result = await model.generateContent(prompt, image);

//         const response = await result.response;
//         res.json({ output: response.text()});

//     } catch (error) {
//         res.status(500).json({error:error.message});
//     } finally {
//         fs.unlinkSync(req.file.path);
//     }
// });
