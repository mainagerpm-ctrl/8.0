import formidable from 'formidable';
import fs from 'fs';
import { requireAdmin } from '../../../lib/auth';
import { getKnowledgeFiles, addKnowledgeFile, deleteKnowledgeFile } from '../../../lib/store';

async function extractText(filePath, mimeType, originalName) {
  const ext = originalName.split('.').pop().toLowerCase();

  if (ext === 'txt' || ext === 'md') {
    return fs.readFileSync(filePath, 'utf8');
  }

  if (ext === 'pdf') {
    try {
      const pdfParse = (await import('pdf-parse')).default;
      const buffer = fs.readFileSync(filePath);
      const data = await pdfParse(buffer);
      return data.text;
    } catch (e) {
      return `[PDF: ${originalName} - text extraction failed]`;
    }
  }

  if (ext === 'docx') {
    try {
      const mammoth = (await import('mammoth')).default;
      const result = await mammoth.extractRawText({ path: filePath });
      return result.value;
    } catch (e) {
      return `[DOCX: ${originalName} - text extraction failed]`;
    }
  }

  if (ext === 'json') {
    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return fs.readFileSync(filePath, 'utf8');
    }
  }

  return `[File: ${originalName}]`;
}

export default async function handler(req, res) {
  const ok = await requireAdmin(req, res);
  if (!ok) return;

  if (req.method === 'GET') {
    const files = (await getKnowledgeFiles()).map(({ content, ...f }) => f);
    return res.status(200).json({ files });
  }

  if (req.method === 'POST') {
    const form = formidable({ maxFileSize: 20 * 1024 * 1024, uploadDir: '/tmp' });
    const [, files] = await form.parse(req);

    const uploaded = [];
    const fileList = files.file || [];
    const fileArray = Array.isArray(fileList) ? fileList : [fileList];

    for (const file of fileArray) {
      if (!file) continue;
      const content = await extractText(file.filepath, file.mimetype, file.originalFilename);
      await addKnowledgeFile({
        name: file.originalFilename,
        size: file.size,
        type: file.mimetype,
        content,
      });
      uploaded.push(file.originalFilename);
      try { fs.unlinkSync(file.filepath); } catch {}
    }

    return res.status(200).json({ success: true, uploaded });
  }

  if (req.method === 'DELETE') {
    let body = '';
    await new Promise((resolve, reject) => {
      req.on('data', c => body += c);
      req.on('end', resolve);
      req.on('error', reject);
    });
    const { id } = JSON.parse(body);
    await deleteKnowledgeFile(id);
    return res.status(200).json({ success: true });
  }

  return res.status(405).end();
}

export const config = { api: { bodyParser: false } };
