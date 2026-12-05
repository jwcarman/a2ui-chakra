import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {describe, expect, it} from 'vitest';

type Manifest = {
  name: string;
  version: string;
  license: string;
  repository: {url: string};
  publishConfig: {access: string};
  files: string[];
  exports: Record<string, {types: string; import: string}>;
  dependencies?: Record<string, string>;
  peerDependencies: Record<string, string>;
};

const root = resolve(import.meta.dirname, '..');
const PACKAGES = ['core', 'charts'];

// Both packages release together, at the monorepo's version.
const VERSION = (JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as {version: string}).version;

const manifest = (dir: string): Manifest =>
  JSON.parse(readFileSync(resolve(root, 'packages', dir, 'package.json'), 'utf8')) as Manifest;

describe.each(PACKAGES)('packages/%s', dir => {
  const pkg = manifest(dir);

  it('has the shared publishing metadata', () => {
    expect(pkg.version).toBe(VERSION);
    expect(pkg.license).toBe('Apache-2.0');
    expect(pkg.repository.url).toBe('git+https://github.com/jwcarman/a2ui-chakra.git');
    expect(pkg.publishConfig.access).toBe('public');
    expect(pkg.files).toEqual(['dist', 'README.md', 'LICENSE']);
  });

  it('ships its README and Apache-2.0 LICENSE', () => {
    expect(existsSync(resolve(root, 'packages', dir, 'README.md'))).toBe(true);
    const license = readFileSync(resolve(root, 'packages', dir, 'LICENSE'), 'utf8');
    expect(license).toBe(readFileSync(resolve(root, 'LICENSE'), 'utf8'));
  });

  it('exports "." and "./catalog" that exist after a build', () => {
    for (const entry of ['.', './catalog']) {
      const target = pkg.exports[entry];
      expect(target, entry).toBeDefined();
      expect(existsSync(resolve(root, 'packages', dir, target!.import)), `${entry} import`).toBe(true);
      expect(existsSync(resolve(root, 'packages', dir, target!.types)), `${entry} types`).toBe(true);
    }
  });
});

describe('dependency boundaries', () => {
  it('keeps recharts and @chakra-ui/charts out of the core', () => {
    const core = manifest('core');
    const declared = [...Object.keys(core.dependencies ?? {}), ...Object.keys(core.peerDependencies)];
    expect(declared).not.toContain('recharts');
    expect(declared).not.toContain('@chakra-ui/charts');
  });

  // The core it was built against: ^MAJOR.MINOR.0 of this release, as release.yml also checks.
  it('charts peer-depends on the core', () => {
    const [major, minor] = VERSION.split('.');
    expect(manifest('charts').peerDependencies['@jwcarman/a2ui-chakra']).toBe(`^${major}.${minor}.0`);
  });

  it('ships only the core and charts: the retired collection packages are gone', () => {
    expect(readdirSync(resolve(root, 'packages')).sort()).toEqual(['charts', 'core']);
  });
});
