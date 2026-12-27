import { NextRequest, NextResponse } from 'next/server';
import { executeVmTests } from '@/services/vmTestRunner';
import * as diff from 'diff';
import {
  handleExplainIssue,
  handleProposeRefactor,
  handleRagChat,
  handleGithubRepo,
  handleZipExtraction,
} from '@/services/serverlessApi';

const BACKEND_BASE_URL = process.env.BACKEND_API_URL || 'http://127.0.0.1:3008';
const IS_VERCEL_WITHOUT_BACKEND = !!process.env.VERCEL && !process.env.BACKEND_API_URL;

async function executeServerlessHandler(req: NextRequest, path: string, bodyText: string) {
  // 1. /api/run-tests
  if (path === 'run-tests' && req.method === 'POST') {
    try {
      const data = bodyText ? JSON.parse(bodyText) : {};
      const testResult = await executeVmTests(data.repoFiles || {});
      return NextResponse.json(testResult);
    } catch (vmErr: any) {
      return NextResponse.json(
        { error: `In-memory VM test runner error: ${vmErr.message}` },
        { status: 500 }
      );
    }
  }

  // 2. /api/health
  if (path === 'health' && req.method === 'GET') {
    return NextResponse.json({
      status: 'online',
      platform: 'RefactorAI Code Intelligence Engine',
      environment: process.env.VERCEL ? 'Vercel Serverless' : 'Next.js Integrated Runtime',
      groqConfigured: !!process.env.GROQ_API_KEY,
      model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
      nodeVersion: process.version,
      timestamp: new Date().toISOString(),
    });
  }

  // 3. /api/generate-patch
  if (path === 'generate-patch' && req.method === 'POST') {
    try {
      const { filePath, originalCode = '', refactoredCode = '' } = bodyText ? JSON.parse(bodyText) : {};
      const patchText = diff.createTwoFilesPatch(
        `a/${filePath}`,
        `b/${filePath}`,
        originalCode,
        refactoredCode,
        'original',
        'refactored'
      );
      return new NextResponse(patchText, {
        headers: {
          'Content-Type': 'text/plain',
          'Content-Disposition': `attachment; filename="patchpilot-${filePath.replace(/[/\\\\]/g, '-')}.patch"`,
        },
      });
    } catch (patchErr: any) {
      return NextResponse.json(
        { error: `Patch generation error: ${patchErr.message}` },
        { status: 500 }
      );
    }
  }

  // 4. /api/explain-issue
  if (path === 'explain-issue' && req.method === 'POST') {
    try {
      const data = bodyText ? JSON.parse(bodyText) : {};
      const result = await handleExplainIssue(data);
      return NextResponse.json(result);
    } catch (err: any) {
      return NextResponse.json({ error: err.message }, { status: 500 });
    }
  }

  // 5. /api/propose-refactor
  if (path === 'propose-refactor' && req.method === 'POST') {
    try {
      const data = bodyText ? JSON.parse(bodyText) : {};
      const result = await handleProposeRefactor(data);
      return NextResponse.json(result);
    } catch (err: any) {
      return NextResponse.json({ error: err.message }, { status: 500 });
    }
  }

  // 6. /api/rag-chat
  if (path === 'rag-chat' && req.method === 'POST') {
    try {
      const data = bodyText ? JSON.parse(bodyText) : {};
      const result = await handleRagChat(data);
      return NextResponse.json(result);
    } catch (err: any) {
      return NextResponse.json({ error: err.message }, { status: 500 });
    }
  }

  // 7. /api/github-repo
  if (path === 'github-repo' && req.method === 'POST') {
    try {
      const data = bodyText ? JSON.parse(bodyText) : {};
      const result = await handleGithubRepo(data);
      return NextResponse.json(result);
    } catch (err: any) {
      return NextResponse.json({ error: err.message }, { status: 500 });
    }
  }

  // 8. /api/upload-zip
  if (path === 'upload-zip' && req.method === 'POST') {
    try {
      const formData = await req.formData();
      const zipFile = formData.get('zipFile') as File | null;
      if (!zipFile) {
        return NextResponse.json({ error: 'No ZIP archive file provided in request.' }, { status: 400 });
      }
      const buffer = await zipFile.arrayBuffer();
      const result = await handleZipExtraction(buffer, zipFile.name || 'repository.zip');
      return NextResponse.json(result);
    } catch (err: any) {
      return NextResponse.json({ error: err.message }, { status: 500 });
    }
  }

  return NextResponse.json(
    { error: `Endpoint /api/${path} not recognized or method ${req.method} not allowed.` },
    { status: 404 }
  );
}

async function proxyRequest(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const resolvedParams = await params;
  const path = resolvedParams.path.join('/');
  const search = req.nextUrl.search;

  // On Vercel without external BACKEND_API_URL configured, run serverless handlers immediately
  if (IS_VERCEL_WITHOUT_BACKEND) {
    const isGetOrHead = req.method === 'GET' || req.method === 'HEAD';
    let bodyText = '';
    if (!isGetOrHead && !req.headers.get('content-type')?.includes('multipart/form-data')) {
      try {
        bodyText = await req.clone().text();
      } catch {
        // Body reading error
      }
    }
    return executeServerlessHandler(req, path, bodyText);
  }

  // Otherwise, attempt to proxy to configured backend service
  const targetUrl = `${BACKEND_BASE_URL}/api/${path}${search}`;
  const isGetOrHead = req.method === 'GET' || req.method === 'HEAD';
  let bodyBuffer: ArrayBuffer | undefined = undefined;
  let bodyText = '';

  if (!isGetOrHead) {
    try {
      bodyBuffer = await req.clone().arrayBuffer();
      bodyText = new TextDecoder().decode(bodyBuffer);
    } catch {
      // Body reading error
    }
  }

  try {
    const headers = new Headers(req.headers);
    headers.delete('host');

    const response = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: bodyBuffer,
      // @ts-ignore
      duplex: 'half',
      // Allow Express to finish its 25s Groq request before falling back.
      signal: AbortSignal.timeout(
        ['rag-chat', 'explain-issue', 'propose-refactor'].includes(path) ? 28000 : 4000
      ),
    });

    const responseHeaders = new Headers(response.headers);
    responseHeaders.delete('content-encoding');

    return new NextResponse(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    });
  } catch {
    // If backend connection fails (port 3008 not running), fallback to integrated serverless handler
    return executeServerlessHandler(req, path, bodyText);
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const DELETE = proxyRequest;
export const PATCH = proxyRequest;
export const HEAD = proxyRequest;
