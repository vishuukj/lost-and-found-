import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  AMBIENT_BACKGROUND_VIDEO_SRC,
  AmbientBackground,
} from '@/components/layout/AmbientBackground';

describe('AmbientBackground', () => {
  it('renders an aria-hidden muted looping background video pointing to the public motion asset', () => {
    const html = renderToStaticMarkup(<AmbientBackground />);

    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('<video');
    expect(html).toContain('muted=""');
    expect(html).toContain('loop=""');
    expect(html).toContain('playsInline=""');
    expect(html).toContain(`src="${AMBIENT_BACKGROUND_VIDEO_SRC}"`);
    expect(html).toContain('type="video/mp4"');
  });
});
