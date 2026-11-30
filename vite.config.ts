import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

interface ApiHandlerModule {
  default: (
    req: {
      method?: string;
      query: Record<string, string>;
      headers: Record<string, string | string[] | undefined>;
    },
    res: {
      statusCode: number;
      status: (code: number) => unknown;
      setHeader: (key: string, value: string) => unknown;
      json: (payload: unknown) => unknown;
      end: (body?: string) => unknown;
    },
  ) => Promise<unknown>;
}

function localStandingsApiPlugin(): Plugin {
  return {
    name: 'local-standings-api',
    configureServer(server) {
      server.middlewares.use('/api/standings', async (req, res) => {
        try {
          const modulePath = './api/standings.js';
          const { default: handler } = (await import(
            /* @vite-ignore */ modulePath
          )) as ApiHandlerModule;

          const rawReq = req as unknown as {
            url?: string;
            method?: string;
            headers?: Record<string, string | string[] | undefined>;
          };
          const url = new URL(rawReq.url || '/', 'http://localhost');
          const query = Object.fromEntries(url.searchParams.entries());

          const mockReq = {
            method: rawReq.method,
            query,
            headers: rawReq.headers ?? {},
          };

          const mockRes = {
            statusCode: 200,
            status(code: number) {
              this.statusCode = code;
              return this;
            },
            setHeader(key: string, value: string) {
              res.setHeader(key, value);
              return this;
            },
            json(payload: unknown) {
              res.statusCode = this.statusCode;
              if (!res.getHeader('Content-Type')) {
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
              }
              res.end(JSON.stringify(payload));
              return this;
            },
            end(body?: string) {
              res.statusCode = this.statusCode;
              res.end(body);
              return this;
            },
          };

          await handler(mockReq, mockRes);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Erro interno no servidor local',
            }),
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localStandingsApiPlugin()],
});
