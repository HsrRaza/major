import Groq from 'groq-sdk';
import * as diff from 'diff';
import JSZip from 'jszip';
import { parse } from '@babel/parser';

const GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';

/**
 * Lazily initialize Groq client from environment
 */
function getGroqClient(): Groq | null {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;
  try {
    return new Groq({ maxRetries: 0, apiKey });
  } catch (err: any) {
    console.warn('[Serverless API] Groq SDK init error:', err.message);
    return null;
  }
}

/**
 * Call Groq LLM with timeout and error handling
 */
export async function callGroqLLM(
  prompt: string,
  systemInstruction = '',
  model = GROQ_MODEL,
  timeoutMs = 25000
): Promise<string> {
  const groq = getGroqClient();
  if (!groq) {
    throw new Error('Groq API client is not configured. Set GROQ_API_KEY in your environment variables.');
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const chatCompletion = await groq.chat.completions.create(
      {
        messages: [
          {
            role: 'system',
            content: systemInstruction || 'You are an elite Software Architect and Principal Refactoring Engineer.',
          },
          { role: 'user', content: prompt },
        ],
        model,
        ...(model.startsWith('openai/gpt-oss-') ? { reasoning_effort: 'low' } : {}),
        temperature: 0.1,
        max_tokens: 4000,
      },
      { signal: controller.signal }
    );

    clearTimeout(timeoutId);
    const reply = chatCompletion.choices[0]?.message?.content?.trim();
    if (!reply) throw new Error('Groq returned an empty reply. Try a shorter request.');
    return reply;
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (controller.signal.aborted || error.name === 'AbortError') {
      throw new Error(`Groq API request timed out after ${timeoutMs / 1000} seconds.`);
    }
    throw error;
  }
}

/**
 * Fast AST parser to compute cyclomatic complexity & LOC for JS/TS code
 */
export function computeASTMetrics(code: string): { complexity: number; loc: number } {
  if (!code || typeof code !== 'string') {
    return { complexity: 1, loc: 0 };
  }

  const loc = code.split('\n').length;
  let complexity = 1;

  try {
    const ast = parse(code, {
      sourceType: 'unambiguous',
      plugins: [
        'jsx',
        'typescript',
        'classProperties',
        'dynamicImport',
        'exportDefaultFrom',
        'optionalChaining',
        'nullishCoalescingOperator',
        'asyncGenerators',
        'objectRestSpread',
      ],
      errorRecovery: true,
    });

    const walk = (node: any) => {
      if (!node || typeof node !== 'object') return;
      const isDecision =
        [
          'IfStatement',
          'ConditionalExpression',
          'ForStatement',
          'ForInStatement',
          'ForOfStatement',
          'WhileStatement',
          'DoWhileStatement',
          'CatchClause',
        ].includes(node.type) ||
        (node.type === 'SwitchCase' && node.test !== null) ||
        (node.type === 'LogicalExpression' && ['&&', '||', '??'].includes(node.operator));

      if (isDecision) complexity++;

      for (const k in node) {
        if (k === 'loc' || k === 'start' || k === 'end' || k === 'extra') continue;
        const child = node[k];
        if (Array.isArray(child)) child.forEach(walk);
        else if (child && typeof child === 'object') walk(child);
      }
    };

    walk(ast);
  } catch {
    const branchMatches = code.match(/\b(if|else if|switch|case|for|while|catch|\?)\b|&&|\|\|/g);
    if (branchMatches) complexity += branchMatches.length;
  }

  return { complexity, loc };
}

/**
 * Explain issue handler
 */
export async function handleExplainIssue(body: any) {
  const { issue, codeSnippet, filePath } = body || {};
  if (!issue || !filePath) {
    throw new Error('Missing issue payload or filePath');
  }

  const groq = getGroqClient();
  if (!groq) {
    return {
      isAiAvailable: false,
      whatsWrong: `Violation: ${issue.title}. ${issue.why}`,
      whyProblematic: `This introduces architectural technical debt and potential runtime failures.`,
      howToFix: issue.suggestedApproach || `Refactor the code into cohesive, modular functions.`,
      expectedBenefits: [
        'Decreased cyclomatic complexity and fewer defect points',
        'Cleaner unit test mocking boundaries',
        'Improved team maintainability',
      ],
      potentialRisks: ['Ensure existing public API signatures remain backward compatible'],
    };
  }

  const systemPrompt = `You are a Principal Software Security & Architecture Auditor.
Analyze code quality issues, security vulnerabilities, and architectural smells.
You must respond with ONLY a valid, parseable JSON object matching this schema exactly:
{
  "whatsWrong": "Clear 2-sentence summary of the exact violation",
  "whyProblematic": "Detailed technical analysis of maintainability risks, performance overhead, or security vulnerabilities",
  "howToFix": "Specific, actionable step-by-step refactoring recommendation",
  "expectedBenefits": ["Clear benefit 1", "Clear benefit 2", "Clear benefit 3"],
  "potentialRisks": ["Watchout 1", "Watchout 2"]
}`;

  const userPrompt = `File: ${filePath}
Issue Title: ${issue.title}
Category: ${issue.category}
Severity: ${issue.severity}
Violation Explanation: ${issue.why}
Code Snippet:
\`\`\`
${codeSnippet}
\`\`\`

Provide your structured JSON diagnostic report.`;

  const responseText = await callGroqLLM(userPrompt, systemPrompt);
  const jsonMatch = responseText.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    const parsed = JSON.parse(jsonMatch[0]);
    return { ...parsed, isAiAvailable: true };
  }

  throw new Error('LLM response did not contain parseable JSON.');
}

/**
 * Propose refactor handler
 */
export async function handleProposeRefactor(body: any) {
  const { filePath, originalCode, issue, customPrompt } = body || {};

  if (!filePath || typeof originalCode !== 'string') {
    throw new Error('filePath and originalCode are required.');
  }

  const originalMetrics = computeASTMetrics(originalCode);
  const groq = getGroqClient();

  if (!groq) {
    throw new Error('Groq API is not configured on the platform. Please set GROQ_API_KEY to enable AI refactorings.');
  }

  const systemPrompt = `You are a Principal Software Refactoring Engineer.
Refactor the provided code to eliminate code smells, eliminate deep nesting, reduce cyclomatic complexity, remove security flaws (such as hardcoded secrets, SQL injection, eval), and preserve full backwards compatibility of public export signatures.
CRITICAL: You must return ONLY a valid, parseable JSON object matching this schema:
{
  "refactoredCode": "FULL REFACTORED CODE STRING HERE (do not truncate, provide complete working code)",
  "summary": "Concise summary of key architectural improvements and patterns applied",
  "riskAssessment": [
    "Regression watchout 1",
    "Regression watchout 2"
  ]
}`;

  const userPrompt = `File: ${filePath}
Target Issue: ${issue ? issue.title : 'General Code Quality & Clean Architecture Refactoring'}
Specific Problem: ${issue ? issue.why : 'High complexity and technical debt'}
Custom Instruction: ${customPrompt || 'Refactor into clean, decoupled functions. Remove nesting, eliminate unsafe dynamic code execution, handle errors cleanly.'}

Original Code:
\`\`\`javascript
${originalCode}
\`\`\`

Refactor the complete file cleanly. Preserve all exported functions. Return ONLY JSON.`;

  const responseText = await callGroqLLM(userPrompt, systemPrompt);
  const jsonMatch = responseText.match(/\{[\s\S]*\}/);

  if (!jsonMatch) {
    throw new Error('Groq returned a non-JSON response.');
  }

  const parsed = JSON.parse(jsonMatch[0]);
  const refactoredCode = parsed.refactoredCode;

  if (!refactoredCode || typeof refactoredCode !== 'string') {
    throw new Error('Refactored code missing in LLM response.');
  }

  const refactoredMetrics = computeASTMetrics(refactoredCode);

  const patch = diff.createTwoFilesPatch(
    `a/${filePath}`,
    `b/${filePath}`,
    originalCode,
    refactoredCode,
    'original',
    'refactored'
  );
  const structuredDiff = diff.structuredPatch(
    filePath,
    filePath,
    originalCode,
    refactoredCode
  );

  return {
    filePath,
    originalCode,
    refactoredCode,
    patch,
    structuredDiff,
    summary: parsed.summary || 'Applied clean architecture refactoring and reduced cyclomatic complexity.',
    riskAssessment: parsed.riskAssessment || [
      'Run existing unit test suites to verify signature compatibility',
      'Verify environment variable bindings',
    ],
    metricsDelta: {
      complexityBefore: originalMetrics.complexity,
      complexityAfter: refactoredMetrics.complexity,
      linesBefore: originalMetrics.loc,
      linesAfter: refactoredMetrics.loc,
    },
    isAiGenerated: true,
  };
}

/**
 * Codebase RAG chat handler
 */
export async function handleRagChat(body: any) {
  const { message, filesContext = [], repoName = 'repository' } = body || {};

  if (!message || typeof message !== 'string') {
    throw new Error('Query message is required.');
  }

  const groq = getGroqClient();
  if (!groq) {
    return {
      isAiAvailable: false,
      reply: `Groq AI is currently offline (GROQ_API_KEY missing). Based on local static analysis of \`${repoName}\`:
1. Check **Architecture Graph** to review circular dependency paths.
2. Review **Issue Explorer** for Critical security and performance findings.
3. Once GROQ_API_KEY is configured in your Vercel project settings, Groq will provide interactive context-aware architectural answers.`,
    };
  }

  const keywords = message.toLowerCase().split(/\s+/).filter((w: string) => w.length > 2);
  const scoredFiles = (filesContext as Array<{ path: string; content?: string }>).map((file) => {
    let score = 0;
    const lowerPath = (file.path || '').toLowerCase();
    const lowerContent = (file.content || '').toLowerCase();

    keywords.forEach((kw: string) => {
      if (lowerPath.includes(kw)) score += 5;
      const matches = lowerContent.split(kw, 11).length - 1;
      score += Math.min(matches, 10);
    });

    return { ...file, score };
  }).sort((a, b) => b.score - a.score);

  const topFiles = scoredFiles.slice(0, 3);
  const contextSnippet = topFiles
    .map((f) => `File: ${f.path}\n\`\`\`\n${(f.content || '').slice(0, 1200)}\n\`\`\``)
    .join('\n\n');

  const systemPrompt = `You are PatchPilot AI, an elite Software Architect and Code Quality Assistant.
You have context from the active repository \`${repoName}\`.
Answer developer questions with specific file references, architectural diagrams, concrete code snippets, and actionable recommendations. Keep answers clear, technical, and concise.`;

  const userPrompt = `Repository Context:
${contextSnippet}

Developer Question: ${message}`;

  const reply = await callGroqLLM(userPrompt, systemPrompt);
  return {
    reply,
    isAiAvailable: true,
    citedFiles: topFiles.map((f) => f.path),
  };
}

/**
 * Public GitHub repository file importer
 */
export async function handleGithubRepo(body: any) {
  const { repoUrl, branch = 'main' } = body || {};
  if (!repoUrl) {
    throw new Error('Repository URL is required.');
  }

  const match = repoUrl.match(/github\.com\/([^/]+)\/([^/]+)/);
  if (!match) {
    throw new Error('Invalid GitHub URL format. Example: https://github.com/owner/repository');
  }

  const owner = match[1];
  const repo = match[2].replace(/\.git$/, '');

  const headers = {
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'PatchPilot-Code-Intelligence-Platform',
  };

  let activeBranch = branch;
  let treeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/trees/${activeBranch}?recursive=1`, {
    headers,
  });

  if (!treeRes.ok) {
    activeBranch = 'master';
    treeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/trees/${activeBranch}?recursive=1`, {
      headers,
    });
    if (!treeRes.ok) {
      const rateLimitRemaining = treeRes.headers.get('x-ratelimit-remaining');
      if (rateLimitRemaining === '0') {
        throw new Error('GitHub API rate limit exceeded for public requests. Please try again later or upload a ZIP.');
      }
      throw new Error(`Could not fetch GitHub repository tree for ${owner}/${repo}. Ensure repository is public.`);
    }
  }

  const treeData = await treeRes.json();
  const codeFiles = (treeData.tree || [])
    .filter(
      (item: any) =>
        item.type === 'blob' &&
        /\.(js|ts|jsx|tsx|json|py|css|html|md|sql)$/i.test(item.path) &&
        !item.path.includes('node_modules/') &&
        !item.path.includes('.git/') &&
        !item.path.includes('dist/') &&
        !item.path.includes('build/')
    )
    .slice(0, 40);

  const filesMap: Record<string, string> = {};
  for (const file of codeFiles) {
    try {
      const fileRes = await fetch(
        `https://raw.githubusercontent.com/${owner}/${repo}/${activeBranch}/${file.path}`
      );
      if (fileRes.ok) {
        const text = await fileRes.text();
        if (text.length <= 500000) {
          filesMap[file.path] = text;
        }
      }
    } catch (err: any) {
      console.warn(`[Serverless GitHub] Failed to fetch raw file ${file.path}:`, err.message);
    }
  }

  return {
    repoName: `${owner}/${repo}`,
    branch: activeBranch,
    fileCount: Object.keys(filesMap).length,
    files: filesMap,
  };
}

/**
 * Handle ZIP buffer extraction into files map
 */
export async function handleZipExtraction(buffer: ArrayBuffer, fileName = 'repository.zip') {
  const zip = await JSZip.loadAsync(buffer);
  const filesMap: Record<string, string> = {};
  let extractedCount = 0;
  const ignoredExtensions = [
    '.png', '.jpg', '.jpeg', '.gif', '.ico', '.pdf', '.zip', '.tar', '.gz', '.woff', '.woff2', '.ttf', '.eot', '.mp4', '.mp3',
  ];

  for (const [relativePath, zipEntry] of Object.entries(zip.files)) {
    if (zipEntry.dir) continue;
    if (relativePath.includes('..') || relativePath.startsWith('/') || relativePath.startsWith('\\')) continue;
    if (
      relativePath.includes('node_modules/') ||
      relativePath.includes('.git/') ||
      relativePath.includes('dist/') ||
      relativePath.includes('build/') ||
      relativePath.includes('.next/') ||
      relativePath.includes('coverage/') ||
      relativePath.includes('__pycache__/') ||
      relativePath.includes('.DS_Store')
    ) {
      continue;
    }

    const lowerPath = relativePath.toLowerCase();
    if (ignoredExtensions.some((ext) => lowerPath.endsWith(ext))) continue;

    try {
      const text = await zipEntry.async('string');
      if (text.length <= 600000) {
        let cleanPath = relativePath;
        const slashIdx = cleanPath.indexOf('/');
        if (
          slashIdx !== -1 &&
          !cleanPath.startsWith('src/') &&
          !cleanPath.startsWith('lib/') &&
          !cleanPath.startsWith('tests/')
        ) {
          const rootCandidate = cleanPath.substring(0, slashIdx);
          if (Object.keys(zip.files).every((f) => f.startsWith(rootCandidate + '/') || f === rootCandidate)) {
            cleanPath = cleanPath.substring(slashIdx + 1);
          }
        }
        if (cleanPath) {
          filesMap[cleanPath] = text;
          extractedCount++;
        }
      }
    } catch (err: any) {
      console.warn(`[Serverless ZIP] Failed to decode text for ${relativePath}:`, err.message);
    }

    if (extractedCount >= 100) break;
  }

  if (Object.keys(filesMap).length === 0) {
    throw new Error('No valid text or code files found in the uploaded ZIP archive.');
  }

  return {
    repoName: fileName.replace(/\.zip$/i, ''),
    fileCount: Object.keys(filesMap).length,
    files: filesMap,
  };
}
