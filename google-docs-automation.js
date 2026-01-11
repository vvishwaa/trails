const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

// OAuth2 credentials
const CREDENTIALS_PATH = path.join(__dirname, 'credentials.json');
const TOKEN_PATH = path.join(__dirname, 'token.json');
const SCOPES = [
  'https://www.googleapis.com/auth/documents.readonly',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.readonly'
];

/**
 * Create an OAuth2 client with the given credentials
 */
async function authorize() {
  const credentials = JSON.parse(fs.readFileSync(CREDENTIALS_PATH));
  const { client_secret, client_id, redirect_uris } = credentials.installed;
  const oAuth2Client = new google.auth.OAuth2(client_id, client_secret, redirect_uris[0]);

  // Check if we have previously stored a token
  if (fs.existsSync(TOKEN_PATH)) {
    const token = JSON.parse(fs.readFileSync(TOKEN_PATH));
    oAuth2Client.setCredentials(token);
    return oAuth2Client;
  }

  return getNewToken(oAuth2Client);
}

/**
 * Get and store new token after prompting for user authorization
 */
function getNewToken(oAuth2Client) {
  const authUrl = oAuth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
  });

  console.log('\n========================================');
  console.log('Authorize this app by visiting this URL:');
  console.log(authUrl);
  console.log('========================================\n');

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve, reject) => {
    rl.question('Enter the code from that page here: ', (code) => {
      rl.close();
      oAuth2Client.getToken(code, (err, token) => {
        if (err) return reject(err);
        oAuth2Client.setCredentials(token);
        fs.writeFileSync(TOKEN_PATH, JSON.stringify(token));
        console.log('Token stored to', TOKEN_PATH);
        resolve(oAuth2Client);
      });
    });
  });
}

/**
 * Extract document ID from Google Docs URL
 */
function extractDocId(url) {
  const match = url.match(/\/document\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : null;
}

/**
 * Extract spreadsheet ID from Google Sheets URL
 */
function extractSpreadsheetId(url) {
  const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : null;
}

/**
 * Read Google Doc and return full text content
 */
async function readGoogleDoc(auth, docId) {
  const docs = google.docs({ version: 'v1', auth });

  try {
    const response = await docs.documents.get({
      documentId: docId,
    });

    const content = response.data.body.content;
    let text = '';

    // Extract text from document structure
    content.forEach(element => {
      if (element.paragraph && element.paragraph.elements) {
        element.paragraph.elements.forEach(elem => {
          if (elem.textRun && elem.textRun.content) {
            text += elem.textRun.content;
          }
        });
      }
    });

    return text;
  } catch (error) {
    console.error('Error reading document:', error.message);
    throw error;
  }
}

/**
 * Read questions from Google Sheets
 */
async function readQuestions(auth, spreadsheetId) {
  const sheets = google.sheets({ version: 'v4', auth });

  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: spreadsheetId,
      range: 'A:B', // Read columns A and B (questions and answers)
    });

    const rows = response.data.values;
    if (!rows || rows.length === 0) {
      console.log('No data found in spreadsheet.');
      return [];
    }

    // Assume first row is headers
    const questions = [];
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0]) { // If there's a question in column A
        questions.push({
          row: i + 1,
          question: rows[i][0],
          currentAnswer: rows[i][1] || ''
        });
      }
    }

    return questions;
  } catch (error) {
    console.error('Error reading spreadsheet:', error.message);
    throw error;
  }
}

/**
 * Answer questions based on transcript
 */
function answerQuestions(transcript, questions) {
  const answers = [];

  questions.forEach(q => {
    const answer = findAnswerInTranscript(transcript, q.question);
    answers.push({
      row: q.row,
      question: q.question,
      answer: answer
    });
  });

  return answers;
}

/**
 * Simple answer extraction from transcript
 * This is a basic implementation - you can enhance with AI/NLP
 */
function findAnswerInTranscript(transcript, question) {
  // Convert to lowercase for case-insensitive matching
  const lowerTranscript = transcript.toLowerCase();
  const lowerQuestion = question.toLowerCase();

  // Extract key words from question (simple approach)
  const keywords = lowerQuestion
    .replace(/[?.,!]/g, '')
    .split(' ')
    .filter(word => word.length > 3 && !['what', 'when', 'where', 'who', 'why', 'how', 'does', 'did', 'the'].includes(word));

  // Find sentences containing keywords
  const sentences = transcript.split(/[.!?]+/);
  let bestMatch = 'Answer not found in transcript';
  let maxScore = 0;

  sentences.forEach(sentence => {
    const lowerSentence = sentence.toLowerCase();
    let score = 0;

    keywords.forEach(keyword => {
      if (lowerSentence.includes(keyword)) {
        score++;
      }
    });

    if (score > maxScore) {
      maxScore = score;
      bestMatch = sentence.trim();
    }
  });

  return maxScore > 0 ? bestMatch : 'Answer not found in transcript';
}

/**
 * Write answers back to Google Sheets
 */
async function writeAnswers(auth, spreadsheetId, answers) {
  const sheets = google.sheets({ version: 'v4', auth });

  try {
    // Prepare batch update
    const data = answers.map(answer => ({
      range: `B${answer.row}`, // Column B (answers column)
      values: [[answer.answer]]
    }));

    const response = await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: spreadsheetId,
      resource: {
        valueInputOption: 'RAW',
        data: data
      }
    });

    console.log(`Updated ${response.data.totalUpdatedCells} cells`);
    return response;
  } catch (error) {
    console.error('Error writing to spreadsheet:', error.message);
    throw error;
  }
}

/**
 * Main automation function
 */
async function main(docUrl, sheetsUrl) {
  console.log('Starting Google Docs automation...\n');

  // Extract IDs
  const docId = extractDocId(docUrl);
  const spreadsheetId = extractSpreadsheetId(sheetsUrl);

  if (!docId) {
    console.error('Invalid Google Docs URL');
    return;
  }

  if (!spreadsheetId) {
    console.error('Invalid Google Sheets URL');
    return;
  }

  console.log('Document ID:', docId);
  console.log('Spreadsheet ID:', spreadsheetId);
  console.log('');

  // Authorize
  const auth = await authorize();
  console.log('Successfully authenticated!\n');

  // Read transcript
  console.log('Reading transcript from Google Doc...');
  const transcript = await readGoogleDoc(auth, docId);
  console.log(`✓ Read ${transcript.length} characters from transcript\n`);

  // Read questions
  console.log('Reading questions from Google Sheets...');
  const questions = await readQuestions(auth, spreadsheetId);
  console.log(`✓ Found ${questions.length} questions\n`);

  // Answer questions
  console.log('Analyzing transcript and answering questions...');
  const answers = answerQuestions(transcript, questions);
  console.log(`✓ Generated ${answers.length} answers\n`);

  // Display answers
  console.log('Answers:');
  answers.forEach((a, i) => {
    console.log(`\n${i + 1}. Q: ${a.question}`);
    console.log(`   A: ${a.answer}`);
  });
  console.log('');

  // Write answers back
  console.log('Writing answers to Google Sheets...');
  await writeAnswers(auth, spreadsheetId, answers);
  console.log('✓ Answers written successfully!\n');

  console.log('Automation complete!');
}

// Export for use as module or run directly
if (require.main === module) {
  // Check command line arguments
  const args = process.argv.slice(2);

  if (args.length === 2) {
    main(args[0], args[1]).catch(console.error);
  } else {
    console.log('Usage: node google-docs-automation.js <DOC_URL> <SHEETS_URL>');
    console.log('\nExample:');
    console.log('  node google-docs-automation.js \\');
    console.log('    "https://docs.google.com/document/d/..." \\');
    console.log('    "https://docs.google.com/spreadsheets/d/..."');
  }
}

module.exports = { main, readGoogleDoc, readQuestions, answerQuestions, writeAnswers };
