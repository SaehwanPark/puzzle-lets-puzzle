import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { sep } from 'node:path';
import { URL } from 'node:url';

// 이 버전의 플레이와 화면을 다시 대조한 뒤에만 올린다.
const reviewedVersion = '0.24.0';
const file = (path) => new URL(path, import.meta.url);
const read = (path) => readFileSync(file(path), 'utf8');
const { version } = JSON.parse(read('../package.json'));
const introVersion = read('../README.md').match(/\bv(\d+\.\d+\.\d+)\b/)?.[1];
if (version !== reviewedVersion || version !== introVersion) {
  throw new Error(`게임 v${version}과 README, 매뉴얼 내용·화면의 검수 버전을 확인하세요.`);
}

const source = read('index.html');
if (!source.includes('v{{version}}') || !source.includes('{{revision}}')) {
  throw new Error('매뉴얼 버전·소스 리비전 표시가 없습니다.');
}
const head = execFileSync('git', ['rev-parse', 'HEAD'], {
  cwd: file('../'),
  encoding: 'utf8',
}).trim();
if (!/^[0-9a-f]{40}$/.test(head)) throw new Error('검수할 소스 커밋을 확인하세요.');
const html = source
  .replaceAll('{{version}}', version)
  .replaceAll('{{revision}}', head.slice(0, 12));
const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => '#' + m[1]));
const files = new Set(['guide.css']);
for (const [, src] of html.matchAll(/\ssrc="([^"]+)"/g)) {
  if (!/^images\/[a-z0-9-]+\.webp$/.test(src)) throw new Error(`허용되지 않은 이미지 ${src}`);
  files.add(src);
}
for (const [, href] of html.matchAll(/\shref="([^"]+)"/g)) {
  if (!ids.has(href) && !files.has(href)) throw new Error(`매뉴얼 링크 확인 필요 ${href}`);
}

// 게임 dist와 분리한다. 목록 밖의 파일이 남아 있으면 게시하지 않는다.
const output = file('_site/');
mkdirSync(new URL('images/', output), { recursive: true });
for (const entry of readdirSync(output, { recursive: true })) {
  const path = entry.split(sep).join('/');
  if (path !== 'images' && path !== 'index.html' && !files.has(path)) {
    throw new Error(`이전 빌드의 _site/${path} 파일을 확인하세요.`);
  }
}
for (const path of files) copyFileSync(file(path), new URL(path, output));
writeFileSync(new URL('index.html', output), html);
