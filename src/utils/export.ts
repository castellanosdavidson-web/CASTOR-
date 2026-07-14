import { Document, Paragraph as DocxParagraph, TextRun, Packer, HeadingLevel } from 'docx';
import { TranscriptionRecord } from './db';

// Helper to trigger a download in the browser
const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// Markdown Export
export const exportToMarkdown = (record: TranscriptionRecord) => {
  let mdContent = `# ${record.name}\n\n`;
  mdContent += `**Date:** ${new Date(record.date).toLocaleString()}\n`;
  mdContent += `**Language:** ${record.language}\n`;
  mdContent += `**Duration:** ${record.duration}\n\n`;
  mdContent += `---\n\n`;

  record.paragraphs.forEach((p) => {
    mdContent += `**[${p.timestamp}] ${p.speaker}:**\n${p.text}\n\n`;
  });

  const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8;' });
  downloadBlob(blob, `${record.name}.md`);
};

// SRT Export
export const exportToSRT = (record: TranscriptionRecord) => {
  let srtContent = '';
  
  // Helper to format seconds to HH:MM:SS,mmm
  const formatTime = (seconds: number) => {
    const d = new Date(seconds * 1000);
    const h = String(d.getUTCHours()).padStart(2, '0');
    const m = String(d.getUTCMinutes()).padStart(2, '0');
    const s = String(d.getUTCSeconds()).padStart(2, '0');
    const ms = String(d.getUTCMilliseconds()).padStart(3, '0');
    return `${h}:${m}:${s},${ms}`;
  };

  record.paragraphs.forEach((p, index) => {
    const startTime = formatTime(p.timeSeconds);
    // Estimate end time based on text length (rough approximation for subtitles)
    // Average reading speed: ~3 words per second
    const words = p.text.split(' ').length;
    const durationEstimate = Math.max(1, words / 3);
    const endTime = formatTime(p.timeSeconds + durationEstimate);

    srtContent += `${index + 1}\n`;
    srtContent += `${startTime} --> ${endTime}\n`;
    srtContent += `${p.speaker}: ${p.text}\n\n`;
  });

  const blob = new Blob([srtContent], { type: 'text/plain;charset=utf-8;' });
  downloadBlob(blob, `${record.name}.srt`);
};

// VTT Export
export const exportToVTT = (record: TranscriptionRecord) => {
  let vttContent = 'WEBVTT\n\n';
  
  // Helper to format seconds to HH:MM:SS.mmm
  const formatTime = (seconds: number) => {
    const d = new Date(seconds * 1000);
    const h = String(d.getUTCHours()).padStart(2, '0');
    const m = String(d.getUTCMinutes()).padStart(2, '0');
    const s = String(d.getUTCSeconds()).padStart(2, '0');
    const ms = String(d.getUTCMilliseconds()).padStart(3, '0');
    return `${h}:${m}:${s}.${ms}`;
  };

  record.paragraphs.forEach((p, index) => {
    const startTime = formatTime(p.timeSeconds);
    const words = p.text.split(' ').length;
    const durationEstimate = Math.max(1, words / 3);
    const endTime = formatTime(p.timeSeconds + durationEstimate);

    vttContent += `${index + 1}\n`;
    vttContent += `${startTime} --> ${endTime}\n`;
    vttContent += `<v ${p.speaker}>${p.text}\n\n`;
  });

  const blob = new Blob([vttContent], { type: 'text/vtt;charset=utf-8;' });
  downloadBlob(blob, `${record.name}.vtt`);
};

// DOCX Export
export const exportToDocx = async (record: TranscriptionRecord) => {
  const docxParagraphs: DocxParagraph[] = [];

  // Title
  docxParagraphs.push(
    new DocxParagraph({
      text: record.name,
      heading: HeadingLevel.TITLE,
      spacing: { after: 200 },
    })
  );

  // Metadata
  docxParagraphs.push(
    new DocxParagraph({
      children: [
        new TextRun({ text: "Date: ", bold: true }),
        new TextRun({ text: new Date(record.date).toLocaleString() }),
      ],
      spacing: { after: 100 },
    })
  );
  docxParagraphs.push(
    new DocxParagraph({
      children: [
        new TextRun({ text: "Duration: ", bold: true }),
        new TextRun({ text: record.duration }),
      ],
      spacing: { after: 200 },
    })
  );

  // Transcript body
  record.paragraphs.forEach((p) => {
    docxParagraphs.push(
      new DocxParagraph({
        children: [
          new TextRun({ text: `[${p.timestamp}] `, color: "888888" }),
          new TextRun({ text: `${p.speaker}: `, bold: true }),
          new TextRun({ text: p.text }),
        ],
        spacing: { before: 100, after: 100 },
      })
    );
  });

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: docxParagraphs,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  downloadBlob(blob, `${record.name}.docx`);
};
