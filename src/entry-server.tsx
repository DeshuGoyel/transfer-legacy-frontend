import React from 'react';
import { Writable } from 'node:stream';
import { renderToPipeableStream } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { ThemeProvider } from 'next-themes';
import MainWebsite from './pages/MainWebsite';
import { AnalyticsProvider } from './components/seo/Analytics';

export interface RenderResult {
  html: string;
  helmet: {
    title: string;
    meta: string;
    link: string;
    script: string;
  };
}

export function render(url: string): Promise<RenderResult> {
  return new Promise((resolve, reject) => {
    const helmetContext: { helmet?: Record<string, { toString(): string }> } = {};
    let html = '';

    const writable = new Writable({
      write(chunk, _encoding, callback) {
        html += chunk.toString();
        callback();
      },
    });

    const { pipe } = renderToPipeableStream(
      <HelmetProvider context={helmetContext}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <StaticRouter location={url}>
            <AnalyticsProvider>
              <MainWebsite />
            </AnalyticsProvider>
          </StaticRouter>
        </ThemeProvider>
      </HelmetProvider>,
      {
        onAllReady() {
          pipe(writable);
        },
        onError(err) {
          reject(err);
        },
      }
    );

    writable.on('finish', () => {
      const { helmet } = helmetContext;
      resolve({
        html,
        helmet: {
          title: helmet?.title?.toString() ?? '',
          meta: helmet?.meta?.toString() ?? '',
          link: helmet?.link?.toString() ?? '',
          script: helmet?.script?.toString() ?? '',
        },
      });
    });
  });
}
