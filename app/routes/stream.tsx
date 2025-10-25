import type { LoaderArgs } from '@remix-run/node';

let clients: Array<{
  res: any;
}> = [];

export const loader = ({ request }: LoaderArgs) => {
  const headers = {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  };

  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();

      controller.enqueue(encoder.encode(':\n\n'));

      const client = {
        res: {
          write: (data: string) => {
            controller.enqueue(encoder.encode(data));
          },
        },
      };

      clients.push(client);

      const heartbeat = setInterval(() => client.res.write(':\n\n'), 25000);

      request.signal.addEventListener('abort', () => {
        clearInterval(heartbeat);
        clients = clients.filter((c) => c !== client);
        controller.close();
      });
    },
  });

  return new Response(stream, { headers });
};

export function broadcast(message: any, event?: string) {
  console.log('[SSE] broadcasting:', message);
  event = event ? `event: ${event}\n` : '';
  const data = `data: ${JSON.stringify(message)}\n\n`;
  clients.forEach((c) => c.res.write(event + data));
}
