const base = 'https://api.dataforseo.com/v3';
const webEngines = { chatgpt: 'chat_gpt', gemini: 'gemini' };
const modelEngines = { claude: 'claude', perplexity: 'perplexity' };

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = value => typeof value === 'string' && value.trim().length > 0;

export function literalKeyword(value) {
  return value.replaceAll('%', '%25').replaceAll('+', '%2B');
}

export function requestFor(target, prompt) {
  if (!isText(prompt)) throw new Error('Provide a nonempty prompt.');
  if (target.source === 'dataforseo-web' && Object.hasOwn(webEngines, target.engine)) {
    if (Array.from(prompt).length > 2000) throw new Error('Web samples allow up to 2,000 prompt characters.');
    const task = {
      keyword: literalKeyword(prompt),
      location_code: target.locationCode,
      language_code: target.language,
      ...(target.engine === 'chatgpt' ? { force_web_search: target.searchMode === 'forced' } : {}),
    };
    return { path: '/ai_optimization/' + webEngines[target.engine] + '/llm_scraper/live/advanced', task };
  }

  if (target.source === 'dataforseo-model' && Object.hasOwn(modelEngines, target.engine)) {
    if (Array.from(prompt).length > 500) throw new Error('Model samples allow up to 500 prompt characters.');
    const task = {
      user_prompt: prompt,
      model_name: target.model,
      web_search: true,
      web_search_country_iso_code: target.market,
    };
    return { path: '/ai_optimization/' + modelEngines[target.engine] + '/llm_responses/live', task };
  }

  throw new Error('This engine and capture source require manual import.');
}

function checkedTask(payload) {
  const task = payload?.tasks?.[0];
  const result = task?.result?.[0];
  const diagnostics = {
    ...(isText(task?.id) ? { taskId: task.id } : {}),
    ...(Number.isFinite(task?.cost) ? { costUsd: task.cost } : {}),
  };

  if (payload?.status_code !== 20000 || task?.status_code !== 20000 || !isObject(result)) {
    const status = [payload?.status_code, task?.status_code].filter(Number.isInteger).join('/');
    return { reason: 'DataForSEO did not return a complete result' + (status ? ' (' + status + ')' : ''), diagnostics };
  }
  return { result, diagnostics };
}

function validSource(source) {
  if (!isText(source?.url)) return false;
  try {
    const url = new URL(source.url);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}

function sourceEvidence(sources, complete) {
  if (sources === null) return { citations: null, citationCoverage: 'unknown' };
  const valid = sources.filter(validSource);
  return {
    citations: [...new Set(valid.map(source => source.url))],
    citationCoverage: complete && valid.length === sources.length ? 'known' : 'partial',
  };
}

function webContent(target, result) {
  const items = Array.isArray(result.items) ? result.items : [];
  const prefix = webEngines[target.engine];
  const passages = items.filter(item => typeof item?.type === 'string' && item.type.startsWith(prefix + '_'));
  const fullAnswer = isText(result.markdown);
  const readable = passages.filter(item => isText(item.markdown) || isText(item.text));
  const answer = fullAnswer ? result.markdown : readable.map(item => isText(item.markdown) ? item.markdown : item.text).join('\n\n');
  const incomplete = !fullAnswer && (items.length === 0 || readable.length !== items.length);
  const topSources = Array.isArray(result.sources);
  const sourceArrays = passages.filter(item => Array.isArray(item.sources));
  const sources = topSources ? result.sources : sourceArrays.length ? sourceArrays.flatMap(item => item.sources) : null;
  const completeSources = topSources || (passages.length === items.length && sourceArrays.length === passages.length);
  return { answer, incomplete, ...sourceEvidence(sources, completeSources) };
}

function modelContent(result) {
  const items = Array.isArray(result.items) ? result.items : [];
  const messages = items.filter(item => item?.type === 'message');
  const sections = messages.flatMap(item => Array.isArray(item.sections) ? item.sections : []);
  const textSections = sections.filter(section => section?.type === 'text');
  const validSections = textSections.filter(section => typeof section.text === 'string' || section.text === null);
  const answer = messages.map(item =>
    (Array.isArray(item.sections) ? item.sections : [])
      .filter(section => section?.type === 'text' && typeof section.text === 'string')
      .map(section => section.text).join('')
  ).filter(Boolean).join('\n\n');
  const incomplete = !messages.length || items.some(item => !isObject(item))
    || messages.some(item => !Array.isArray(item.sections))
    || sections.length !== validSections.length;
  const annotated = textSections.filter(section => Array.isArray(section.annotations));
  const annotationFieldsComplete = textSections.every(section => Array.isArray(section.annotations) || section.annotations === null);
  const sources = annotated.length ? annotated.flatMap(section => section.annotations)
    : result.web_search === false && annotationFieldsComplete ? [] : null;
  return { answer, incomplete, ...sourceEvidence(sources, annotationFieldsComplete && !incomplete) };
}

export function parseSample(target, payload) {
  const checked = checkedTask(payload);
  if (!checked.result) return { state: 'failed', reason: checked.reason, diagnostics: checked.diagnostics };
  const { result } = checked;
  const actualModel = target.source === 'dataforseo-web' ? result.model : result.model_name;
  const diagnostics = {
    ...checked.diagnostics,
    ...(isText(actualModel) ? { actualModel } : {}),
    ...(typeof result.web_search === 'boolean' ? { webSearchUsed: result.web_search } : {}),
    ...(isText(result.datetime) ? { providerDate: result.datetime } : {}),
  };
  const content = target.source === 'dataforseo-web' ? webContent(target, result) : modelContent(result);
  const { answer, incomplete, citations, citationCoverage } = content;
  if (!isText(answer)) {
    return { state: 'partial', reason: 'Provider returned no readable answer', citations, citationCoverage, diagnostics };
  }
  return {
    state: incomplete ? 'partial' : 'observed',
    ...(incomplete ? { reason: 'Some provider answer sections could not be read' } : {}),
    answer,
    citations,
    citationCoverage,
    diagnostics,
  };
}

export function credentialsFromEnv() {
  const login = process.env.DATAFORSEO_LOGIN;
  const password = process.env.DATAFORSEO_PASSWORD;
  if (!login || !password) throw new Error('Set DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD in the local shell.');
  return { login, password };
}

async function submit(request, { login, password, fetchImpl = fetch }) {
  try {
    const response = await fetchImpl(base + request.path, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(180000),
      headers: {
        Authorization: 'Basic ' + Buffer.from(login + ':' + password).toString('base64'),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([request.task]),
    });
    if (!response.ok) return { reason: 'DataForSEO returned HTTP ' + response.status };
    return { payload: await response.json() };
  } catch {
    return { reason: 'DataForSEO request timed out or its response could not be read' };
  }
}

export async function collectSample(target, request, credentials) {
  const { payload, reason } = await submit(request, credentials);
  return reason ? { state: 'failed', reason } : parseSample(target, payload);
}

export async function collectSearchEvidence(request, credentials) {
  const { payload, reason } = await submit(request, credentials);
  if (reason) return { state: 'failed', reason };
  const task = checkedTask(payload);
  return { state: task.result ? 'observed' : 'failed', ...task };
}
