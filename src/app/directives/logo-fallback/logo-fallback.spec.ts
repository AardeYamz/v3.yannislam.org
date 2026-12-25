import { buildFallbackLogoDataUri } from './logo-fallback';

const PREFIX = 'data:image/svg+xml;charset=utf-8,';

/** The data URI is percent-encoded, so assertions read the decoded document. */
const svgOf = (uri: string): string =>
  decodeURIComponent(uri.slice(PREFIX.length));

describe('buildFallbackLogoDataUri', () => {
  it('renders the full organization name as the logo text', () => {
    expect(svgOf(buildFallbackLogoDataUri('Voya Financial'))).toContain(
      '>Voya Financial<',
    );
  });

  it('word-wraps long names across multiple lines instead of overflowing', () => {
    const svg = svgOf(
      buildFallbackLogoDataUri('Chinese Baptist Church of Greater Boston'),
    );
    expect(svg).toContain('>Chinese Baptist<');
    expect(svg).toContain('>Church of Greater<');
    expect(svg).toContain('>Boston<');
    expect((svg.match(/<text /g) || []).length).toBeLessThanOrEqual(3);
  });

  it('falls back to a placeholder character for empty input', () => {
    expect(svgOf(buildFallbackLogoDataUri(''))).toContain('>?<');
  });

  it('escapes XML-significant characters in the name', () => {
    expect(svgOf(buildFallbackLogoDataUri("Ben & Jerry's"))).toContain(
      'Ben &amp; Jerry&apos;s',
    );
    expect(svgOf(buildFallbackLogoDataUri('A "quoted" name'))).toContain(
      'A &quot;quoted&quot; name',
    );
    expect(svgOf(buildFallbackLogoDataUri('1 < 2 > 0'))).toContain(
      '1 &lt; 2 &gt; 0',
    );
  });

  it('has no background rect (transparent, not a box)', () => {
    expect(svgOf(buildFallbackLogoDataUri('Example Org'))).not.toContain(
      '<rect',
    );
  });

  it('keeps a "#" in the name inside the SVG instead of truncating the URI', () => {
    const uri = buildFallbackLogoDataUri('C# Users');

    expect(uri).not.toContain('#');
    expect(svgOf(uri)).toContain('>C# Users<');
  });

  it('encodes every URI-unsafe character and keeps the colour un-double-encoded', () => {
    const uri = buildFallbackLogoDataUri('Example Org', '#d9720c');

    expect(uri.startsWith(PREFIX)).toBe(true);
    expect(uri).not.toContain('<');
    expect(uri).not.toContain('>');
    // The encoded document still carries a single-encoded "#", so the text is
    // painted in this mode's accent colour rather than falling back to black.
    expect(uri).toContain('%23d9720c');
  });
});
