import {
  siApacheairflow,
  siApachehadoop,
  siApachehive,
  siApachekafka,
  siApachespark,
  siClaude,
  siDocker,
  siFastapi,
  siGooglegemini,
  siHelm,
  siJenkins,
  siKubernetes,
  siGoogle,
  siLangchain,
  siLinux,
  siMermaid,
  siMongodb,
  siMqtt,
  siOpentelemetry,
  siPostgresql,
  siPrometheus,
  siPython,
  siR,
  siReact,
  siRedhatopenshift,
  siRubyonrails,
  siSiemens,
  siSnowflake,
  siSqlite,
  siStreamlit,
  siTerraform,
  siTypescript,
  siVault,
  siNetlify,
  siStripe,
  siAstro,
  siRedis,
  siElasticsearch,
  siTailwindcss,
  siVite,
  siThreedotjs,
  siFramer,
  siDecapcms,
  siResend,
  siZod,
  siNextdotjs,
  siSolana,
  siOpenrouter,
} from 'simple-icons';

/**
 * Technology logos for the system-design diagrams.
 * Real marks come from Simple Icons (CC0). Brands missing from that set get a lettered badge.
 */
export interface Brand {
  title: string;
  hex: string;
  /** 24×24 SVG path, when a real mark is available */
  path?: string;
  /** fallback letters */
  mono?: string;
}

const si = (x: { title: string; hex: string; path: string }): Brand => ({ title: x.title, hex: x.hex, path: x.path });

export const BRANDS = {
  airflow: si(siApacheairflow),
  hadoop: si(siApachehadoop),
  hive: si(siApachehive),
  kafka: si(siApachekafka),
  spark: si(siApachespark),
  claude: si(siClaude),
  docker: si(siDocker),
  fastapi: si(siFastapi),
  gemini: si(siGooglegemini),
  helm: si(siHelm),
  jenkins: si(siJenkins),
  kubernetes: si(siKubernetes),
  langchain: si(siLangchain),
  mermaid: si(siMermaid),
  mongodb: si(siMongodb),
  mqtt: si(siMqtt),
  otel: si(siOpentelemetry),
  postgres: si(siPostgresql),
  prometheus: si(siPrometheus),
  python: si(siPython),
  r: si(siR),
  react: si(siReact),
  openshift: si(siRedhatopenshift),
  rails: si(siRubyonrails),
  snowflake: si(siSnowflake),
  sqlite: si(siSqlite),
  streamlit: si(siStreamlit),
  terraform: si(siTerraform),
  vault: si(siVault),
  linux: si(siLinux),
  siemens: si(siSiemens),
  google: si(siGoogle),
  typescript: si(siTypescript),
  netlify: si(siNetlify),
  stripe: si(siStripe),
  astro: si(siAstro),
  redis: si(siRedis),
  elasticsearch: si(siElasticsearch),
  tailwind: si(siTailwindcss),
  vite: si(siVite),
  three: si(siThreedotjs),
  framer: si(siFramer),
  decap: si(siDecapcms),
  resend: si(siResend),
  zod: si(siZod),
  nextjs: si(siNextdotjs),
  solana: si(siSolana),
  openrouter: si(siOpenrouter),
  // not in Simple Icons: lettered badges in the brand colour
  aws: { title: 'AWS', hex: 'FF9900', mono: 'aws' },
  openai: { title: 'OpenAI', hex: '10A37F', mono: 'AI' },
  servicenow: { title: 'ServiceNow', hex: '62D84E', mono: 'now' },
  oracle: { title: 'Oracle', hex: 'F80000', mono: 'O' },
  cognex: { title: 'Cognex', hex: 'F7A800', mono: 'CX' },
} satisfies Record<string, Brand>;

export type BrandKey = keyof typeof BRANDS;

/** Keyword → logo, checked against a node's tech line, then its label. First match wins. */
const RULES: [RegExp, BrandKey][] = [
  [/snowflake|snowpark|snowsql/i, 'snowflake'],
  [/airflow/i, 'airflow'],
  [/kafka/i, 'kafka'],
  [/pyspark|\bspark\b/i, 'spark'],
  [/\bhive\b/i, 'hive'],
  [/hadoop|hdfs/i, 'hadoop'],
  [/docker/i, 'docker'],
  [/\baws\b|amazon/i, 'aws'],
  [/openai/i, 'openai'],
  [/langchain/i, 'langchain'],
  [/fastapi/i, 'fastapi'],
  [/streamlit/i, 'streamlit'],
  [/netlify/i, 'netlify'],
  [/stripe/i, 'stripe'],
  [/\bastro\b/i, 'astro'],
  [/redis/i, 'redis'],
  [/elasticsearch/i, 'elasticsearch'],
  [/tailwind/i, 'tailwind'],
  [/\bvite\b/i, 'vite'],
  [/three\.js|three fiber|\br3f\b/i, 'three'],
  [/framer/i, 'framer'],
  [/decap/i, 'decap'],
  [/resend/i, 'resend'],
  [/\bzod\b/i, 'zod'],
  [/next\.js|nextjs/i, 'nextjs'],
  [/\breact\b/i, 'react'],
  [/rails/i, 'rails'],
  [/servicenow/i, 'servicenow'],
  [/vault/i, 'vault'],
  [/gemini|google adk/i, 'gemini'],
  [/openshift/i, 'openshift'],
  [/kubernetes|\beks\b/i, 'kubernetes'],
  [/prometheus/i, 'prometheus'],
  [/opentelemetry|\botel\b/i, 'otel'],
  [/sqlite/i, 'sqlite'],
  [/oracle/i, 'oracle'],
  [/mongodb/i, 'mongodb'],
  [/r shiny|\bshiny\b/i, 'r'],
  [/\bmqtt\b/i, 'mqtt'],
  [/claude|anthropic/i, 'claude'],
  [/jenkins/i, 'jenkins'],
  [/terraform/i, 'terraform'],
  [/postgres/i, 'postgres'],
  [/mermaid/i, 'mermaid'],
  [/cognex/i, 'cognex'],
  [/\bpython\b/i, 'python'],
];

export function detectBrand(...texts: (string | undefined)[]): BrandKey | undefined {
  for (const t of texts) {
    if (!t) continue;
    for (const [re, key] of RULES) if (re.test(t)) return key;
  }
  return undefined;
}

/** Keep every mark readable on the card in both themes. */
export function brandInk(hex: string) {
  const n = parseInt(hex, 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  if (lum < 0.22) return 'var(--text)';
  // very light marks (Hive, Vault, Hadoop) wash out on a light card: deepen them toward the text colour
  if (lum > 0.72) return `color-mix(in srgb, #${hex} 62%, var(--text))`;
  return `#${hex}`;
}
